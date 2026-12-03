import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { ONLINE_PAYMENT_OPTION } from "@/lib/online-payment";
import { PaymentMethod } from "./index";

// Intl usa espaço não separável depois de "R$"; normaliza para comparar.
const normalize = (value: string | null) => (value ?? "").replace(/ /g, " ");

// Estado de verdade, como o useCheckoutProcess guarda na página.
let latest: { paymentMethod: string; needsChange: boolean; changeAmount: string };

function Checkout({
  total = 35.9,
  initial = "cash",
  availableMethods,
}: {
  total?: number;
  initial?: string;
  availableMethods?: string[];
}) {
  const [paymentMethod, setPaymentMethod] = useState(initial);
  const [needsChange, setNeedsChange] = useState(false);
  const [changeAmount, setChangeAmount] = useState("");
  latest = { paymentMethod, needsChange, changeAmount };

  return (
    <PaymentMethod
      total={total}
      paymentMethod={paymentMethod}
      setPaymentMethod={setPaymentMethod}
      needsChange={needsChange}
      setNeedsChange={setNeedsChange}
      changeAmount={changeAmount}
      setChangeAmount={setChangeAmount}
      availableMethods={availableMethods}
    />
  );
}

async function askForChange(user: ReturnType<typeof userEvent.setup>, value: string) {
  await user.click(screen.getByRole("button", { name: "Sim" }));
  await user.type(screen.getByLabelText("Troco para quanto?"), value);
}

describe("PaymentMethod", () => {
  it("sem a lista da loja, oferece só pagamento na entrega", () => {
    render(<Checkout />);

    expect(screen.getByRole("button", { name: /Dinheiro/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Crédito/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Débito/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pix na entrega/ })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Dinheiro|Crédito|Débito|Pix/ })).toHaveLength(4);
    expect(screen.queryByRole("button", { name: /online/ })).not.toBeInTheDocument();
  });

  it("mostra o pagamento online quando a loja aceita (ML-01)", () => {
    render(<Checkout availableMethods={["cash", ONLINE_PAYMENT_OPTION]} />);

    expect(screen.getByRole("button", { name: "Pix ou cartão online" })).toBeInTheDocument();
  });

  it("o card online não leva o logo do Mercado Pago e explica antes do clique que não precisa de conta (LDMF-545)", () => {
    render(<Checkout availableMethods={["cash", ONLINE_PAYMENT_OPTION]} />);

    const online = screen.getByRole("button", { name: "Pix ou cartão online" });
    expect(online).toHaveAccessibleDescription(/sem precisar\s+de conta/);
    expect(screen.queryByAltText("Mercado Pago")).not.toBeInTheDocument();
  });

  it("no pagamento online, diz onde pagar depois sem falar em falha (ML-03; antes LDMF-545)", async () => {
    const user = userEvent.setup();
    render(<Checkout availableMethods={["cash", ONLINE_PAYMENT_OPTION]} />);

    expect(screen.queryByText(/paga depois em Meus pedidos/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pix ou cartão online" }));

    expect(screen.getByText(/paga depois em\s+Meus pedidos/)).toBeInTheDocument();
    expect(screen.queryByText(/falha/i)).not.toBeInTheDocument();
  });

  it("sem a opção online, não fala do Mercado Pago (LDMF-545)", () => {
    render(<Checkout availableMethods={["cash", "pix_on_delivery"]} />);

    expect(screen.queryByText(/Mercado Pago/)).not.toBeInTheDocument();
  });

  it("no pagamento online, explica o Mercado Pago e não fala de entregador nem troco (ML-01)", async () => {
    const user = userEvent.setup();
    render(<Checkout availableMethods={["cash", ONLINE_PAYMENT_OPTION]} />);
    await askForChange(user, "50");

    await user.click(screen.getByRole("button", { name: "Pix ou cartão online" }));

    expect(latest).toEqual({
      paymentMethod: ONLINE_PAYMENT_OPTION,
      needsChange: false,
      changeAmount: "",
    });
    expect(screen.getByText(/você vai para o Mercado Pago/)).toBeInTheDocument();
    expect(screen.getAllByText(/Mercado Pago/)).toHaveLength(1);
    expect(screen.queryByText("Pagamento no recebimento")).not.toBeInTheDocument();
    expect(screen.queryByText(/direto ao entregador/)).not.toBeInTheDocument();
    expect(screen.queryByText("Precisa de troco?")).not.toBeInTheDocument();
  });

  it("cartão na entrega tem nome curto, sem \"maquininha\" (LDMF-546)", () => {
    render(<Checkout />);

    expect(screen.getByRole("button", { name: "Crédito" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Débito" })).toBeInTheDocument();
    expect(screen.queryByText(/maquininha/i)).not.toBeInTheDocument();
  });

  it("mostra só as formas que o restaurante aceita (LDMF-251)", () => {
    render(
      <Checkout
        initial="pix_on_delivery"
        availableMethods={["debit_card_machine", "pix_on_delivery"]}
      />,
    );

    expect(screen.getByRole("button", { name: /^Débito/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pix na entrega/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Dinheiro/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Crédito/ })).not.toBeInTheDocument();
  });

  it("em dinheiro, pergunta do troco e só mostra o campo depois do 'Sim'", async () => {
    const user = userEvent.setup();
    render(<Checkout />);

    expect(screen.getByText("Precisa de troco?")).toBeInTheDocument();
    expect(screen.queryByLabelText("Troco para quanto?")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sim" }));

    expect(screen.getByLabelText("Troco para quanto?")).toBeInTheDocument();
    expect(latest.needsChange).toBe(true);
  });

  it("mostra quanto volta de troco, aceitando vírgula", async () => {
    const user = userEvent.setup();
    render(<Checkout total={35.9} />);

    await askForChange(user, "50,00");

    expect(latest.changeAmount).toBe("50,00");
    expect(normalize(screen.getByText(/Troco:/).textContent)).toBe("Troco: R$ 14,10");
  });

  it("valor exato do total é válido, com troco zero", async () => {
    const user = userEvent.setup();
    render(<Checkout total={35.9} />);

    await askForChange(user, "35,90");

    expect(normalize(screen.getByText(/Troco:/).textContent)).toBe("Troco: R$ 0,00");
    expect(screen.queryByText(/Valor menor que o total/)).not.toBeInTheDocument();
  });

  it("valor abaixo do total avisa com o total", async () => {
    const user = userEvent.setup();
    render(<Checkout total={35.9} />);

    await askForChange(user, "20");

    expect(normalize(screen.getByText(/Valor menor que o total/).textContent)).toBe(
      "Valor menor que o total (R$ 35,90).",
    );
    expect(screen.queryByText(/Troco:/)).not.toBeInTheDocument();
  });

  it("texto que não é número também avisa", async () => {
    const user = userEvent.setup();
    render(<Checkout total={35.9} />);

    await askForChange(user, "abc");

    expect(screen.getByText(/Valor menor que o total/)).toBeInTheDocument();
  });

  it("responder 'Não' esconde o campo e apaga o valor", async () => {
    const user = userEvent.setup();
    render(<Checkout />);
    await askForChange(user, "50");

    await user.click(screen.getByRole("button", { name: "Não" }));

    expect(latest).toMatchObject({ needsChange: false, changeAmount: "" });
    expect(screen.queryByLabelText("Troco para quanto?")).not.toBeInTheDocument();
  });

  it("trocar para cartão apaga o troco e explica o pagamento na entrega", async () => {
    const user = userEvent.setup();
    render(<Checkout />);
    await askForChange(user, "50");

    await user.click(screen.getByRole("button", { name: /^Débito/ }));

    expect(latest).toEqual({ paymentMethod: "debit_card_machine", needsChange: false, changeAmount: "" });
    expect(screen.queryByText("Precisa de troco?")).not.toBeInTheDocument();
    expect(screen.getByText("Pagamento no recebimento")).toBeInTheDocument();
  });

  it("voltar para dinheiro não traz de volta o troco antigo", async () => {
    const user = userEvent.setup();
    render(<Checkout />);
    await askForChange(user, "50");
    await user.click(screen.getByRole("button", { name: /Pix na entrega/ }));

    await user.click(screen.getByRole("button", { name: /Dinheiro/ }));

    expect(latest).toEqual({ paymentMethod: "cash", needsChange: false, changeAmount: "" });
  });
});
