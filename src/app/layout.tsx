import { ErrorBoundary } from "@/components/error-boundary";
import { ChatWidget } from "@/components/chat-widget";
import { ThemeProvider } from "@/components/theme-provider";
import { AppFrame } from "@/components/ui/app-frame";
import { AuthProvider } from "@/contexts/auth-provider";
import { LastOrderNotice } from "@/components/last-order-notice";
import { NAV_COLLAPSE_SCRIPT } from "@/lib/nav-collapse";
import { Providers } from "@/providers";
import { NotificationsProvider } from "@/providers/notifications-provider";
import type { Metadata, Viewport } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import type React from "react";
import { Suspense } from "react";
import "./globals.css";

// Fonte dos mocks de UI (Lojas/Novidades): geométrica e arredondada, fica
// mais leve que a do sistema nos títulos em peso alto. Variável, então
// cobre 400-800 num arquivo só.
const figtree = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  title: {
    default: "Beara Delivery",
    template: "%s | Beara Delivery",
  },
  // Prévia do link (WhatsApp, redes). Sem promessa de prazo: o tempo de
  // entrega é de cada restaurante.
  description: "Peça nos restaurantes da sua cidade pelo Beara Delivery.",
  icons: {
    icon: [
      { url: "/icons/favicon.ico" },
      { url: "/icons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-48x48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  manifest: "/icons/site.webmanifest",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Beara Delivery",
    title: "Beara Delivery",
    description: "Peça nos restaurantes da sua cidade pelo Beara Delivery.",
    images: [
      {
        url: "/icons/og-image.png",
        width: 1200,
        height: 630,
        alt: "Beara Delivery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Beara Delivery",
    description: "Peça nos restaurantes da sua cidade pelo Beara Delivery.",
    images: ["/icons/twitter-card.png"],
  },
};
export const viewport: Viewport = {
  themeColor: "#FF7A00",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Teclado do celular (LDMF-541): no Android a página encolhe até ele, em
  // vez de o teclado cobrir a parte de baixo. O Safari do iPhone ignora; lá
  // quem compensa é o DialogContent (useKeyboardViewport).
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Menu lateral recolhido: aplica antes da primeira pintura, senão
            ele abre largo e encolhe na hidratação. Texto fixo, sem dado de
            fora. */}
        <script dangerouslySetInnerHTML={{ __html: NAV_COLLAPSE_SCRIPT }} />
      </head>
      <body
        className={`font-sans ${figtree.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <ErrorBoundary>
            <Providers>
              <AuthProvider>
                <NotificationsProvider>
                  <AppFrame>
                    {/* Back fora do ar com pedido salvo no aparelho: leva à
                        página de emergência (src/lib/last-order.ts). */}
                    <LastOrderNotice />
                    <Suspense fallback={null}>{children}</Suspense>
                    <ChatWidget />
                  </AppFrame>
                </NotificationsProvider>
              </AuthProvider>
            </Providers>
          </ErrorBoundary>
        </ThemeProvider>
      </body>
    </html>
  );
}
