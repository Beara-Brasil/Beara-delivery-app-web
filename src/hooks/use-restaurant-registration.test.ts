import { act, renderHook } from "@testing-library/react";
import type { FormEvent } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiService } from "@/services/api";
import { useAuthStore } from "@/stores";
import { useRestaurantRegistration } from "./use-restaurant-registration";

const { router } = vi.hoisted(() => ({ router: { push: vi.fn() } }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));

vi.mock("@/services/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api")>();
  return {
    ...actual,
    apiService: {
      register: vi.fn(),
      verifyOtp: vi.fn(),
      login: vi.fn(),
      logout: vi.fn(),
      companies: { create: vi.fn() },
    },
  };
});

const api = vi.mocked(apiService, true);

const valid = {
  tradeName: "Bear Burger",
  legalName: "Bear Burger Ltda",
  cnpj: "12.345.678/0001-95",
  email: "Loja@Bear.com",
  phone: "(41) 99999-0000",
  password: "Senha@123",
  confirmPassword: "Senha@123",
  description: "Hambúrguer artesanal",
  birthDate: "01/01/1990",
};

type Hook = ReturnType<typeof renderHook<ReturnType<typeof useRestaurantRegistration>, unknown>>["result"];

function type(result: Hook, fields: Partial<typeof valid>) {
  for (const [field, value] of Object.entries(fields)) {
    act(() => result.current.handleInputChange(field as keyof typeof valid, value));
  }
}

const event = () => ({ preventDefault: vi.fn() }) as unknown as FormEvent;

async function submit(result: Hook) {
  const e = event();
  await act(async () => {
    await result.current.handleSubmit(e);
  });
  return e;
}

describe("useRestaurantRegistration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    // Padrão: o login dentro do /api/auth/register deu certo e criou a
    // sessão. A conta pendente, que pede o código, tem bloco próprio.
    api.register.mockResolvedValue({
      success: true,
      data: { data: { user: { id: "u1" } }, sessionCreated: true },
    } as never);
    api.companies.create.mockResolvedValue({ success: true, data: { id: "c1" } } as never);
    api.verifyOtp.mockResolvedValue({ success: true, data: "ok" } as never);
    api.login.mockResolvedValue({ success: true, data: { data: { user: { id: "u1" } } } } as never);
  });

  afterEach(() => {
    vi.useRealTimers();
    act(() => useAuthStore.getState().logout());
  });

  describe("formulário", () => {
    it("e-mail em minúsculas", () => {
      const { result } = renderHook(() => useRestaurantRegistration());

      type(result, { email: "Loja@Bear.COM" });

      expect(result.current.registerData.email).toBe("loja@bear.com");
    });

    it("senha exige tamanho, maiúscula, minúscula, número e símbolo", () => {
      const { result } = renderHook(() => useRestaurantRegistration());

      type(result, { password: "abc" });

      expect(result.current.passwordErrors).toEqual([
        "mínimo 6 caracteres",
        "1 letra maiúscula",
        "1 número",
        "1 símbolo (ex.: ! @ #)",
      ]);
    });

    it("confere a confirmação nos dois sentidos", () => {
      const { result } = renderHook(() => useRestaurantRegistration());

      type(result, { password: "Senha@123", confirmPassword: "Senha@124" });
      expect(result.current.passwordMatch).toBe(false);

      type(result, { password: "Senha@124" });
      expect(result.current.passwordMatch).toBe(true);
    });

    it("só é válido com os obrigatórios, senha forte e confirmação igual", () => {
      const { result } = renderHook(() => useRestaurantRegistration());

      type(result, { ...valid, legalName: "" });
      expect(result.current.isFormValid).toBeFalsy();

      type(result, { legalName: "Bear Burger Ltda" });
      expect(result.current.isFormValid).toBeTruthy();

      type(result, { confirmPassword: "Outra@123" });
      expect(result.current.isFormValid).toBeFalsy();
    });

    // Na tela sempre foi obrigatória (o `required` do campo). Sem a conferência
    // do navegador, quem cobra é o hook.
    it("descrição é obrigatória", () => {
      const { result } = renderHook(() => useRestaurantRegistration());

      type(result, { ...valid, description: "" });

      expect(result.current.isFormValid).toBeFalsy();
    });

    it("raio fora do limite avisa na hora; os outros, ao sair do campo", () => {
      const { result } = renderHook(() => useRestaurantRegistration());

      act(() => result.current.handleInputChange("actionRadius", "999"));
      expect(result.current.visibleErrors.actionRadius).toMatch(/1 a 50 km/);

      type(result, { tradeName: "Bar" });
      expect(result.current.visibleErrors.tradeName).toBeUndefined();
      act(() => result.current.handleFieldBlur("tradeName"));
      expect(result.current.visibleErrors.tradeName).toBe("Use pelo menos 5 letras.");

      type(result, { tradeName: "Bar do Zé" });
      expect(result.current.visibleErrors.tradeName).toBeUndefined();
    });

    it("campo vazio só acusa depois de tentar enviar, e o aviso some ao corrigir", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, legalName: "" });
      act(() => result.current.handleFieldBlur("legalName"));
      expect(result.current.visibleErrors).toEqual({});

      await submit(result);
      expect(result.current.visibleErrors).toEqual({ legalName: "Preencha a razão social." });
      expect(result.current.submitMessage?.text).toBe("Preencha a razão social.");

      type(result, { legalName: valid.legalName });
      expect(result.current.visibleErrors).toEqual({});
      expect(result.current.submitMessage).toBeNull();
    });

    it("não é válido sem data de nascimento (LDMF-422)", () => {
      const { result } = renderHook(() => useRestaurantRegistration());

      type(result, { ...valid, birthDate: "" });
      expect(result.current.isFormValid).toBeFalsy();

      type(result, { birthDate: "01/01/1990" });
      expect(result.current.isFormValid).toBeTruthy();
    });
  });

  describe("envio", () => {
    it("cria a conta sem role e depois a empresa, com CNPJ e telefone só com dígitos", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      const e = await submit(result);

      expect(e.preventDefault).toHaveBeenCalled();
      expect(api.register).toHaveBeenCalledWith({
        name: "Bear Burger",
        email: "loja@bear.com",
        phone: "41999990000",
        password: "Senha@123",
        birthDate: "01/01/1990",
      });
      expect(api.companies.create).toHaveBeenCalledWith({
        tradeName: "Bear Burger",
        legalName: "Bear Burger Ltda",
        description: "Hambúrguer artesanal",
        actionRadius: "10",
        cnpj: "12345678000195",
        email: "loja@bear.com",
        phone: "41999990000",
      });
      expect(api.register.mock.invocationCallOrder[0]).toBeLessThan(
        api.companies.create.mock.invocationCallOrder[0],
      );
    });

    it("nome, razão social e descrição vão sem espaço sobrando", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, tradeName: " Bear Burger ", legalName: "Bear Burger Ltda ", description: " Lanches " });

      await submit(result);

      expect(api.register.mock.calls[0][0].name).toBe("Bear Burger");
      expect(api.companies.create.mock.calls[0][0]).toMatchObject({
        tradeName: "Bear Burger",
        legalName: "Bear Burger Ltda",
        description: "Lanches",
      });
    });

    // Cada um destes criava a conta (ou batia no back) e só depois era
    // recusado. O primeiro é o caso achado no site: raio 999.
    it.each([
      ["raio acima de 50", { actionRadius: "999" }, /1 a 50 km/],
      ["raio 0", { actionRadius: "0" }, /1 a 50 km/],
      ["CNPJ com dígito errado", { cnpj: "12.345.678/0001-90" }, /CNPJ inválido/],
      ["CNPJ incompleto", { cnpj: "12.345.678" }, /14 números/],
      ["razão social curta", { legalName: "Bar" }, /pelo menos 5/],
      ["nome curto", { tradeName: "Bar" }, /pelo menos 5/],
      ["telefone fixo", { phone: "(27) 3333-4444" }, /celular com DDD/],
      ["e-mail sem .com", { email: "loja@bear" }, /E-mail inválido/],
      ["senha cujo símbolo o back não aceita", { password: "Senha1ç", confirmPassword: "Senha1ç" }, /requisitos de senha/],
    ])("%s não envia nada ao back", async (_caso, campos, aviso) => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, ...campos });

      await submit(result);

      expect(result.current.submitMessage?.type).toBe("error");
      expect(result.current.submitMessage?.text).toMatch(aviso);
      expect(api.register).not.toHaveBeenCalled();
      expect(api.companies.create).not.toHaveBeenCalled();
      expect(result.current.isLoading).toBe(false);
    });

    it("vários erros: a mensagem lista os campos na ordem da tela", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, phone: "123", actionRadius: "999", cnpj: "" } as never);

      await submit(result);

      expect(result.current.submitMessage?.text).toBe(
        "Confira estes campos antes de enviar: CNPJ, Raio de entrega, Telefone.",
      );
    });

    it("raio em branco continua indo como 10", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, actionRadius: "" } as never);

      await submit(result);

      expect(api.companies.create.mock.calls[0][0].actionRadius).toBe("10");
    });

    it("sucesso avisa e leva ao login depois de 2s", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage?.type).toBe("success");
      act(() => vi.advanceTimersByTime(1999));
      expect(router.push).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));
      expect(router.push).toHaveBeenCalledWith("/?openAuth=true");
      expect(result.current.isLoading).toBe(false);
    });

    // O cookie do /api/auth/register guarda um token de client, e o POST
    // /company não renova o token: sem sair, o próximo F5 entra como cliente
    // comum, mesmo com a conta já sendo owner no banco.
    it("sucesso sai da sessão de cliente criada no cadastro", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(api.logout).toHaveBeenCalledTimes(1);
    });

    it("senha fraca bloqueia sem chamar a API", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, password: "fraca", confirmPassword: "fraca" });

      await submit(result);

      expect(result.current.submitMessage).toEqual({
        type: "error",
        text: "Por favor, atenda todos os requisitos de senha.",
      });
      expect(api.register).not.toHaveBeenCalled();
    });

    it("confirmação diferente bloqueia sem chamar a API", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, confirmPassword: "Outra@123" });

      await submit(result);

      expect(result.current.submitMessage?.text).toBe("As senhas não coincidem.");
      expect(api.register).not.toHaveBeenCalled();
    });

    it("sem data de nascimento bloqueia sem chamar a API (LDMF-422)", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, birthDate: "" });

      await submit(result);

      expect(result.current.submitMessage?.type).toBe("error");
      expect(api.register).not.toHaveBeenCalled();
    });

    it("menor de 18 bloqueia sem chamar a API (LDMF-422)", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, birthDate: "01/01/2015" });

      await submit(result);

      expect(result.current.submitMessage?.type).toBe("error");
      expect(api.register).not.toHaveBeenCalled();
    });

    it("manda a data de nascimento do dono no cadastro (LDMF-422)", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(api.register.mock.calls[0][0]).toMatchObject({
        birthDate: "01/01/1990",
      });
    });

    it("conta recusada não tenta criar a empresa", async () => {
      api.register.mockResolvedValue({ success: false, message: "Senha muito curta" } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(api.companies.create).not.toHaveBeenCalled();
      expect(result.current.submitMessage).toEqual({ type: "error", text: "Senha muito curta" });
    });

    it.each([
      ["User already exists", "Este email, CNPJ ou telefone já está cadastrado no sistema."],
      ["duplicate key violates unique constraint", "Este email, CNPJ ou telefone já está cadastrado no sistema."],
      ["cnpj must be a valid CNPJ", /^CNPJ inválido\. Verifique o número digitado\.$/],
      // Erro que não é de CNPJ chega como o backend mandou.
      ["Invalid phone number", /^Invalid phone number$/],
      ["email is invalid", /^email is invalid$/],
    ])("traduz '%s'", async (message, text) => {
      api.register.mockResolvedValue({ success: false, message } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage?.text).toMatch(text);
    });

    it("lista de mensagens usa a primeira", async () => {
      api.register.mockResolvedValue({
        success: false,
        message: ["email must be an email", "phone should not be empty"],
      } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage?.text).toBe("email must be an email");
    });

    it("sem mensagem, usa o texto padrão", async () => {
      api.register.mockResolvedValue({ success: false } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage?.text).toBe("Erro ao cadastrar restaurante. Tente novamente.");
    });

    // O back recusa com esta frase quando o CNPJ ou o e-mail já é de outra
    // empresa. A frase termina em ponto, e o texto do front põe outro.
    it("empresa já cadastrada: diz que o CNPJ ou e-mail repetiu, sem ponto duplo (LDMF-601)", async () => {
      api.companies.create.mockResolvedValue({
        success: false,
        message: ["A empresa já possui cadastro no sistema."],
      } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage).toEqual({
        type: "error",
        text: "Conta criada, mas houve um erro ao cadastrar a empresa: Já existe um restaurante cadastrado com este CNPJ ou e-mail. Entre com sua conta e abra esta página de novo para cadastrar o restaurante.",
      });
    });

    it("mensagem do back terminada em ponto não vira ponto duplo (LDMF-601)", async () => {
      api.companies.create.mockResolvedValue({ success: false, message: "Número de telefone inválido." } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage?.text).toBe(
        "Conta criada, mas houve um erro ao cadastrar a empresa: Número de telefone inválido. Entre com sua conta e abra esta página de novo para cadastrar o restaurante.",
      );
    });

    // Recusa clara: nada foi gravado, então dá para corrigir sem sair da tela.
    it.each([400, 409, 422])("empresa recusada (%s) mantém a conta logada e os dados, e o novo envio cria só a empresa", async (status) => {
      api.companies.create.mockResolvedValueOnce({
        success: false,
        message: ["A empresa já possui cadastro no sistema."],
        status,
      } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage).toEqual({
        type: "error",
        text: 'Sua conta foi criada, mas o restaurante ainda não: Já existe um restaurante cadastrado com este CNPJ ou e-mail. Corrija e toque em "Cadastrar restaurante" de novo.',
      });
      expect(api.logout).not.toHaveBeenCalled();
      expect(result.current.canRegisterOnAccount).toBe(true);
      expect(result.current.registerData).toMatchObject({ tradeName: valid.tradeName, cnpj: valid.cnpj });

      type(result, { cnpj: "11.222.333/0001-81" });
      await submit(result);

      expect(api.register).toHaveBeenCalledTimes(1);
      expect(api.companies.create).toHaveBeenCalledTimes(2);
      expect(api.companies.create.mock.calls[1][0].cnpj).toBe("11222333000181");
      // Deu certo: sai, porque o token ainda é de cliente.
      expect(result.current.submitMessage?.type).toBe("success");
      expect(api.logout).toHaveBeenCalledTimes(1);
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });

    it("telefone de outra empresa diz que é o telefone", async () => {
      api.companies.create.mockResolvedValue({
        success: false,
        message: ["Tentativa de cadastro com número de telefone já existente."],
        status: 409,
      } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage?.text).toContain("Já existe um cadastro com este telefone. Corrija");
    });

    // Aqui a empresa pode ter sido gravada: continua saindo da conta.
    it.each([500, 504, 401, undefined])("falha %s da empresa sai da sessão, como antes", async (status) => {
      api.companies.create.mockResolvedValue({ success: false, message: "Falhou", status } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage?.text).toMatch(/^Conta criada, mas houve um erro/);
      expect(api.logout).toHaveBeenCalledTimes(1);
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });

    it("conta criada e empresa recusada avisa sem trocar de página (LDMF-570)", async () => {
      api.companies.create.mockResolvedValue({ success: false, message: "Razão social obrigatória" } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage).toEqual({
        type: "error",
        text: "Conta criada, mas houve um erro ao cadastrar a empresa: Razão social obrigatória. Entre com sua conta e abra esta página de novo para cadastrar o restaurante.",
      });
      // A mensagem pede login: sai do cookie de client criado no passo 1.
      expect(api.logout).toHaveBeenCalledTimes(1);
      // A página trocava em 3s e a mensagem sumia antes de ser lida.
      act(() => vi.advanceTimersByTime(10_000));
      expect(router.push).not.toHaveBeenCalled();
    });

    it("exceção de rede mostra a mensagem da exceção", async () => {
      api.register.mockRejectedValue(new Error("Failed to fetch"));
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(result.current.submitMessage).toEqual({ type: "error", text: "Failed to fetch" });
      expect(result.current.isLoading).toBe(false);
    });
  });

  // O back cria a conta `pending` e só deixa entrar depois do código do
  // e-mail. Sem sessão, o POST /company voltava "Token inválido ou ausente"
  // e a conta ficava de cliente, sem empresa.
  describe("conta pendente pede o código do e-mail (LDMF-570)", () => {
    beforeEach(() => {
      api.register.mockResolvedValue({
        success: true,
        data: { data: { user: { id: "u1" } }, sessionCreated: false },
      } as never);
    });

    async function submitCode(result: Hook, code = "123456") {
      act(() => result.current.handleVerificationCodeChange(code));
      const e = event();
      await act(async () => {
        await result.current.handleCodeSubmit(e);
      });
      return e;
    }

    it("sem sessão, pede o código e não tenta criar a empresa", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);

      await submit(result);

      expect(api.companies.create).not.toHaveBeenCalled();
      expect(api.logout).not.toHaveBeenCalled();
      expect(result.current.step).toBe("code");
      expect(result.current.submitMessage?.type).toBe("success");
      expect(result.current.submitMessage?.text).toMatch(/código de 6 dígitos/);
    });

    it("código certo confirma a conta, entra nela e cria a empresa", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);
      await submit(result);

      const e = await submitCode(result);

      expect(e.preventDefault).toHaveBeenCalled();
      expect(api.verifyOtp).toHaveBeenCalledWith({ email: "loja@bear.com", code: "123456" });
      expect(api.login).toHaveBeenCalledWith({ email: "loja@bear.com", password: "Senha@123" });
      expect(api.companies.create).toHaveBeenCalledWith(
        expect.objectContaining({ cnpj: "12345678000195", email: "loja@bear.com" }),
      );
      expect(api.verifyOtp.mock.invocationCallOrder[0]).toBeLessThan(api.login.mock.invocationCallOrder[0]);
      expect(api.login.mock.invocationCallOrder[0]).toBeLessThan(
        api.companies.create.mock.invocationCallOrder[0],
      );
      // O token do login é de client: sai e manda pro login, como no LDMF-543.
      expect(api.logout).toHaveBeenCalledTimes(1);
      expect(result.current.submitMessage?.type).toBe("success");
      act(() => vi.advanceTimersByTime(2000));
      expect(router.push).toHaveBeenCalledWith("/?openAuth=true");
      expect(result.current.isLoading).toBe(false);
    });

    it("código errado avisa, limpa o campo e não entra nem cria a empresa", async () => {
      api.verifyOtp.mockResolvedValue({ success: false, message: ["Código inválido ou expirado."] } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);
      await submit(result);

      await submitCode(result);

      expect(api.login).not.toHaveBeenCalled();
      expect(api.companies.create).not.toHaveBeenCalled();
      expect(result.current.step).toBe("code");
      expect(result.current.verificationCode).toBe("");
      expect(result.current.submitMessage).toEqual({ type: "error", text: "Código inválido ou expirado." });
    });

    it("login recusado depois do código não cria a empresa e explica o caminho", async () => {
      api.login.mockResolvedValue({ success: false, message: "Email e ou senha inválido(s)." } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);
      await submit(result);

      await submitCode(result);

      expect(api.companies.create).not.toHaveBeenCalled();
      expect(result.current.submitMessage?.type).toBe("error");
      expect(result.current.submitMessage?.text).toMatch(/abra esta página de novo/);
      act(() => vi.advanceTimersByTime(10_000));
      expect(router.push).not.toHaveBeenCalled();
    });

    it("empresa recusada depois do código volta ao formulário preenchido, sem pedir outro código", async () => {
      api.companies.create.mockResolvedValueOnce({ success: false, message: "CNPJ inválido.", status: 400 } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);
      await submit(result);

      await submitCode(result);

      expect(result.current.step).toBe("form");
      expect(result.current.isLoggedIn).toBe(true);
      expect(api.logout).not.toHaveBeenCalled();

      await submit(result);

      expect(api.register).toHaveBeenCalledTimes(1);
      expect(api.verifyOtp).toHaveBeenCalledTimes(1);
      expect(api.companies.create).toHaveBeenCalledTimes(2);
      expect(result.current.submitMessage?.type).toBe("success");
    });

    it("empresa recusada depois do código avisa e sai da sessão, sem trocar de página", async () => {
      api.companies.create.mockResolvedValue({ success: false, message: "Razão social obrigatória" } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);
      await submit(result);

      await submitCode(result);

      expect(result.current.submitMessage?.text).toBe(
        "Conta criada, mas houve um erro ao cadastrar a empresa: Razão social obrigatória. Entre com sua conta e abra esta página de novo para cadastrar o restaurante.",
      );
      expect(api.logout).toHaveBeenCalledTimes(1);
      act(() => vi.advanceTimersByTime(10_000));
      expect(router.push).not.toHaveBeenCalled();
    });

    it("campo do código guarda só 6 dígitos e não envia incompleto", async () => {
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, valid);
      await submit(result);

      act(() => result.current.handleVerificationCodeChange("12a-34 5678"));
      expect(result.current.verificationCode).toBe("123456");

      await submitCode(result, "12345");

      expect(api.verifyOtp).not.toHaveBeenCalled();
    });
  });

  describe("conta já logada (LDMF-295)", () => {
    const initialAuth = useAuthStore.getState();

    const loginAs = (role: string) =>
      act(() =>
        useAuthStore.setState({
          isAuthenticated: true,
          user: {
            id: "u1",
            name: "Kauan",
            email: "Kauan@Bear.com",
            phone: "27999990000",
            role,
          } as never,
        }),
      );

    afterEach(() => {
      useAuthStore.setState(initialAuth, true);
    });

    it("preenche e-mail e telefone com os da conta", () => {
      loginAs("client");
      const { result } = renderHook(() => useRestaurantRegistration());

      expect(result.current.isLoggedIn).toBe(true);
      expect(result.current.registerData.email).toBe("kauan@bear.com");
      expect(result.current.registerData.phone).toBe("27999990000");
    });

    it("válido sem senha", () => {
      loginAs("client");
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { tradeName: valid.tradeName, legalName: valid.legalName, cnpj: valid.cnpj, description: valid.description });

      expect(result.current.isFormValid).toBe(true);
    });

    it("dado errado não envia nada, sem cobrar senha nem nascimento", async () => {
      loginAs("client");
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { ...valid, password: "", confirmPassword: "", birthDate: "", actionRadius: "51" } as never);

      await submit(result);

      expect(Object.keys(result.current.visibleErrors)).toEqual(["actionRadius"]);
      expect(api.companies.create).not.toHaveBeenCalled();
    });

    it("cria só a empresa, sem criar outra conta, e pede login de novo", async () => {
      loginAs("client");
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { tradeName: valid.tradeName, legalName: valid.legalName, cnpj: valid.cnpj, description: valid.description });

      await submit(result);

      expect(api.register).not.toHaveBeenCalled();
      expect(api.companies.create).toHaveBeenCalledWith(
        expect.objectContaining({
          cnpj: "12345678000195",
          email: "kauan@bear.com",
          phone: "27999990000",
        }),
      );
      // Token não é renovado pelo POST /company: sai e manda pro login.
      expect(api.logout).toHaveBeenCalled();
      expect(useAuthStore.getState().isAuthenticated).toBe(false);

      act(() => vi.advanceTimersByTime(2000));
      expect(router.push).toHaveBeenCalledWith("/?openAuth=true");
    });

    it("logado, empresa já cadastrada diz que o CNPJ ou e-mail repetiu (LDMF-601)", async () => {
      loginAs("client");
      api.companies.create.mockResolvedValue({
        success: false,
        message: ["A empresa já possui cadastro no sistema."],
      } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { tradeName: valid.tradeName, legalName: valid.legalName, cnpj: valid.cnpj, description: valid.description });

      await submit(result);

      expect(result.current.submitMessage).toEqual({
        type: "error",
        text: "Já existe um restaurante cadastrado com este CNPJ ou e-mail.",
      });
    });

    it("empresa recusada mostra o erro e não sai da conta", async () => {
      loginAs("client");
      api.companies.create.mockResolvedValue({ success: false, message: "CNPJ inválido" } as never);
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { tradeName: valid.tradeName, legalName: valid.legalName, cnpj: valid.cnpj, description: valid.description });

      await submit(result);

      expect(result.current.submitMessage).toEqual({
        type: "error",
        text: "CNPJ inválido. Verifique o número digitado.",
      });
      expect(api.logout).not.toHaveBeenCalled();
      expect(useAuthStore.getState().isAuthenticated).toBe(true);
    });

    it("conta que já é staff ou dono não cadastra por aqui", async () => {
      loginAs("owner");
      const { result } = renderHook(() => useRestaurantRegistration());
      type(result, { tradeName: valid.tradeName, legalName: valid.legalName, cnpj: valid.cnpj, description: valid.description });

      expect(result.current.canRegisterOnAccount).toBe(false);
      expect(result.current.isFormValid).toBe(false);

      await submit(result);
      expect(api.companies.create).not.toHaveBeenCalled();
    });
  });
});
