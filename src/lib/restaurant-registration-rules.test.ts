import { describe, expect, it } from "vitest";
import {
  getPasswordIssues,
  getRegistrationErrors,
  hasValidCnpjDigits,
  isAcceptedEmail,
  summarizeRegistrationErrors,
  type RestaurantFormData,
} from "./restaurant-registration-rules";

const valid: RestaurantFormData = {
  tradeName: "Bear Burger",
  legalName: "Bear Burger Ltda",
  cnpj: "12.345.678/0001-95",
  email: "loja@bear.com",
  phone: "(41) 99999-0000",
  password: "Senha@123",
  confirmPassword: "Senha@123",
  description: "Hambúrguer",
  actionRadius: "10",
  birthDate: "01/01/1990",
};

const errorsOf = (fields: Partial<RestaurantFormData>) =>
  getRegistrationErrors({ ...valid, ...fields }, { newAccount: true });

describe("regras do cadastro de restaurante (as mesmas do back)", () => {
  it("tudo certo não acusa nada", () => {
    expect(errorsOf({})).toEqual({});
    expect(summarizeRegistrationErrors({})).toBeNull();
  });

  it.each(["1", "50", "", " 7 ", "007"])("raio %j passa", (actionRadius) => {
    expect(errorsOf({ actionRadius })).toEqual({});
  });

  it.each(["0", "000", "51", "999", "-1", "1.5", "abc", "1000"])("raio %j é barrado", (actionRadius) => {
    expect(errorsOf({ actionRadius }).actionRadius).toMatch(/1 a 50 km/);
  });

  it("nome e razão social: de 5 a 125, sem contar espaço das pontas, emoji vale 1", () => {
    expect(errorsOf({ tradeName: "Pizza", legalName: "a".repeat(125) })).toEqual({});
    expect(errorsOf({ tradeName: "Bar  " }).tradeName).toMatch(/pelo menos 5/);
    expect(errorsOf({ tradeName: "Bar🍕" }).tradeName).toMatch(/pelo menos 5/);
    expect(errorsOf({ tradeName: "Zé 🍕🍔" })).toEqual({});
    expect(errorsOf({ legalName: "a".repeat(126) }).legalName).toMatch(/no máximo 125/);
  });

  it.each([
    ["12.345.678/0001-95", true],
    ["11222333000181", true],
    ["12.345.678/0001-90", false],
    ["11.111.111/1111-11", false],
    ["1234567800019", false],
    ["", false],
  ])("CNPJ %j válido: %s", (cnpj, ok) => {
    expect(hasValidCnpjDigits(cnpj)).toBe(ok);
  });

  it.each([
    ["loja@bear.com", true],
    ["loja.nova+1@bear.com.br", true],
    ["loja@bear", false],
    ["loja@bear.c", false],
    ["loja.@bear.com", false],
    ["loja..nova@bear.com", false],
    ["loja@-bear.com", false],
    ["loja nova@bear.com", false],
    ["@bear.com", false],
    ["loja", false],
    [`${"a".repeat(65)}@bear.com`, false],
  ])("e-mail %j aceito: %s", (email, ok) => {
    expect(isAcceptedEmail(email)).toBe(ok);
  });

  it("telefone precisa de 11 números", () => {
    expect(errorsOf({ phone: "(27) 3333-4444" }).phone).toMatch(/celular com DDD/);
    expect(errorsOf({ phone: "" }).phone).toBe("Preencha o telefone.");
  });

  it("símbolo da senha é só o que o back reconhece", () => {
    expect(getPasswordIssues("Senha1ç")).toEqual(["1 símbolo (ex.: ! @ #)"]);
    expect(getPasswordIssues("Senha1€")).toHaveLength(1);
    for (const symbol of "-#!$@£%^&*()_+|~=`{}[]:\";'<>?,./\\ ") {
      expect(getPasswordIssues(`Senha1${symbol}`), symbol).toEqual([]);
    }
  });

  it("logado não cobra senha nem nascimento", () => {
    const semConta = { ...valid, password: "", confirmPassword: "", birthDate: "" };
    expect(getRegistrationErrors(semConta, { newAccount: false })).toEqual({});
    expect(Object.keys(getRegistrationErrors(semConta, { newAccount: true }))).toEqual([
      "password",
      "confirmPassword",
      "birthDate",
    ]);
  });
});
