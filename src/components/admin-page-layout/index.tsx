"use client";

import { BiliGuide, loadBiliGuide } from "@/components/bili-guide/lazy";
import type { PageGuide, PageGuideLoader } from "@/components/bili-guide/types";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { RoleBadge } from "@/components/role-badge";
import Sidebar from "@/components/sidebar-menu-management";
import { StoreSetupNotice } from "@/components/store-setup-notice";
import { SetupStepLocator } from "@/components/store-setup-notice/step-locator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  CircleHelp,
  Menu,
  RefreshCw,
  Volume2,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";

/**
 * O botão único do header. Na maioria das telas é o "Atualizar"; o que muda
 * por tela é o rótulo, o ícone e a ação (em Configurações vira "Restaurar
 * padrão"). Ações que não cabem aqui (criar, buscar, filtrar) ficam no corpo.
 */
export interface AdminHeaderAction {
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
  /** Em andamento: gira o ícone e troca o rótulo por busyLabel. */
  busy?: boolean;
  busyLabel?: string;
}

interface AdminPageLayoutProps {
  title: string;
  icon: LucideIcon;
  subtitle?: string;
  action?: AdminHeaderAction;
  /**
   * Liga/desliga o som de pedido novo (Cozinha). Ícone de alto-falante, e não
   * de sino, pra não ser confundido com o sino de notificações ao lado.
   */
  sound?: { enabled: boolean; onToggle: () => void };
  /** Conteúdo do modal de Ajuda. Sem ele, o modal mostra o aviso padrão. */
  help?: ReactNode;
  /**
   * Guia da tela, explicado pelo Bili no botão Ajuda (no lugar do modal).
   * Função que baixa o texto: nem ele nem o Bili pesam na abertura da tela.
   * Passe uma função do topo do arquivo, com `import()` dentro.
   */
  guide?: PageGuideLoader;
  children: ReactNode;
  mainClassName?: string;
  /**
   * Trava a página na altura da janela: o main ocupa o que sobra abaixo do
   * header, seja qual for a altura dele. Pra telas que rolam só por dentro
   * (Cozinha), em vez de descontar uma altura fixa de header.
   */
  fillViewport?: boolean;
}

const headerButtonClass =
  "flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-border bg-card text-xs font-bold text-brand-500 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-brand-950/40";

export function AdminPageLayout({
  title,
  icon: Icon,
  subtitle,
  action,
  sound,
  help,
  guide,
  children,
  mainClassName,
  fillViewport = false,
}: AdminPageLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [openGuide, setOpenGuide] = useState<PageGuide | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [guideFailed, setGuideFailed] = useState(false);
  const stickyRef = useRef<HTMLDivElement>(null);
  const helpButtonRef = useRef<HTMLButtonElement>(null);
  const ActionIcon = action?.icon ?? RefreshCw;
  const actionLabel =
    action?.busy && action.busyLabel ? action.busyLabel : action?.label;

  const handleHelp = async () => {
    if (!guide) {
      setHelpOpen(true);
      return;
    }
    if (guideLoading) return;
    setGuideLoading(true);
    setGuideFailed(false);
    try {
      const [content] = await Promise.all([guide(), loadBiliGuide()]);
      // Enquanto baixava, a pessoa abriu outra janela: a ajuda não entra por
      // cima do que ela está digitando.
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      setOpenGuide(content);
    } catch {
      setGuideFailed(true);
      setHelpOpen(true);
    } finally {
      setGuideLoading(false);
    }
  };

  return (
    <>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* O menu é fixed e não empurra nada: o recuo vem da mesma largura
          (--nav-rail: aberto ou recolhido) que o menu usa, e cada tela só
          cuida do próprio respiro. */}
      <div
        className={cn(
          "flex flex-col bg-muted text-foreground transition-[margin] duration-200 ease-out lg:ml-(--nav-rail)",
          fillViewport
            ? "h-dvh overflow-hidden print:h-auto print:overflow-visible"
            : "min-h-screen",
        )}
      >
        {/* Aviso de cadastro incompleto e header grudam juntos no topo: o
            aviso fica à vista enquanto a pessoa rola (pedido do produto).
            z-30: acima de tudo que rola nas telas (o botão "Arraste" do
            Cardápio, a camada do card de prato e os ícones dos campos usam
            z-10 e, com o header também em z-10, apareciam por cima dele ao
            rolar; LDMF-495). Abaixo do menu lateral (z-40) e dos modais (z-50). */}
        <div ref={stickyRef} className="sticky top-0 z-30">
          <StoreSetupNotice />
          <header className="border-b bg-card print:hidden">
            {/* Uma linha só em todas as larguras: o botão da tela vira só
                ícone no mobile, pra não empurrar o sino pra baixo. */}
            <div className="flex min-h-[52px] items-center justify-between gap-2 p-3 sm:gap-3 lg:px-8">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((open) => !open)}
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-card shadow-sm transition-colors hover:bg-muted lg:hidden"
                  aria-label="Abrir menu lateral"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <div className="flex min-w-0 items-center gap-2">
                  <Icon className="h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    {/* Quebra em até 2 linhas em vez de truncar: no mobile
                        truncar virava "Co…". */}
                    <h1 className="line-clamp-2 bg-linear-to-r from-brand-500 to-brand-500 bg-clip-text text-base leading-tight font-bold break-words text-transparent sm:text-lg">
                      {title}
                    </h1>
                    {subtitle && (
                      <p className="truncate text-[11.5px] leading-snug font-medium text-muted-foreground sm:text-xs">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {action && (
                  <button
                    type="button"
                    onClick={action.onClick}
                    disabled={action.disabled || action.busy}
                    aria-label={actionLabel}
                    title={actionLabel}
                    className={cn(headerButtonClass, "w-9 sm:w-auto sm:px-3.5")}
                  >
                    <ActionIcon
                      className={cn("h-3.5 w-3.5", action.busy && "animate-spin")}
                    />
                    <span className="hidden sm:inline">{actionLabel}</span>
                  </button>
                )}
                {sound && (
                  <button
                    type="button"
                    onClick={sound.onToggle}
                    aria-pressed={sound.enabled}
                    aria-label={sound.enabled ? "Som ligado" : "Som desligado"}
                    title={sound.enabled ? "Som ligado" : "Som desligado"}
                    className={cn(
                      headerButtonClass,
                      "w-9",
                      !sound.enabled && "text-muted-foreground",
                    )}
                  >
                    {sound.enabled ? (
                      <Volume2 className="h-4 w-4" />
                    ) : (
                      <VolumeX className="h-4 w-4" />
                    )}
                  </button>
                )}
                <button
                  ref={helpButtonRef}
                  type="button"
                  onClick={handleHelp}
                  aria-busy={guideLoading || undefined}
                  aria-label="Ajuda sobre esta página"
                  title="Ajuda"
                  className={cn(headerButtonClass, "w-9")}
                >
                  <CircleHelp className="h-4 w-4" />
                </button>
                {/* No mobile o papel aparece no menu lateral, pra não disputar
                    a linha com o título. */}
                <RoleBadge className="hidden sm:inline-flex" />
                <NotificationBell audience="management" />
              </div>
            </div>
          </header>
        </div>

        <main
          className={cn(
            "flex-1 pb-20 md:pb-10",
            fillViewport && "flex min-h-0 flex-col",
            mainClassName,
          )}
        >
          {children}
        </main>
      </div>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ajuda: {title}</DialogTitle>
            <DialogDescription>Como esta página funciona.</DialogDescription>
          </DialogHeader>
          <div className="text-sm text-muted-foreground">
            {guideFailed
              ? "Não foi possível abrir a ajuda. Confira a internet e tente de novo."
              : (help ?? "O guia desta página ainda está sendo preparado.")}
          </div>
        </DialogContent>
      </Dialog>

      <SetupStepLocator headerRef={stickyRef} returnFocusRef={helpButtonRef} />

      {openGuide && (
        <BiliGuide
          guide={openGuide}
          onClose={() => setOpenGuide(null)}
          headerRef={stickyRef}
          returnFocusRef={helpButtonRef}
        />
      )}
    </>
  );
}
