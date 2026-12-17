import { describe, expect, it } from "vitest";
import {
  describeSizeConsumption,
  doughWarning,
  parsePositiveDecimal,
  summarizeFlavorNames,
} from "./pizza-size";

describe("doughWarning", () => {
  it("sem massa escolhida não avisa", () => {
    expect(doughWarning(undefined)).toBeNull();
  });

  it("massa em unidades não avisa", () => {
    expect(doughWarning({ description: "Massa de pizza grande", unit: "un" })).toBeNull();
  });

  it("avisa ingrediente em gramas (caso da 4 queijos com Frango)", () => {
    expect(doughWarning({ description: "Frango", unit: "g" })).toMatch(/contado em g/);
  });

  it("avisa ingrediente em unidades que não parece massa", () => {
    expect(doughWarning({ description: "Ovo", unit: "un" })).toMatch(/não parece uma massa/);
  });

  it("aceita 'disco' e acento no nome", () => {
    expect(doughWarning({ description: "Disco de pizza", unit: "un" })).toBeNull();
  });
});

describe("describeSizeConsumption", () => {
  it("Grande dividida: 1 massa e metade de cada sabor", () => {
    expect(
      describeSizeConsumption({ sizeName: "Grande", maxFlavors: 3, recipeFactor: 1, hasDough: true }),
    ).toBe("Uma Grande ½ + ½ baixa 1 massa e metade da receita de cada sabor.");
  });

  it("Broto inteira com metade da receita", () => {
    expect(
      describeSizeConsumption({ sizeName: "Broto", maxFlavors: 1, recipeFactor: 0.5, hasDough: false }),
    ).toBe("Uma Broto baixa metade da receita do sabor.");
  });

  it("tamanho com metade da receita dividido: ¼ de cada sabor", () => {
    expect(
      describeSizeConsumption({ sizeName: "Média", maxFlavors: 2, recipeFactor: 0.5, hasDough: false }),
    ).toBe("Uma Média ½ + ½ baixa ¼ da receita de cada sabor.");
  });

  it("Média dividida com ¾ da receita", () => {
    expect(
      describeSizeConsumption({ sizeName: "Média", maxFlavors: 2, recipeFactor: 0.75, hasDough: true }),
    ).toBe("Uma Média ½ + ½ baixa 1 massa e metade de ¾ da receita de cada sabor.");
  });
});

describe("parsePositiveDecimal", () => {
  it("aceita vírgula e recusa vazio, zero e texto", () => {
    expect(parsePositiveDecimal("0,75")).toBe(0.75);
    expect(parsePositiveDecimal("")).toBeUndefined();
    expect(parsePositiveDecimal("0")).toBeUndefined();
    expect(parsePositiveDecimal("abc")).toBeUndefined();
  });
});

describe("summarizeFlavorNames", () => {
  it("tira o prefixo 'Pizza' e resume a partir de 4 sabores", () => {
    expect(summarizeFlavorNames(["Pizza Calabresa"])).toBe("Calabresa");
    expect(summarizeFlavorNames(["Pizza Calabresa", "Pizza Mussarela"])).toBe("Calabresa e Mussarela");
    expect(
      summarizeFlavorNames(["Pizza A", "Pizza B", "Pizza C", "Pizza D", "Pizza E"]),
    ).toBe("A, B, C e mais 2");
  });
});
