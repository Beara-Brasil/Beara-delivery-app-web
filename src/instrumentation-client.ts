// Sentry no navegador do cliente (Next 15.3+).
// Integrado pela Vercel (org: beara, project: beara-delivery-web-front).
import * as Sentry from "@sentry/nextjs";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  // Sem DSN (dev local, CI) o SDK fica desligado e nao manda nada.
  enabled: Boolean(dsn),
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
  // Desliga coleta automatica de dados que podem identificar usuarios
  // (cookie like_session, headers, query string com lat/lng, variaveis locais).
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    stackFrameVariables: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
  },
  // Sem Session Replay de proposito (LDMF-477): dobrava o travamento na
  // abertura das telas e somava 2 a 4 MB por aba.
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
