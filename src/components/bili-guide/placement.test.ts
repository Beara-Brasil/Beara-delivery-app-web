import { describe, expect, it } from "vitest";

import { gapBelowHeader, placeGuide, type Box } from "./placement";

const VIEWS = [
  { width: 320, height: 568 },
  { width: 360, height: 673 },
  { width: 412, height: 850 },
  { width: 768, height: 1024 },
  { width: 1280, height: 720 },
];

/** Alturas parecidas com as do bloco real: mais estreito, mais alto. */
const blockHeight = (width: number) => (width < 270 ? 270 : 190);

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

function layout(target: Box, view: { width: number; height: number }) {
  const biliHeight = Math.min(180, Math.round(view.height * 0.25));
  const bili = {
    width: Math.round((biliHeight * 720) / 1050),
    height: biliHeight,
  };
  const full = Math.min(340, view.width - 16);
  let block = { width: full, height: blockHeight(full) };
  let placement = placeGuide({ target, view, block, bili });
  // Mesmo passo a mais do componente: bloco estreito é medido de novo.
  if (placement.blockWidth) {
    const width = placement.blockWidth;
    block = { width, height: blockHeight(width) };
    placement = placeGuide({ target, view, block, bili });
    if (!placement.blockWidth) {
      block = { width: full, height: blockHeight(full) };
      placement = placeGuide({ target, view, block, bili, blockOnly: true });
    }
  }
  return {
    placement,
    blockBox: { ...placement.block, ...block },
    biliBox: placement.bili && { ...placement.bili, ...bili },
  };
}

describe("placeGuide", () => {
  it.each(VIEWS)(
    "em $width x $height, nada cobre o item nem sai da tela",
    (view) => {
      const targets: Record<string, Box> = {
        // Botão da barra fixa do celular (Entrada e Saída).
        entrada: {
          x: 10,
          y: view.height - 126,
          width: view.width / 2 - 14,
          height: 60,
        },
        saida: {
          x: view.width / 2 + 4,
          y: view.height - 126,
          width: view.width / 2 - 14,
          height: 60,
        },
        // Cartão que ocupa a largura toda, logo abaixo do cabeçalho.
        cartao: { x: 10, y: 80, width: view.width - 20, height: 60 },
        pequeno: { x: 24, y: 120, width: 150, height: 32 },
      };
      for (const [name, target] of Object.entries(targets)) {
        const { blockBox, biliBox } = layout(target, view);
        const boxes = biliBox ? [blockBox, biliBox] : [blockBox];
        for (const box of boxes) {
          expect(overlaps(box, target), `${name}: cobre o item`).toBe(false);
          expect(box.x, name).toBeGreaterThanOrEqual(0);
          expect(box.y, name).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, name).toBeLessThanOrEqual(view.width);
          expect(box.y + box.height, name).toBeLessThanOrEqual(view.height);
        }
        if (biliBox) {
          expect(overlaps(biliBox, blockBox), `${name}: Bili no bloco`).toBe(
            false,
          );
        }
      }
    },
  );

  it("fica do lado que tem espaço e aponta para o item", () => {
    const view = { width: 360, height: 673 };
    const esquerda = layout({ x: 10, y: 547, width: 166, height: 60 }, view);
    const direita = layout({ x: 184, y: 547, width: 166, height: 60 }, view);

    expect(esquerda.placement).toMatchObject({ pose: "pointSide", flip: true });
    expect(direita.placement).toMatchObject({ pose: "pointSide", flip: false });
    expect(esquerda.placement.bili!.x).toBeGreaterThan(176);
    expect(direita.placement.bili!.x).toBeLessThan(184);
  });

  it("celular deitado: sai o Bili e o bloco não cobre o nome do item", () => {
    const view = { width: 740, height: 340 };
    const target = { x: 10, y: 70, width: 720, height: 130 };
    const { placement, blockBox } = layout(target, view);

    expect(placement.bili).toBeNull();
    expect(overlaps(blockBox, { x: 10, y: 70, width: 360, height: 46 })).toBe(
      false,
    );
  });

  it("sem item, Bili e bloco ficam no meio", () => {
    const { bili, block, pose } = placeGuide({
      target: null,
      view: { width: 360, height: 673 },
      block: { width: 340, height: 160 },
      bili: { width: 116, height: 168 },
    });

    expect(pose).toBeNull();
    expect(bili).toEqual({ x: 122, y: 166.5 });
    expect(block).toEqual({ x: 10, y: 346.5 });
  });
});

describe("gapBelowHeader", () => {
  const view = { width: 360, height: 673 };
  const bili = { width: 123, height: 180 };
  const block = { width: 340, height: 210 };
  const header = 60;
  // Botão Duplicar do Cardápio, na metade direita da tela.
  const duplicar = { x: 171, y: 400, width: 185, height: 52 };

  it("com o Bili ao lado, ele não cobre o cabeçalho", () => {
    const gap = gapBelowHeader({ target: duplicar, view, block, bili, header });
    const target = { ...duplicar, y: header + gap };
    const placement = placeGuide({ target, view, block, bili });

    expect(placement.pose).toBe("pointSide");
    expect(placement.bili!.y).toBeGreaterThanOrEqual(header);
    expect(placement.block.y + block.height).toBeLessThanOrEqual(view.height);
  });

  it("item largo, ou tela sem altura, continua logo abaixo do cabeçalho", () => {
    const largo = { ...duplicar, x: 10, width: 340 };
    expect(
      gapBelowHeader({ target: largo, view, block, bili, header }),
    ).toBe(16);
    expect(
      gapBelowHeader({
        target: duplicar,
        view: { width: 360, height: 450 },
        block,
        bili,
        header,
      }),
    ).toBe(16);
  });
});
