"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-provider";
import { useChat } from "@/hooks/use-chat";
import { Headset, Loader2, MessageCircle, Send, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";

const hourFormat = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

function formatHour(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : hourFormat.format(date);
}

/**
 * Botão flutuante de conversa com o suporte. Só para quem está logado; o
 * atendente (papel `support`) usa a tela de atendimento, não este widget.
 */
export function ChatWidget() {
  const { isAuthenticated, user } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const isAgent = user?.role === "support";
  const {
    conversation,
    messages,
    isLoading,
    isConnected,
    error,
    isClosed,
    sendMessage,
    startNewConversation,
  } = useChat(isAuthenticated && !isAgent && open);

  // Mantém a última mensagem à vista.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages.length, isClosed, open]);

  // Pedidos salvos (/saved-orders) é tela de servidor fora do ar: o chat não
  // funciona e o botão tampava os pedidos.
  if (!isAuthenticated || isAgent || pathname === "/saved-orders") return null;

  const canWrite = isConnected && !isClosed && Boolean(conversation);
  const agentName = conversation?.assignedTo?.name;
  const status = isClosed
    ? "Conversa encerrada"
    : agentName
      ? `Atendimento: ${agentName}`
      : isConnected
        ? "Online, respondemos por aqui"
        : "Conectando...";

  const submit = () => {
    const content = draft.trim();
    if (!content || !canWrite) return;
    void sendMessage(content)
      .then(() => setDraft(""))
      .catch(() => {
        // O hook mostra a falha no painel.
      });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  // Enter envia; Shift+Enter quebra a linha.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-50 flex flex-col items-end md:bottom-6 md:right-6">
      {open && (
        <section
          aria-label="Conversa com o suporte"
          className="mb-3 flex h-[min(34rem,calc(100dvh-8rem))] w-[min(23rem,calc(100vw-2rem))] origin-bottom-right animate-in fade-in zoom-in-95 flex-col overflow-hidden rounded-2xl border border-brand-100 bg-background shadow-2xl shadow-brand-900/10 duration-150 dark:border-border"
        >
          <header className="flex items-center gap-3 bg-gradient-to-r from-brand-500 to-brand-600 px-4 py-3 text-white">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Headset className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold leading-tight">Suporte Beara</h2>
              <p className="flex items-center gap-1.5 truncate text-xs text-white/90">
                <span
                  aria-hidden
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    isConnected && !isClosed ? "bg-emerald-300" : "bg-white/50"
                  }`}
                />
                {status}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 rounded-full text-white hover:bg-white/15 hover:text-white"
              aria-label="Fechar conversa"
              onClick={() => setOpen(false)}
            >
              <X />
            </Button>
          </header>

          <div
            ref={logRef}
            className="flex-1 space-y-2 overflow-y-auto bg-brand-50/40 px-3 py-4 dark:bg-transparent"
            role="log"
            aria-live="polite"
            aria-label="Mensagens da conversa"
          >
            {isLoading && (
              <p className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Conectando ao suporte...
              </p>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2 text-center text-sm text-destructive"
              >
                {error}
              </p>
            )}
            {!isLoading && !error && messages.length === 0 && conversation && (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                  <MessageCircle className="h-6 w-6" aria-hidden />
                </span>
                <p className="text-sm font-medium">
                  {`Olá${user?.name ? `, ${user.name}` : ""}! Como podemos ajudar?`}
                </p>
                <p className="text-xs text-muted-foreground">
                  Conte o que aconteceu. Se for sobre um pedido, diga o número dele.
                </p>
              </div>
            )}
            {messages.map((message) => {
              const isOwnMessage = message.authorId === user?.id;
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                      isOwnMessage
                        ? "rounded-br-md bg-brand-500 text-white"
                        : "rounded-bl-md border bg-background text-foreground"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{message.body}</p>
                    <time
                      dateTime={message.created_at}
                      className={`mt-0.5 block text-right text-[10px] ${
                        isOwnMessage ? "text-white/80" : "text-muted-foreground"
                      }`}
                    >
                      {formatHour(message.created_at)}
                    </time>
                  </div>
                </div>
              );
            })}
            {isClosed && (
              <div className="flex flex-col items-center gap-2 pt-3 text-center">
                <p className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                  Conversa encerrada.
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full bg-brand-500 text-white hover:bg-brand-600"
                  onClick={startNewConversation}
                >
                  Iniciar nova conversa
                </Button>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t bg-background p-3">
            <textarea
              aria-label="Mensagem para o suporte"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isClosed ? "Conversa encerrada" : "Escreva sua mensagem..."}
              maxLength={2000}
              rows={1}
              className="max-h-28 min-h-10 min-w-0 flex-1 resize-none rounded-2xl border bg-muted/40 px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-brand-400 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60 [field-sizing:content]"
              disabled={!canWrite}
            />
            <Button
              type="submit"
              size="icon"
              className="h-10 w-10 shrink-0 rounded-full bg-brand-500 text-white shadow-sm hover:bg-brand-600"
              aria-label="Enviar mensagem"
              disabled={!canWrite || !draft.trim()}
            >
              <Send />
            </Button>
          </form>
        </section>
      )}

      <Button
        type="button"
        size="icon"
        className="h-14 w-14 rounded-full bg-brand-500 text-white shadow-lg shadow-brand-500/30 transition-transform hover:scale-105 hover:bg-brand-600 active:scale-95 [&_svg]:size-6"
        aria-label={open ? "Fechar conversa com o suporte" : "Abrir conversa com o suporte"}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? <X /> : <MessageCircle />}
      </Button>
    </div>
  );
}
