"use client";

import { useState } from "react";

/**
 * Página temporária para validar o envio de erros ao Sentry no preview.
 * Remover antes de mergear o PR #357.
 */
export default function SentryTestPage() {
  const [triggered, setTriggered] = useState(false);

  const handleClick = () => {
    setTriggered(true);
    (window as unknown as Record<string, () => void>).myUndefinedFunction();
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">Teste temporário do Sentry</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Clique no botão abaixo para disparar um erro de teste no navegador e
        conferir se o evento chega no painel do Sentry.
      </p>
      <button
        type="button"
        onClick={handleClick}
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        Disparar myUndefinedFunction()
      </button>
      {triggered && (
        <p className="text-xs text-muted-foreground">
          Erro disparado. Confira o Console e o painel do Sentry.
        </p>
      )}
    </main>
  );
}
