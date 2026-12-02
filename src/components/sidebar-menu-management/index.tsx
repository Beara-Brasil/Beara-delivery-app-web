"use client";

import { cn } from "@/lib/utils";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import {
  ChefHat,
  ClipboardList,
  House,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  TrendingUp,
  User,
  UserCog,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/auth-provider";
import { useNavCollapsed } from "@/hooks/use-nav-collapsed";
import { RoleBadge } from "@/components/role-badge";
import { BearDeliveryLogo } from "../ui/bear-delivery-logo";


type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

type NavLink = {
  href: string;
  label: string;
  icon: typeof House;
  /**
   * Sem role = visível para qualquer usuário autenticado.
   *
   * Isto é visibilidade de menu, não autorização: quem decide o acesso é o
   * ROUTE_PERMISSIONS + middleware. A lista aqui é subconjunto do que a role
   * pode abrir - nunca deve listar rota que ela não acessa, senão o item
   * leva direto pro "Acesso Negado".
   */
  roles?: string[];
};

const navGroups: { label: string; links: NavLink[] }[] = [
  {
    label: "Gestão",
    links: [
      {
        href: "/menu-management",
        label: "Cardápio",
        icon: UtensilsCrossed,
        roles: ["owner", "admin", "manager"],
      },
      {
        href: "/category-management",
        label: "Categorias",
        icon: LayoutGrid,
        roles: ["owner", "admin", "manager"],
      },
      {
        href: "/kitchen",
        label: "Cozinha",
        icon: ChefHat,
        roles: ["owner", "admin", "manager", "cook"],
      },
      {
        href: "/team-management",
        label: "Equipe",
        icon: UserCog,
        roles: ["owner", "admin", "manager"],
      },
    ],
  },
  {
    label: "Financeiro",
    links: [
      {
        href: "/financial-management/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        roles: ["owner", "admin", "manager", "financial"],
      },
      {
        href: "/financial-management/finance",
        label: "Finanças",
        icon: TrendingUp,
        roles: ["owner", "admin", "manager", "financial"],
      },
      {
        href: "/financial-management/cash-register",
        label: "Caixa",
        icon: Wallet,
        roles: ["owner", "admin", "manager", "financial"],
      },
      {
        href: "/financial-management/orders",
        label: "Pedidos",
        icon: ClipboardList,
        roles: ["owner", "admin", "manager", "financial"],
      },
      {
        href: "/financial-management/customers",
        label: "Clientes",
        icon: Users,
        roles: ["owner", "admin", "manager", "financial"],
      },
      // Preferencias de quem usa a area, e nao cadastro da empresa: o
      // ROUTE_PERMISSIONS sempre liberou a tela pro financeiro, e so o link
      // ficava escondido dele - acesso sem caminho.
      {
        href: "/financial-management/settings",
        label: "Configurações",
        icon: Settings,
        roles: ["owner", "admin", "financial"],
      },
    ],
  },
  {
    label: "Conta",
    links: [
      {
        href: "/company-profile",
        label: "Perfil da Empresa",
        icon: User,
        roles: ["owner", "admin"],
      },
      {
        href: "/profile",
        label: "Perfil",
        icon: User,
        roles: ["manager", "cook", "delivery", "financial", "client"],
      },
    ],
  },
];

/**
 * `collapsible`: só o menu fixo do PC recolhe. A gaveta do celular abre em
 * portal, também debaixo do <html> com o atributo, e por isso as classes
 * `nav-collapsed:` só entram quando esta flag vem ligada.
 */
function SidebarContent({
  onClose,
  collapsible = false,
}: {
  onClose?: () => void;
  collapsible?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, user } = useAuth();
  const { collapsed, toggle } = useNavCollapsed();
  /** Classes que só valem no menu recolhido do PC. */
  const whenCollapsed = (classes: string) => (collapsible ? classes : "");

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const handleLogout = () => {
    logout();
    router.push("/");
    onClose?.();
  };

  // Sem role carregada ainda (SSR/primeira hidratação): não mostra nada que
  // dependa de permissão, só o que é livre para qualquer autenticado.
  const canSee = (link: NavLink) => !link.roles || (!!user?.role && link.roles.includes(user.role));

  const visibleGroups = navGroups
    .map((group) => ({ ...group, links: group.links.filter(canSee) }))
    .filter((group) => group.links.length > 0);

  return (
    <div className="flex h-full flex-col bg-card text-foreground">
      <div
        className={cn(
          "flex shrink-0 items-center justify-between px-[18px] py-4",
          whenCollapsed("nav-collapsed:justify-center nav-collapsed:px-0"),
        )}
      >
        <Link
          href="/"
          aria-label="Beara Delivery - início"
          className="flex min-w-0 items-center shrink-0"
        >
          <BearDeliveryLogo
            wordmarkClassName={whenCollapsed("nav-collapsed:hidden")}
          />
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-1">
        {visibleGroups.map((group) => (
          <div key={group.label} className="mt-4 first:mt-3">
            <p
              className={cn(
                "mb-2 px-3 text-[10.5px] font-extrabold uppercase tracking-normal text-muted-foreground",
                whenCollapsed("nav-collapsed:sr-only"),
              )}
            >
              {group.label}
            </p>
            {/* Recolhido, o nome do grupo vira um traço entre os ícones. */}
            {collapsible && (
              <div
                aria-hidden
                className="mx-2 mb-2 hidden h-px bg-border nav-collapsed:block"
              />
            )}
            <div className="space-y-1.5">
              {group.links.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);

                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onClose}
                    title={collapsible ? label : undefined}
                    className={cn(
                      "flex h-[38px] items-center gap-[11px] rounded-[14px] px-3 text-[13px] font-semibold transition-colors",
                      whenCollapsed("nav-collapsed:justify-center nav-collapsed:px-0"),
                      // Ativo em fundo claro com texto laranja: o laranja
                      // cheio fica pros botões de ação.
                      active
                        ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300"
                        : "text-foreground/80 hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active
                          ? "text-brand-600 dark:text-brand-300"
                          : "text-muted-foreground",
                      )}
                    />
                    <span
                      className={cn(
                        "truncate",
                        whenCollapsed("nav-collapsed:sr-only"),
                      )}
                    >
                      {label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sair discreto, na mesma linha da versão. Abaixo de sm o header
          cede a linha ao título e não mostra o papel; ele vem pra cá. */}
      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-2 border-t border-border px-3 py-2.5",
          whenCollapsed("nav-collapsed:flex-col nav-collapsed:gap-1"),
        )}
      >
        <button
          type="button"
          onClick={handleLogout}
          title={collapsible ? "Sair" : undefined}
          className={cn(
            "flex h-[38px] cursor-pointer items-center gap-2 rounded-[10px] px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            whenCollapsed("nav-collapsed:w-full nav-collapsed:justify-center nav-collapsed:px-0"),
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className={whenCollapsed("nav-collapsed:sr-only")}>Sair</span>
        </button>
        <div
          className={cn(
            "flex min-w-0 items-center gap-2 text-[10.5px] font-semibold text-muted-foreground",
            whenCollapsed("nav-collapsed:hidden"),
          )}
        >
          <RoleBadge className="py-0 text-[10.5px] sm:hidden" />
          <span>v1.0.0</span>
        </div>
        {collapsible && (
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
            className="flex h-[38px] w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground nav-collapsed:w-full"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    setIsDesktop(mq.matches);
    const handler = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return (
    <>
      {/* O menu fixo depende só de CSS, e não do matchMedia: assim ele já
          vem no HTML do servidor e não some até a página hidratar. */}
      <aside className="fixed left-0 top-0 z-40 hidden h-full w-(--nav-rail) border-r border-border bg-card transition-[width] duration-200 ease-out lg:block">
        <SidebarContent collapsible />
      </aside>

      {/* O matchMedia só impede a gaveta de abrir no desktop, onde o menu
          fixo já está na tela. */}
      <SheetPrimitive.Root
        open={isOpen && !isDesktop}
        onOpenChange={(open) => !open && onClose()}
      >
        <SheetPrimitive.Portal>
          <SheetPrimitive.Overlay
            className={cn(
              "fixed inset-0 z-40 bg-black/50",
              "data-[state=open]:animate-in data-[state=open]:fade-in-0",
              "data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
            )}
          />
          <SheetPrimitive.Content
            className={cn(
              "fixed left-0 top-0 z-50 h-full w-sidebar border-r border-border bg-card shadow-lg",
              "data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:slide-in-from-left-8 data-[state=open]:duration-200",
              "data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=closed]:slide-out-to-left-8 data-[state=closed]:duration-200",
            )}
          >
            <SheetPrimitive.Title asChild>
              <span className="sr-only">Menu de navegação</span>
            </SheetPrimitive.Title>
            <SidebarContent onClose={onClose} />
          </SheetPrimitive.Content>
        </SheetPrimitive.Portal>
      </SheetPrimitive.Root>
    </>
  );
}
