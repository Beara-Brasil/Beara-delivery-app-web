import { describe, expect, it } from "vitest";
import {
  buildStoreSetupSteps,
  formatMissingSteps,
  type StoreSetupInput,
} from "./store-setup";

const address = {
  id: "end-1",
  street: "Rua de Teste",
  number: "100",
  city: "Cidade Teste",
  state: "RR",
  neighborhood: "Centro",
  latitude: "2.82",
  longitude: "-60.67",
} satisfies NonNullable<StoreSetupInput["restaurant"]["Address"]>[number];

const emptyStore: StoreSetupInput = {
  productCount: 0,
  restaurant: { Address: [], onlinePaymentEnabled: false },
  openingHours: { isOpen: false, linkedToCashRegister: false, days: [] },
  role: "owner",
};

const completeStore: StoreSetupInput = {
  productCount: 3,
  restaurant: { Address: [address], onlinePaymentEnabled: true },
  openingHours: {
    isOpen: true,
    linkedToCashRegister: false,
    days: [{ day: 1, openTime: "10:00", closeTime: "22:00" }],
  },
  role: "owner",
};

function doneById(input: StoreSetupInput) {
  return Object.fromEntries(
    buildStoreSetupSteps(input).map((step) => [step.id, step.done]),
  );
}

describe("passos do cadastro da loja", () => {
  it("loja nova: os quatro passos pendentes, com o horário por último", () => {
    const steps = buildStoreSetupSteps(emptyStore);
    expect(steps.map((step) => step.id)).toEqual([
      "menu",
      "address",
      "mercado-pago",
      "hours",
    ]);
    expect(steps.every((step) => !step.done)).toBe(true);
  });

  it("loja completa: os quatro passos feitos", () => {
    expect(doneById(completeStore)).toEqual({
      menu: true,
      address: true,
      hours: true,
      "mercado-pago": true,
    });
  });

  it("cardápio conta a partir de um produto", () => {
    expect(doneById({ ...emptyStore, productCount: 1 }).menu).toBe(true);
  });

  it("endereço apagado (isActive: false) não conta", () => {
    const deleted = { ...address, isActive: false };
    expect(
      doneById({
        ...emptyStore,
        restaurant: { ...emptyStore.restaurant, Address: [deleted] },
      }).address,
    ).toBe(false);
  });

  it("loja sem lista de endereços na resposta fica com o passo pendente", () => {
    expect(
      doneById({ ...emptyStore, restaurant: { onlinePaymentEnabled: false } })
        .address,
    ).toBe(false);
  });

  it("horário conta com um dia salvo com abertura e fechamento", () => {
    expect(doneById({ ...emptyStore, openingHours: completeStore.openingHours }).hours).toBe(true);
  });

  it("dia sem horário de fechamento não conta como horário definido", () => {
    expect(
      doneById({
        ...emptyStore,
        openingHours: { days: [{ day: 1, openTime: "10:00", closeTime: "" }] },
      }).hours,
    ).toBe(false);
  });

  it("Mercado Pago só conta com onlinePaymentEnabled verdadeiro (ausente = não conectado)", () => {
    expect(
      doneById({ ...emptyStore, restaurant: { Address: [] } })["mercado-pago"],
    ).toBe(false);
  });
});

describe("a ordem não trava nenhum passo", () => {
  it("loja que não usa o Mercado Pago ainda consegue definir o horário", () => {
    const hours = buildStoreSetupSteps({
      ...completeStore,
      restaurant: { Address: [address], onlinePaymentEnabled: false },
      openingHours: { days: [] },
    }).at(-1);
    expect(hours).toMatchObject({
      id: "hours",
      done: false,
      canComplete: true,
      href: "/company-profile",
    });
  });
});

describe("quem consegue fazer cada passo", () => {
  function canCompleteById(role?: string) {
    return Object.fromEntries(
      buildStoreSetupSteps({ ...emptyStore, role }).map((step) => [
        step.id,
        step.canComplete,
      ]),
    );
  }

  it.each(["owner", "admin"])("%s abre a tela de todos os passos", (role) => {
    expect(canCompleteById(role)).toEqual({
      menu: true,
      address: true,
      hours: true,
      "mercado-pago": true,
    });
  });

  it("gerente não abre o Perfil da Empresa: endereço e horário ficam com o dono", () => {
    expect(canCompleteById("manager")).toEqual({
      menu: true,
      address: false,
      hours: false,
      "mercado-pago": true,
    });
  });

  it("sem papel, nenhum passo tem atalho", () => {
    expect(Object.values(canCompleteById(undefined))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe("frase do que falta", () => {
  it("lista os pendentes com vírgula e 'e' no último", () => {
    expect(formatMissingSteps(buildStoreSetupSteps(emptyStore))).toBe(
      "cardápio, endereço da loja, conta Mercado Pago e horário de funcionamento",
    );
  });

  it("dois pendentes", () => {
    expect(
      formatMissingSteps(
        buildStoreSetupSteps({
          ...completeStore,
          openingHours: { days: [] },
          restaurant: { Address: [address], onlinePaymentEnabled: false },
        }),
      ),
    ).toBe("conta Mercado Pago e horário de funcionamento");
  });

  it("um pendente", () => {
    expect(
      formatMissingSteps(
        buildStoreSetupSteps({ ...completeStore, productCount: 0 }),
      ),
    ).toBe("cardápio");
  });

  it("nada pendente", () => {
    expect(formatMissingSteps(buildStoreSetupSteps(completeStore))).toBe("");
  });
});
