"use client";

import { ClipboardList, Home, LogIn, ShoppingCart, Store, User } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentType } from "react";

import { getPrimaryWorkspaceLink, getWorkspaceLinks } from "@/constants/workspace-links";
import { useAuth } from "@/contexts/auth-provider";
import { useCartActions } from "@/hooks/use-cart-actions";
import { useUserOrders } from "@/hooks/use-orders";
import { isActiveOrder } from "@/lib/order-status";
import { useAuthStore } from "@/stores";
import { getProfileRoute, isCompanyStaffRole } from "@/utils/role-helpers";

/**
 * Destinos da navegação principal do app, por tipo de conta. A barra de baixo
 * (celular) e o menu lateral (PC) leem daqui, para os dois nunca divergirem.
 */
export type AppNavItem = {
  /** "home", "cart", "orders", "profile", "management", "login" ou "workspace:<rota>". */
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  href?: string;
  /** Carrinho: mostra a quantidade de itens. */
  badge?: boolean;
  /** Pedidos: quantos estão em andamento (0 não mostra nada). */
  count?: number;
  protected?: boolean;
  // Ex: "Entrar" pro visitante anônimo - abre o modal de login no lugar,
  // sem navegar pra rota nenhuma.
  onSelect?: () => void;
};

const managementRoutes = [
  "/menu-management",
  "/category-management",
  "/financial-management",
];

export function getActiveNavId(pathname: string): string {
  if (pathname === "/cart" || pathname.startsWith("/checkout")) return "cart";

  if (pathname.startsWith("/orders") || pathname.startsWith("/order-status")) {
    return "orders";
  }

  if (
    pathname.startsWith("/profile") ||
    pathname.startsWith("/company-profile")
  ) {
    return "profile";
  }

  if (
    pathname.startsWith("/support") ||
    pathname.startsWith("/admin") ||
    managementRoutes.some((route) => pathname.startsWith(route))
  ) {
    return "management";
  }

  return "home";
}

type Options = {
  /**
   * Todas as áreas de trabalho da role, e não só a principal. A barra de
   * baixo tem três colunas e não comporta cinco destinos; o menu lateral é
   * lista vertical e comporta.
   */
  allWorkspaces?: boolean;
};

export function useAppNavItems({ allWorkspaces = false }: Options = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user: authUser, showAuthModal } = useAuth();
  const { user: storeUser, isAuthenticated } = useAuthStore();
  const { totalItems } = useCartActions();

  const user = storeUser || authUser;
  const isStaff = isCompanyStaffRole(user?.role);

  // Pedidos em andamento no ícone de Pedidos (ML-03). Mesma consulta e
  // mesma regra de "em andamento" das abas de Meus pedidos; a consulta se
  // repete sozinha enquanto houver pedido em andamento (useUserOrders).
  // Atendente do suporte não é cliente: o back nega os pedidos para ele.
  const isClient = isAuthenticated && !isStaff && user?.role !== "support";
  const { data: myOrders } = useUserOrders({ enabled: isClient });
  const activeOrdersCount = isClient
    ? (myOrders ?? []).filter(isActiveOrder).length
    : 0;

  const clientItems: AppNavItem[] = [
    { id: "home", label: "Início", icon: Home, href: "/" },
    {
      id: "cart",
      label: "Carrinho",
      icon: ShoppingCart,
      href: "/cart",
      badge: true,
    },
    {
      id: "orders",
      label: "Pedidos",
      icon: ClipboardList,
      href: "/orders",
      protected: true,
      count: activeOrdersCount,
    },
    {
      id: "profile",
      label: "Perfil",
      icon: User,
      href: "/profile",
      protected: true,
    },
  ];

  // Os destinos saem da role, não de constantes de owner/admin: um
  // financial mandado pra /menu-management ou /company-profile bate em
  // "Acesso Negado", já que o middleware nega as duas.
  const primary = getPrimaryWorkspaceLink(user?.role);
  const workspaces = allWorkspaces
    ? getWorkspaceLinks(user?.role)
    : primary
      ? [primary]
      : [];
  const workspaceItems: AppNavItem[] =
    workspaces.length > 0
      ? workspaces.map((area) => ({
          // A principal fica com "management", que é o id que a rota ativa
          // devolve nas telas de gestão.
          id: area === primary ? "management" : `workspace:${area.href}`,
          label: area.label,
          icon: area.icon,
          href: area.href,
          protected: true,
        }))
      : [
          {
            id: "management",
            label: "Gestão",
            icon: Store,
            href: "/menu-management",
            protected: true,
          },
        ];

  const staffItems: AppNavItem[] = [
    { id: "home", label: "Início", icon: Home, href: "/" },
    ...workspaceItems,
    {
      id: "profile",
      label: "Perfil",
      icon: User,
      href: getProfileRoute(user?.role),
      protected: true,
    },
  ];

  // Visitante anônimo: mesmas abas de navegação do cliente, menos as que só
  // fazem sentido com conta. "Pedidos" some (não existe pedido sem login) e
  // "Perfil" vira "Entrar", abrindo o login direto (sem navegar/redirecionar)
  // em vez de simular uma aba que só existe pra mandar de volta pro login.
  const guestItems: AppNavItem[] = clientItems
    .filter((item) => item.id !== "orders")
    .map((item) =>
      item.id === "profile"
        ? {
            id: "login",
            label: "Entrar",
            icon: LogIn,
            onSelect: () => showAuthModal("login"),
          }
        : item,
    );

  // Atendente do suporte: só o atendimento. As abas de cliente (carrinho,
  // pedidos, perfil) levam a rotas que o back nega para esse papel.
  const supportItems: AppNavItem[] = workspaces.map((area) => ({
    id: "management",
    label: area.label,
    icon: area.icon,
    href: area.href,
    protected: true,
  }));

  // O admin da plataforma segue o mesmo desenho: só a própria área.
  const items =
    user?.role === "support" || user?.role === "admin"
      ? supportItems
      : isStaff
        ? staffItems
        : isAuthenticated
          ? clientItems
          : guestItems;

  const navigate = (item: AppNavItem) => {
    if (item.onSelect) {
      item.onSelect();
      return;
    }

    if (item.protected && !user) {
      router.push("/?openAuth=true");
      return;
    }

    if (item.href) router.push(item.href);
  };

  return {
    items,
    activeId: getActiveNavId(pathname),
    navigate,
    cartCount: totalItems,
  };
}
