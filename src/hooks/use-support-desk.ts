"use client";

import {
  applyConversationUpdate,
  isMessage,
  mergeMessages,
  type ConversationUpdatedEvent,
} from "@/hooks/use-chat";
import { socketAuthProvider } from "@/lib/socket-auth";
import { apiService, toPaginated } from "@/services/api";
import type {
  SupportConversation,
  SupportConversationStatus,
  SupportMessage,
} from "@/services/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
const SUPPORT_SOCKET_URL = rawApiUrl ? `${rawApiUrl}/support` : "";
const QUEUE_LIMIT = 50;
const HISTORY_LIMIT = 50;
const ACK_TIMEOUT_MS = 10_000;

type Ack<T> =
  | { ok: true; data: T }
  | { ok: false; error: { status: number; message: string } };

/**
 * Tela do atendente (papel `support`): fila por status e a conversa aberta.
 *
 * Um socket só. O back põe o atendente na sala `support:agents`, então a fila
 * se atualiza por `conversation:activity` e `conversation:updated`, sem
 * polling. A conversa selecionada entra na sala dela para receber mensagens.
 */
export function useSupportDesk(enabled = true) {
  const [status, setStatus] = useState<SupportConversationStatus>("open");
  const [queue, setQueue] = useState<SupportConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoadingQueue, setIsLoadingQueue] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const selectedRef = useRef<string | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;

  const loadQueue = useCallback(async () => {
    setIsLoadingQueue(true);
    const result = await apiService.support.getQueue({
      status: statusRef.current,
      page: 1,
      limit: QUEUE_LIMIT,
    });
    setIsLoadingQueue(false);
    if (!result.success) {
      setError(result.message || "Não foi possível carregar a fila.");
      return;
    }
    setQueue(toPaginated(result.data).items);
  }, []);

  const loadHistory = useCallback(async (conversationId: string) => {
    const result = await apiService.support.getMessages(conversationId, {
      page: 1,
      limit: HISTORY_LIMIT,
    });
    if (selectedRef.current !== conversationId) return;
    if (!result.success) {
      setError(result.message || "Não foi possível carregar a conversa.");
      return;
    }
    setMessages(mergeMessages([], toPaginated(result.data).items.filter(isMessage)));
  }, []);

  const joinRoom = useCallback((conversationId: string) => {
    socketRef.current
      ?.timeout(ACK_TIMEOUT_MS)
      .emit(
        "conversation:join",
        { conversationId },
        (timeout: Error | null, ack?: Ack<unknown>) => {
          if (timeout || !ack?.ok) {
            setError(ack && !ack.ok ? ack.error.message : "Não foi possível abrir a conversa.");
            return;
          }
          socketRef.current?.emit("message:read", { conversationId });
        },
      );
  }, []);

  // Socket do atendente: um por tela.
  useEffect(() => {
    if (!enabled || !SUPPORT_SOCKET_URL) return;
    const socket = io(SUPPORT_SOCKET_URL, { auth: socketAuthProvider });
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      setError(null);
      if (selectedRef.current) joinRoom(selectedRef.current);
      void loadQueue();
    });
    socket.on("disconnect", () => setIsConnected(false));
    socket.on("connect_error", () => setError("Não foi possível conectar ao atendimento."));
    socket.on("message:new", (message: unknown) => {
      if (!isMessage(message) || message.conversationId !== selectedRef.current) return;
      setMessages((list) => mergeMessages(list, [message]));
      socket.emit("message:read", { conversationId: message.conversationId });
      // Dentro da sala o back não manda `conversation:activity`; a prévia da
      // fila se atualiza por aqui.
      void loadQueue();
    });
    socket.on("conversation:activity", () => void loadQueue());
    socket.on("conversation:updated", (event: ConversationUpdatedEvent) => {
      setQueue((list) =>
        list.map((item) =>
          item.id === event?.conversationId ? applyConversationUpdate(item, event) : item,
        ),
      );
      void loadQueue();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [enabled, joinRoom, loadQueue]);

  // Troca de aba (abertas / encerradas).
  useEffect(() => {
    if (enabled) void loadQueue();
  }, [enabled, status, loadQueue]);

  const select = useCallback(
    (conversationId: string | null) => {
      const previous = selectedRef.current;
      if (previous && previous !== conversationId) {
        socketRef.current?.emit("conversation:leave", { conversationId: previous });
      }
      selectedRef.current = conversationId;
      setSelectedId(conversationId);
      setMessages([]);
      setError(null);
      if (!conversationId) return;
      void loadHistory(conversationId);
      if (socketRef.current?.connected) joinRoom(conversationId);
    },
    [joinRoom, loadHistory],
  );

  const sendMessage = useCallback(
    (content: string) =>
      new Promise<void>((resolve, reject) => {
        const socket = socketRef.current;
        const conversationId = selectedRef.current;
        const body = content.trim();
        if (!body || !socket?.connected || !conversationId) {
          const reason = new Error("Sem conexão com o atendimento.");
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
              if (timeout || !ack || !ack.ok) {
                const reason = new Error(
                  ack && !ack.ok ? ack.error.message : "Não foi possível enviar. Tente novamente.",
                );
                setError(reason.message);
                reject(reason);
                return;
              }
              if (isMessage(ack.data)) setMessages((list) => mergeMessages(list, [ack.data]));
              setError(null);
              void loadQueue();
              resolve();
            },
          );
      }),
    [loadQueue],
  );

  const runAction = useCallback(
    async (action: "assign" | "close", conversationId: string) => {
      const result = await apiService.support[action](conversationId);
      if (!result.success || !result.data) {
        setError(result.message || "Não foi possível concluir a ação.");
        return;
      }
      const updated = result.data;
      setQueue((list) => list.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
      setError(null);
      void loadQueue();
    },
    [loadQueue],
  );

  const assign = useCallback((id: string) => runAction("assign", id), [runAction]);
  const close = useCallback((id: string) => runAction("close", id), [runAction]);

  /** Troca de aba; a conversa aberta sai da lista, então limpa a seleção. */
  const changeStatus = useCallback(
    (next: SupportConversationStatus) => {
      select(null);
      setStatus(next);
    },
    [select],
  );

  return {
    status,
    changeStatus,
    queue,
    selected: queue.find((item) => item.id === selectedId) ?? null,
    selectedId,
    select,
    messages,
    isConnected,
    isLoadingQueue,
    error,
    sendMessage,
    assign,
    close,
  };
}
