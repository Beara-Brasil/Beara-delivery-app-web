import type { Metadata } from "next";
import Link from "next/link";

import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_RESPONSIBLES,
  LegalList,
  LegalPage,
  LegalSection,
  TERMS_UPDATED_AT,
} from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Termos de uso",
  description:
    "Regras de uso do Beara Delivery para clientes e restaurantes.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Termos de uso" updatedAt={TERMS_UPDATED_AT}>
      <p>
        Estes termos são as regras para usar o Beara Delivery. Ao criar uma
        conta, você declara que leu e concorda com eles e com a nossa{" "}
        <Link
          href="/privacy"
          className="font-semibold text-brand-600 underline dark:text-brand-400"
        >
          Política de privacidade
        </Link>
        .
      </p>

      <LegalSection title="1. Quem somos">
        <p>
          O Beara Delivery é uma plataforma que conecta clientes e
          restaurantes. Ainda não temos empresa constituída: a plataforma é
          mantida por <strong>{LEGAL_RESPONSIBLES}</strong>. Contato:{" "}
          <a
            href={`mailto:${LEGAL_CONTACT_EMAIL}`}
            className="font-semibold text-brand-600 underline dark:text-brand-400"
          >
            {LEGAL_CONTACT_EMAIL}
          </a>
          .
        </p>
        <p>
          Quando a empresa responsável pela Beara for constituída, ela assume
          a plataforma, estes termos e os contratos com restaurantes, nas
          mesmas condições. Avisaremos pelo site e por e-mail, informando o
          CNPJ.
        </p>
        <p>
          O Beara Delivery não prepara nem entrega os pedidos. Cada restaurante
          é responsável pelos produtos que vende, pelos preços, pela qualidade,
          pelas informações do seu cardápio e pela entrega, feita por ele mesmo
          ou por quem ele contratar.
        </p>
      </LegalSection>

      <LegalSection title="2. Conta">
        <LegalList>
          <li>
            O Beara Delivery não aceita menores de 18 anos. Para criar uma
            conta, você precisa ter 18 anos ou mais, e contas de menores de
            idade são excluídas.
          </li>
          <li>
            Os dados do cadastro precisam ser verdadeiros e estar atualizados.
          </li>
          <li>
            Sua senha é pessoal. Você é responsável pelo que for feito na sua
            conta.
          </li>
          <li>
            Podemos suspender ou excluir contas com dados falsos, uso indevido
            ou que descumpram estes termos.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="3. Pedidos e pagamento (cliente)">
        <LegalList>
          <li>
            Antes de confirmar, confira os itens, o endereço e o valor total.
          </li>
          <li>
            <strong>Formas de pagamento.</strong> Conforme o restaurante
            aceitar, você pode pagar pelo app, com Pix ou cartão, processado
            pelo Mercado Pago (o Beara Delivery não recebe nem guarda os dados
            do seu cartão), ou na entrega ou na retirada, em dinheiro,
            maquininha ou Pix direto ao restaurante. Se precisar de troco,
            informe o valor ao fazer o pedido.
          </li>
          <li>
            <strong>Cancelamento e estorno.</strong> Você pode cancelar o
            pedido pelo app enquanto ele não entrou em preparo. Se pagou pelo
            app, o valor é estornado pelo Mercado Pago no mesmo meio de
            pagamento.
          </li>
          <li>
            <strong>Bebidas alcoólicas.</strong> A venda de bebida alcoólica é
            proibida para menores de 18 anos. Se o seu pedido tiver bebida
            alcoólica, é responsabilidade sua mostrar um documento com foto ao
            restaurante ou ao entregador, na entrega ou na retirada, para
            provar que você é maior de idade.
          </li>
          <li>
            O tempo de entrega é uma estimativa e pode variar com o movimento
            do restaurante, o trânsito e o clima.
          </li>
          <li>
            Problemas com o pedido (item faltando, errado ou com defeito) devem
            ser tratados com o restaurante. Se não resolver, fale com a gente
            pelo e-mail acima.
          </li>
          <li>
            Seus direitos como consumidor, previstos no Código de Defesa do
            Consumidor, continuam valendo.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="4. Restaurantes">
        <LegalList>
          <li>
            O restaurante é responsável pelo cardápio, preços, disponibilidade,
            preparo, embalagem e por cumprir as normas sanitárias e fiscais.
          </li>
          <li>
            O restaurante faz a entrega dos seus pedidos, com entregador
            próprio ou contratado por ele, e responde por ela.
          </li>
          <li>
            Os dados de clientes recebidos pelo app só podem ser usados para
            preparar e entregar o pedido. O restaurante só pode passar ao
            entregador o necessário para aquela entrega e é responsável pelo
            uso que ele fizer desses dados.
          </li>
          <li>
            <strong>Bebidas alcoólicas.</strong> É responsabilidade do
            restaurante conferir a identidade de quem comprou bebida alcoólica,
            na entrega ou na retirada, e não entregar bebida alcoólica a
            menores de 18 anos.
          </li>
          <li>
            <strong>Comissão.</strong> Pelo uso da plataforma, o restaurante
            paga à Beara 5% sobre o valor total de cada pedido, incluindo a
            taxa de entrega. Não há mensalidade nem taxa de adesão.
          </li>
          <li>
            <strong>Taxa do Mercado Pago.</strong> Nos pedidos pagos pelo app,
            o Mercado Pago cobra a sua própria taxa, separada dos 5% da Beara.
            Ela varia conforme o meio de pagamento e o prazo de recebimento e é
            descontada do restaurante pelo próprio Mercado Pago.
          </li>
          <li>
            <strong>Como a comissão é cobrada.</strong> Nos pedidos pagos pelo
            app, a comissão é retida automaticamente no pagamento.{" "}
            {/* A DEFINIR (LDMF-598): regra da comissão nos pedidos pagos na
                entrega ou na retirada. Não publicar com este marcador. */}
            [Pedidos pagos na entrega ou na retirada: A DEFINIR.]
          </li>
          <li>
            <strong>Contrato.</strong> As condições comerciais completas estão
            no contrato assinado entre a Beara e cada restaurante. Se houver
            conflito, vale o contrato.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="5. O que não é permitido">
        <LegalList>
          <li>usar o app para fraude ou qualquer atividade ilegal;</li>
          <li>criar contas falsas ou se passar por outra pessoa;</li>
          <li>tentar acessar dados ou contas de outras pessoas;</li>
          <li>prejudicar o funcionamento da plataforma.</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="6. Disponibilidade e responsabilidade">
        <p>
          Trabalhamos para manter o app funcionando, mas ele pode ficar fora
          do ar por manutenção ou falhas técnicas. O Beara Delivery não se
          responsabiliza por produtos vendidos pelos restaurantes, pela
          entrega feita por eles nem por problemas causados por informações
          erradas no cadastro.
        </p>
        <p>
          O Beara Delivery não confere a idade de quem compra e não se
          responsabiliza pela venda de bebida alcoólica a menores: conferir a
          identidade é dever do restaurante, e provar a maioridade é dever do
          cliente.
        </p>
      </LegalSection>

      <LegalSection title="7. Mudanças nestes termos">
        <p>
          Podemos atualizar estes termos. Quando a mudança for importante,
          avisaremos no app. A data da última atualização fica sempre no topo
          desta página.
        </p>
        <p>
          Mudanças na comissão ou nas condições para restaurantes são avisadas
          por e-mail ou WhatsApp com pelo menos 30 dias de antecedência. O
          restaurante que não concordar pode encerrar o uso antes da mudança
          valer, sem multa.
        </p>
      </LegalSection>

      <LegalSection title="8. Lei e foro">
        <p>
          Estes termos seguem as leis do Brasil. Fica eleito o foro da comarca
          de Castelo/ES, sem prejuízo do direito do consumidor de entrar com
          ação no foro do seu domicílio.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
