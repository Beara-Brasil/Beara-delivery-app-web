import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TermsPage from "../terms/page";
import RestaurantRegisterPage, { metadata } from "./page";

vi.mock("@/components/beara-delivery/fonts", () => ({
  displayFont: { variable: "font-display-var" },
  sansFont: { variable: "font-sans-var" },
  monoFont: { variable: "font-mono-var" },
}));

// Referências estáveis: mock com identidade nova a cada render causa laço.
const handleInputChange = vi.fn();
const handleSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
const registerData = {
  tradeName: "",
  legalName: "",
  cnpj: "",
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
  description: "",
  actionRadius: "10",
  birthDate: "",
};
const noErrors: string[] = [];
const handleVerificationCodeChange = vi.fn();
const handleCodeSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());

let hookState = {
  isLoggedIn: false,
  canRegisterOnAccount: false,
  accountLabel: "",
  registerData,
  handleInputChange,
  passwordErrors: noErrors,
  passwordMatch: true,
  isFormValid: true,
  isLoading: false,
  submitMessage: null as null | { type: "success" | "error"; text: string },
  handleSubmit,
  step: "form" as "form" | "code",
  verificationCode: "",
  handleVerificationCodeChange,
  handleCodeSubmit,
};

vi.mock("@/hooks/use-restaurant-registration", () => ({
  useRestaurantRegistration: () => hookState,
}));

describe("RestaurantRegisterPage", () => {
  beforeEach(() => {
    handleInputChange.mockClear();
    handleSubmit.mockClear();
    handleVerificationCodeChange.mockClear();
    handleCodeSubmit.mockClear();
    hookState = {
      ...hookState,
      isLoggedIn: false,
      canRegisterOnAccount: false,
      isFormValid: true,
      step: "form",
      verificationCode: "",
      submitMessage: null,
    };
  });

  // A conta nova nasce pendente no back: a tela pede o código do e-mail
  // antes de criar a empresa (LDMF-570).
  describe("etapa do código", () => {
    const codeState = (verificationCode: string) => {
      hookState = {
        ...hookState,
        step: "code",
        verificationCode,
        registerData: { ...registerData, email: "loja@bear.com" },
      };
    };

    it("troca o formulário pelo campo do código e mostra o e-mail", () => {
      codeState("");
      render(<RestaurantRegisterPage />);

      expect(document.getElementById("verificationCode")).not.toBeNull();
      expect(document.getElementById("tradeName")).toBeNull();
      expect(screen.getByText("loja@bear.com")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Confirmar e cadastrar restaurante" })).toHaveProperty("disabled", true);
    });

    it("manda o que foi digitado ao hook", () => {
      codeState("");
      render(<RestaurantRegisterPage />);

      fireEvent.change(document.getElementById("verificationCode")!, { target: { value: "123456" } });

      expect(handleVerificationCodeChange).toHaveBeenCalledWith("123456");
    });

    it("com 6 dígitos, envia o código", () => {
      codeState("123456");
      render(<RestaurantRegisterPage />);

      const button = screen.getByRole("button", { name: "Confirmar e cadastrar restaurante" });
      expect(button).toHaveProperty("disabled", false);
      fireEvent.click(button);

      expect(handleCodeSubmit).toHaveBeenCalledTimes(1);
      expect(handleSubmit).not.toHaveBeenCalled();
    });

    it("mostra a mensagem do hook", () => {
      codeState("");
      hookState = { ...hookState, submitMessage: { type: "error", text: "Código inválido ou expirado." } };
      render(<RestaurantRegisterPage />);

      expect(screen.getByRole("alert").textContent).toBe("Código inválido ou expirado.");
    });
  });

  it("mantém os campos com os mesmos ids (usados pelo e2e) e manda o que foi digitado ao hook", () => {
    render(<RestaurantRegisterPage />);

    for (const id of ["tradeName", "legalName", "cnpj", "description", "actionRadius", "email", "phone", "password", "confirmPassword", "birthDate", "acceptTerms"]) {
      expect(document.getElementById(id), id).not.toBeNull();
    }

    fireEvent.change(document.getElementById("tradeName")!, { target: { value: "Pizzaria do João" } });
    expect(handleInputChange).toHaveBeenCalledWith("tradeName", "Pizzaria do João");
  });

  it("só libera o envio depois de aceitar os termos", () => {
    render(<RestaurantRegisterPage />);

    const enviar = screen.getByRole("button", { name: "Cadastrar restaurante" });
    expect(enviar).toBeDisabled();
    fireEvent.submit(enviar.closest("form")!);
    expect(handleSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("checkbox"));
    expect(enviar).toBeEnabled();

    // submit direto: o jsdom barraria o clique pelos campos required vazios
    fireEvent.submit(enviar.closest("form")!);
    expect(handleSubmit).toHaveBeenCalledTimes(1);
  });

  it("logado como cliente, esconde os campos de acesso e mostra a conta", () => {
    hookState = { ...hookState, isLoggedIn: true, canRegisterOnAccount: true, accountLabel: "dono@teste.com" };
    render(<RestaurantRegisterPage />);

    expect(document.getElementById("password")).toBeNull();
    expect(document.getElementById("birthDate")).toBeNull();
    expect(screen.getByText("dono@teste.com")).toBeInTheDocument();
  });

  it("volta para a landing e não promete análise da equipe", () => {
    const { container } = render(<RestaurantRegisterPage />);

    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/restaurant-landing-page");
    expect(container.textContent).not.toMatch(/equipe revisa/i);
  });

  it("mostra a comissão com a mesma regra dos Termos, na tela e na prévia do link", () => {
    const semQuebras = (texto: string | null) => (texto ?? "").replace(/\s+/g, " ");
    const cadastro = semQuebras(render(<RestaurantRegisterPage />).container.textContent);
    const termos = semQuebras(render(<TermsPage />).container.textContent);

    // Se a comissão mudar nos Termos, este teste lembra de mudar o cadastro.
    const regra = "5% sobre o valor total de cada pedido, incluindo a taxa de entrega";
    expect(termos).toContain(regra);
    expect(cadastro).toContain(`${regra}, sem mensalidade nem taxa de adesão`);
    expect(cadastro).toContain("a taxa do Mercado Pago é à parte");
    expect(metadata.description).toContain("5% por pedido, sem mensalidade nem taxa de adesão");
    expect(metadata.description).toContain("Taxa do Mercado Pago à parte");
  });

  it("Fazer login abre o modal de login da home (openAuth=true)", () => {
    render(<RestaurantRegisterPage />);

    // A home só abre o modal com ?openAuth=true; ?auth=required não abria nada.
    expect(screen.getByRole("link", { name: "Fazer login" })).toHaveAttribute("href", "/?openAuth=true");
  });
});
