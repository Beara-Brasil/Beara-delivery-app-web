"use client";

import { apiService, toPaginated } from "@/services/api";
import type { SupportConversation, SupportMessage } from "@/services/api";
import { socketAuthProvider } from "@/lib/socket-auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

/** Namespace do chat de suporte no back (docs/support-chat.md). */
const SUPPORT_NAMESPACE = "/support";
const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
const SUPPORT_SOCKET_URL = rawApiUrl ? `${rawApiUrl}${SUPPORT_NAMESPACE}` : "";
/** Quantas mensagens recentes o painel carrega ao abrir. */
const HISTORY_LIMIT = 50;
const ACK_TIMEOUT_MS = 10_000;

type Ack<T> =
  | { ok: true; data: T }
  | { ok: false; error: { status: number; message: string } };

export function isMessage(value: unknown): value is SupportMessage {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.conversationId === "string" &&
    typeof item.authorId === "string" &&
    typeof item.body === "string" &&
    typeof item.created_at === "string"
  );
}

/** O que o back manda em `conversation:updated` (docs/support-chat.md). */
export type ConversationUpdatedEvent = {
  conversationId?: string;
  status?: string;
  assignedToId?: string | null;
  assignedTo?: SupportConversation["assignedTo"];
};

/** Aplica o aviso do back à conversa (status, dono e nome do dono). */
export function applyConversationUpdate(
  conversation: SupportConversation,
  event: ConversationUpdatedEvent,
): SupportConversation {
  return {
    ...conversation,
    status: event.status === "closed" ? "closed" : conversation.status,
    assignedToId: event.assignedToId ?? conversation.assignedToId,
    assignedTo: event.assignedTo ?? conversation.assignedTo,
  };
}

/** Junta sem repetir e em ordem de envio. */
export function mergeMessages(current: SupportMessage[], incoming: SupportMessage[]) {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const item of incoming) byId.set(item.id, item);
  return [...byId.values()].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
  );
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Não foi possível conectar ao suporte.";
}

/**
 * Conversa do usuário logado com o suporte, pelo backend principal.
 *
 * Ao habilitar: abre a conversa (ou pega a aberta), carrega as mensagens
 * recentes e entra na sala pelo socket `/support`, autenticado com o mesmo
 * token dos outros sockets do app. A identidade vem do token no back; nada
 * aqui diz quem é o usuário.
 */
export function useChat(enabled: boolean) {
  const [conversation, setConversation] = useState<SupportConversation | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Muda para abrir uma conversa nova depois de uma encerrada.
  const [session, setSession] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const conversationIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (!SUPPORT_SOCKET_URL) {
      setError("Chat de suporte não configurado (NEXT_PUBLIC_API_URL).");
      return;
    }

    let active = true;
    const controller = new AbortController();
    let socket: Socket | null = null;

    const loadHistory = async (conversationId: string) => {
      const result = await apiService.support.getMessages(
        conversationId,
        { page: 1, limit: HISTORY_LIMIT },
        controller.signal,
      );
      if (!result.success) {
        throw new Error(result.message || "Não foi possível carregar a conversa.");
      }
      const { items } = toPaginated(result.data);
      if (active) setMessages((current) => mergeMessages(current, items.filter(isMessage)));
    };

    const start = async () => {
      setIsLoading(true);
      setError(null);
      setMessages([]);
      setConversation(null);

      const opened = await apiService.support.openConversation(undefined, controller.signal);
      if (!opened.success || !opened.data) {
        throw new Error(opened.message || "Não foi possível abrir a conversa.");
      }
      if (!active) return;
      const current = opened.data;
      conversationIdRef.current = current.id;
      setConversation(current);
      await loadHistory(current.id);
      if (!active) return;

      socket = io(SUPPORT_SOCKET_URL, { auth: socketAuthProvider });
      socketRef.current = socket;
      let hasJoinedBefore = false;

      socket.on("connect", () => {
        socket!
          .timeout(ACK_TIMEOUT_MS)
          .emit(
            "conversation:join",
            { conversationId: current.id },
            (timeout: Error | null, ack?: Ack<unknown>) => {
              if (!active) return;
              if (timeout || !ack?.ok) {
                setIsConnected(false);
                setError(
                  ack && !ack.ok ? ack.error.message : "Não foi possível entrar na conversa.",
                );
                return;
              }
              setIsConnected(true);
              setError(null);
              socket!.emit("message:read", { conversationId: current.id });
              // Depois de uma queda, busca o que chegou enquanto estava fora.
              if (hasJoinedBefore) {
                void loadHistory(current.id).catch((reason) => {
                  if (active) setError(errorMessage(reason));
                });
              }
              hasJoinedBefore = true;
            },
          );
      });
      socket.on("disconnect", () => {
        if (active) setIsConnected(false);
      });
      socket.on("connect_error", () => {
        if (active) setError("Não foi possível conectar ao suporte.");
      });
      socket.on("message:new", (message: unknown) => {
        if (!active || !isMessage(message) || message.conversationId !== current.id) return;
        setMessages((list) => mergeMessages(list, [message]));
        socket!.emit("message:read", { conversationId: current.id });
      });
      socket.on(
        "conversation:updated",
        (event: ConversationUpdatedEvent) => {
          if (!active || event?.conversationId !== current.id) return;
          setConversation((value) => (value ? applyConversationUpdate(value, event) : value));
        },
      );
    };

    void start()
      .catch((reason: unknown) => {
        if (active && !controller.signal.aborted) setError(errorMessage(reason));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
      socketRef.current = null;
      conversationIdRef.current = null;
      socket?.disconnect();
      setIsConnected(false);
    };
  }, [enabled, session]);

  const sendMessage = useCallback(
    (content: string) =>
      new Promise<void>((resolve, reject) => {
        const socket = socketRef.current;
        const conversationId = conversationIdRef.current;
        const body = content.trim();
        if (!body || !socket?.connected || !conversationId) {
          const reason = new Error("A conexão com o suporte não está disponível.");
          setError(reason.message);
          reject(reason);
          return;
        }
        socket
          .timeout(ACK_TIMEOUT_MS)
          .emit(
            "message:send",
            { conversationId, body },
            (timeout: Error | null, ack?: Ack<SupportMessage>) => {
              if (timeout || !ack) {
                const reason = new Error("Não foi possível enviar a mensagem. Tente novamente.");
                setError(reason.message);
                reject(reason);
                return;
              }
              if (!ack.ok) {
                const reason = new Error(ack.error.message);
                setError(reason.message);
                reject(reason);
                return;
              }
              if (isMessage(ack.data)) {
                setMessages((list) => mergeMessages(list, [ack.data]));
              }
              setError(null);
              resolve();
            },
          );
      }),
    [],
  );

  /** Depois de encerrada, começa uma conversa nova. */
  const startNewConversation = useCallback(() => setSession((value) => value + 1), []);

  return {
    conversation,
    messages,
    isLoading,
    isConnected,
    error,
    isClosed: conversation?.status === "closed",
    sendMessage,
    startNewConversation,
  };
}
