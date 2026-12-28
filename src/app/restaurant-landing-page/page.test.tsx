import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import TermsPage from "../terms/page";
import RestaurantLandingPage, { metadata } from "./page";

// next/font só funciona no build do Next; no teste basta a classe da variável.
vi.mock("@/components/beara-delivery/fonts", () => ({
  displayFont: { variable: "font-display-var" },
  sansFont: { variable: "font-sans-var" },
  monoFont: { variable: "font-mono-var" },
}));

describe("RestaurantLandingPage", () => {
  it("leva todos os botões de cadastro para /restaurant-register", () => {
    render(<RestaurantLandingPage />);

    const ctas = [
      ...screen.getAllByRole("link", { name: "Cadastrar" }),
      ...screen.getAllByRole("link", { name: "Cadastrar meu restaurante" }),
    ];
    expect(ctas.length).toBeGreaterThanOrEqual(3);
    ctas.forEach((cta) => expect(cta).toHaveAttribute("href", "/restaurant-register"));
  });

  it("liga o rodapé aos termos e à privacidade (no mock eram textos soltos)", () => {
    render(<RestaurantLandingPage />);

    const rodape = within(screen.getByRole("navigation", { name: "Rodapé" }));
    expect(rodape.getByRole("link", { name: "Termos" })).toHaveAttribute("href", "/terms");
    expect(rodape.getByRole("link", { name: "Privacidade" })).toHaveAttribute("href", "/privacy");
    expect(rodape.getByRole("link", { name: "Pedir no app" })).toHaveAttribute("href", "/");
  });

  // Sem a barra de baixo do celular (bottom-bar-routes), o logo é o caminho
  // para o início.
  it("leva ao início pelo logo do topo e do rodapé", () => {
    render(<RestaurantLandingPage />);

    const logos = screen.getAllByRole("link", { name: "Beara Delivery: início" });
    expect(logos).toHaveLength(2);
    logos.forEach((logo) => expect(logo).toHaveAttribute("href", "/"));
  });

  it("não promete o que o app não faz: estatística inventada, tempo de entrega, promoção ou análise", () => {
    const { container } = render(<RestaurantLandingPage />);
    const texto = container.textContent ?? "";

    expect(texto).not.toMatch(/500\+|50k|4\.8/);
    expect(texto).not.toMatch(/tempo de entrega/i);
    expect(texto).not.toMatch(/promo|desconto|frete grátis/i);
    expect(texto).not.toMatch(/equipe revisa/i);
    // Afirmação de público sem fonte, e o frete só tem valor ao finalizar o pedido.
    expect(texto).not.toMatch(/a cidade já usa/i);
    expect(texto).not.toMatch(/vê o frete antes/i);
    // A lista do app não mostra toda loja recém-cadastrada.
    expect(texto).not.toMatch(/aparece para (os )?clientes|mostra sua loja/i);
  });

  it("mostra a comissão com a mesma regra dos Termos", () => {
    const texto = (pagina: ReactElement) =>
      (render(pagina).container.textContent ?? "").replace(/\s+/g, " ");
    const landing = texto(<RestaurantLandingPage />);
    const termos = texto(<TermsPage />);

    // Se a comissão mudar nos Termos, este teste lembra de mudar a landing.
    const regra = "5% sobre o valor total de cada pedido, incluindo a taxa de entrega";
    expect(termos).toContain(regra);
    expect(landing).toContain(regra);
    expect(landing).toContain("5% por pedido, sem mensalidade");
    expect(landing).toMatch(/Não tem mensalidade nem taxa de adesão/);
    expect(landing).toMatch(/Mercado Pago cobra a própria taxa, separada dos 5%/);
  });

  it("não anuncia o Beara Entregas, que ainda não existe no app", () => {
    const { container } = render(<RestaurantLandingPage />);

    expect(container.textContent).not.toMatch(/Beara Entregas/i);
  });

  // Sai no dia da abertura, junto com as frases marcadas em content.ts
  // (as trocas estão em docs/decisoes.md).
  it("texto da inauguração: não pede o horário antes da abertura", () => {
    const { container } = render(<RestaurantLandingPage />);
    const texto = container.textContent ?? "";

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/em inauguração/);
    expect(texto).toMatch(/cadastro é aberto para todo o Brasil/);
    // Loja com horário salvo já aceita pedidos: o texto não pode mandar preencher.
    expect(texto).toMatch(/O horário de funcionamento fica por último/);
    expect(texto).toMatch(/Até a abertura, deixe o horário em branco/);
    expect(texto).not.toMatch(/Defina também o horário|Comece a vender/);
  });

  it("não promete o que falta: entrega pela Beara, frete sem dúvida do cliente nem pedidos na prévia do link", () => {
    const { container } = render(<RestaurantLandingPage />);

    expect(container.textContent).not.toMatch(/responder um a um|Tudo o que o restaurante precisa|Mais pedidos/i);
    // Os pedidos do topo são fictícios: o painel diz que é exemplo.
    expect(screen.getByText("Painel de pedidos").parentElement).toHaveTextContent("Painel de pedidos(exemplo)");
    expect(metadata.description).not.toMatch(/receba pedidos/i);
  });

  it("abre e fecha as perguntas frequentes com aria-expanded", () => {
    render(<RestaurantLandingPage />);

    const pergunta = screen.getByRole("button", { name: /Como abro e fecho a loja/ });
    expect(pergunta).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(pergunta);

    expect(pergunta).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/abre e fecha sozinha/)).toBeVisible();
  });

  it("avança o pedido no painel de demonstração com os nomes da cozinha", () => {
    render(<RestaurantLandingPage />);

    const novos = within(screen.getByRole("region", { name: "Novos" }));
    const preparo = within(screen.getByRole("region", { name: "Em preparo" }));
    expect(preparo.getAllByRole("article")).toHaveLength(1);

    fireEvent.click(novos.getByRole("button", { name: "Iniciar preparo" }));

    expect(preparo.getAllByRole("article")).toHaveLength(2);
    expect(novos.getByText("Nenhum pedido novo")).toBeInTheDocument();
    expect(screen.getByText(/saindo do forno/)).toBeInTheDocument();
  });

  it("abre o menu do celular e fecha com Esc", () => {
    render(<RestaurantLandingPage />);

    const botao = screen.getByRole("button", { name: "Abrir menu" });
    fireEvent.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Já tenho conta" })).toHaveAttribute("href", "/?openAuth=true");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Abrir menu" })).toHaveAttribute("aria-expanded", "false");
  });
});
