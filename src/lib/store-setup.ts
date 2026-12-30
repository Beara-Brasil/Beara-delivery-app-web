import { getPersistedDays, toDayHours } from "@/constants/opening-hours";
import type { Restaurant } from "@/types/restaurant";
import { hasRoutePermission } from "@/utils/permissions";

/**
 * Passos do cadastro da loja que o aviso "Cadastro incompleto" acompanha.
 *
 * Tudo é conferido com os dados públicos da loja (os mesmos que o cliente
 * vê), e não com as rotas `/me`: assim o resultado é o mesmo para dono,
 * gerente e admin, que entram com contas diferentes.
 *
 * O aviso não diz que a loja está escondida: o back mostra na home toda
 * loja com status `active`, mesmo incompleta. "Área e taxa de entrega" do
 * design virou "endereço da loja": o restaurante não configura área nem
 * taxa, o frete é a regra fixa do back calculada a partir do endereço.
 */
export type StoreSetupStepId = "menu" | "address" | "mercado-pago" | "hours";

export interface StoreSetupStep {
  id: StoreSetupStepId;
  title: string;
  /** Nome curto, para a frase "Falta: ...". */
  short: string;
  description: string;
  /** Texto do botão que leva à tela do passo. */
  cta: string;
  href: string;
  /** `data-guide` do lugar da tela em que o passo se faz. */
  target: string;
  done: boolean;
  /** A pessoa logada consegue abrir a tela do passo. */
  canComplete: boolean;
}

export interface StoreSetupInput {
  productCount: number;
  restaurant: Pick<Restaurant, "Address" | "onlinePaymentEnabled">;
  /** Resposta de GET /opening-hours/:companyId (ou só a lista de dias). */
  openingHours: unknown;
  role?: string;
}

const STEP_DEFINITIONS: Omit<StoreSetupStep, "done" | "canComplete">[] = [
  {
    id: "menu",
    title: "Cadastrar cardápio",
    short: "cardápio",
    description: "Cadastre pelo menos um prato para os clientes poderem pedir.",
    cta: "Cadastrar",
    href: "/menu-management",
    target: "adicionar-prato",
  },
  {
    id: "address",
    title: "Cadastrar endereço da loja",
    short: "endereço da loja",
    description: "É a partir dele que o app calcula o frete até o cliente.",
    cta: "Cadastrar",
    href: "/company-profile",
    target: "passo-endereco",
  },
  {
    id: "mercado-pago",
    title: "Conectar conta Mercado Pago",
    short: "conta Mercado Pago",
    description: "Necessário para receber pagamentos por Pix e cartão pelo app.",
    cta: "Conectar",
    href: "/financial-management/settings",
    target: "passo-mercado-pago",
  },
  // O horário fica por último de propósito: com um dia salvo, a loja passa a
  // aceitar pedidos. A ordem é só a da lista, nenhum passo trava o outro.
  {
    id: "hours",
    title: "Definir horário de funcionamento",
    short: "horário de funcionamento",
    description:
      "Depois de salvar, a loja passa a aceitar pedidos nesses horários. Deixe para quando estiver tudo pronto.",
    cta: "Definir",
    href: "/company-profile",
    target: "passo-horario",
  },
];

function isStepDone(id: StoreSetupStepId, input: StoreSetupInput): boolean {
  switch (id) {
    case "menu":
      return input.productCount > 0;
    case "address":
      // Endereço apagado vem com isActive: false (soft delete).
      return (input.restaurant.Address ?? []).some(
        (address) => address.isActive !== false,
      );
    case "hours":
      return getPersistedDays(toDayHours(input.openingHours)).length > 0;
    case "mercado-pago":
      return input.restaurant.onlinePaymentEnabled === true;
  }
}

export function buildStoreSetupSteps(input: StoreSetupInput): StoreSetupStep[] {
  return STEP_DEFINITIONS.map((step) => ({
    ...step,
    done: isStepDone(step.id, input),
    canComplete: input.role ? hasRoutePermission(step.href, input.role) : false,
  }));
}

/** "cardápio", "cardápio e horário", "cardápio, endereço e horário". */
export function formatMissingSteps(steps: StoreSetupStep[]): string {
  const names = steps.filter((step) => !step.done).map((step) => step.short);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}
