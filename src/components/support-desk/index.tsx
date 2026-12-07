"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-provider";
import { useSupportDesk } from "@/hooks/use-support-desk";
import type { SupportConversation } from "@/services/api";
import { ArrowLeft, Headset, Inbox, Loader2, MessagesSquare, Send } from "lucide-react";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";

const timeFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function formatTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : timeFormat.format(date);
}

function initials(name?: string) {
  const parts = (name ?? "?").trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ""}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase();
}

/** Quem está com a conversa, do ponto de vista do atendente logado. */
function ownerLabel(conversation: SupportConversation, userId?: string) {
  if (!conversation.assignedToId) return "Sem atendente";
  if (conversation.assignedToId === userId) return "Com você";
  return `Com ${conversation.assignedTo?.name ?? "outro atendente"}`;
}

function ownerTone(conversation: SupportConversation, userId?: string) {
  if (conversation.status === "closed") return "bg-muted text-muted-foreground";
  if (!conversation.assignedToId) {
    return "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300";
  }
  if (conversation.assignedToId === userId) {
    return "bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300";
  }
  return "bg-muted text-muted-foreground";
}

function contextLabel(conversation: SupportConversation) {
  const parts = [conversation.company?.tradeName ?? "Cliente"];
  if (conversation.order?.orderNumber) parts.push(`pedido nº ${conversation.order.orderNumber}`);
  return parts.join(" · ");
}

function Avatar({ name }: { name?: string }) {
  return (
    <span
      aria-hidden
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
    >
      {initials(name)}
    </span>
  );
}

/** Tela de atendimento: fila à esquerda, conversa à direita. */
export function SupportDesk() {
  const { user } = useAuth();
  const desk = useSupportDesk();
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const { selected } = desk;

  const isMine = selected?.assignedToId === user?.id;
  const isFree = Boolean(selected && !selected.assignedToId);
  const isOpen = selected?.status === "open";
  const canWrite = Boolean(selected && isOpen && (isMine || isFree) && desk.isConnected);

  // Mantém a última mensagem à vista.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [desk.messages.length, desk.selectedId]);

  const submit = () => {
    const content = draft.trim();
    if (!content || !canWrite) return;
    void desk
      .sendMessage(content)
      .then(() => setDraft(""))
      .catch(() => {
        // O hook mostra a falha.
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
    <div className="mx-auto flex h-[calc(100dvh-4rem)] max-w-6xl flex-col gap-4 p-4 md:p-6">
      <header className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm shadow-brand-500/30">
          <Headset className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-xl font-semibold leading-tight">Atendimento</h1>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <span
              aria-hidden
              className={`h-2 w-2 rounded-full ${desk.isConnected ? "bg-emerald-500" : "bg-amber-400"}`}
            />
            {desk.isConnected ? "Conectado" : "Conectando..."}
          </p>
        </div>
      </header>

      {desk.error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {desk.error}
        </p>
      )}

      <div className="flex min-h-0 flex-1 gap-4">
        <aside
          className={`${selected ? "hidden md:flex" : "flex"} w-full flex-col overflow-hidden rounded-2xl border bg-background shadow-sm md:w-80`}
          aria-label="Fila de conversas"
        >
          <div className="m-2 flex gap-1 rounded-xl bg-muted p-1" role="tablist">
            {(["open", "closed"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={desk.status === value}
                onClick={() => desk.changeStatus(value)}
                className={`flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  desk.status === value
                    ? "bg-background text-brand-600 shadow-sm dark:text-brand-400"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {value === "open" ? "Abertas" : "Encerradas"}
              </button>
            ))}
          </div>
          <ul className="flex-1 overflow-y-auto">
            {desk.isLoadingQueue && desk.queue.length === 0 && (
              <li className="flex justify-center p-6 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" aria-label="Carregando a fila" />
              </li>
            )}
            {!desk.isLoadingQueue && desk.queue.length === 0 && (
              <li className="flex flex-col items-center gap-2 p-8 text-center text-sm text-muted-foreground">
                <Inbox className="h-8 w-8 opacity-50" aria-hidden />
                Nenhuma conversa {desk.status === "open" ? "aberta" : "encerrada"}.
              </li>
            )}
            {desk.queue.map((conversation) => {
              const last = conversation.messages?.[0];
              const active = conversation.id === desk.selectedId;
              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => desk.select(conversation.id)}
                    aria-current={active ? "true" : undefined}
                    className={`flex w-full cursor-pointer gap-3 border-l-4 px-3 py-3 text-left transition-colors ${
                      active
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                        : "border-transparent hover:bg-muted/60"
                    }`}
                  >
                    <Avatar name={conversation.requester?.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold">
                          {conversation.requester?.name ?? "Solicitante"}
                        </span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatTime(conversation.lastMessageAt)}
                        </span>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{contextLabel(conversation)}</p>
                      <p className="mt-1 truncate text-sm text-foreground/80">
                        {last?.body ?? "Sem mensagens ainda"}
                      </p>
                      <span
                        className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${ownerTone(conversation, user?.id)}`}
                      >
                        {ownerLabel(conversation, user?.id)}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section
          className={`${selected ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-background shadow-sm`}
          aria-label="Conversa selecionada"
        >
          {!selected ? (
            <div className="m-auto flex flex-col items-center gap-3 p-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <MessagesSquare className="h-7 w-7" aria-hidden />
              </span>
              <p className="text-sm text-muted-foreground">Escolha uma conversa na fila.</p>
            </div>
          ) : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="-ml-2 md:hidden"
                    aria-label="Voltar para a fila"
                    onClick={() => desk.select(null)}
                  >
                    <ArrowLeft />
                  </Button>
                  <Avatar name={selected.requester?.name} />
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{selected.requester?.name ?? "Solicitante"}</h2>
                    <p className="truncate text-xs text-muted-foreground">
                      {contextLabel(selected)} · {ownerLabel(selected, user?.id)}
                    </p>
                  </div>
                </div>
                {isOpen && (
                  <div className="flex gap-2">
                    {isFree && (
                      <Button
                        type="button"
                        size="sm"
                        className="bg-brand-500 text-white hover:bg-brand-600"
                        onClick={() => void desk.assign(selected.id)}
                      >
                        Assumir
                      </Button>
                    )}
                    {(isMine || isFree) && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void desk.close(selected.id)}
                      >
                        Encerrar
                      </Button>
                    )}
                  </div>
                )}
              </header>

              <div
                ref={logRef}
                className="flex-1 space-y-2 overflow-y-auto bg-brand-50/40 p-4 dark:bg-transparent"
                role="log"
                aria-label="Mensagens"
              >
                {desk.messages.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">Sem mensagens ainda.</p>
                )}
                {desk.messages.map((message) => {
                  const own = message.authorId === user?.id;
                  return (
                    <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                          own
                            ? "rounded-br-md bg-brand-500 text-white"
                            : "rounded-bl-md border bg-background"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{message.body}</p>
                        <time
                          dateTime={message.created_at}
                          className={`mt-0.5 block text-right text-[10px] ${own ? "text-white/80" : "text-muted-foreground"}`}
                        >
                          {formatTime(message.created_at)}
                        </time>
                      </div>
                    </div>
                  );
                })}
                {!isOpen && (
                  <p className="mx-auto w-fit rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                    Conversa encerrada
                  </p>
                )}
              </div>

              <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t p-3">
                <textarea
                  aria-label="Resposta ao solicitante"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={2000}
                  rows={1}
                  placeholder={
                    !isOpen
                      ? "Conversa encerrada"
                      : isMine || isFree
                        ? "Escreva a resposta... (Enter envia, Shift+Enter quebra linha)"
                        : "Conversa de outro atendente"
                  }
                  className="max-h-32 min-h-10 min-w-0 flex-1 resize-none rounded-2xl border bg-muted/40 px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-brand-400 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-brand-500/20 disabled:cursor-not-allowed disabled:opacity-60 [field-sizing:content]"
                  disabled={!canWrite}
                />
                <Button
                  type="submit"
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-full bg-brand-500 text-white shadow-sm hover:bg-brand-600"
                  aria-label="Enviar resposta"
                  disabled={!canWrite || !draft.trim()}
                >
                  <Send />
                </Button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
