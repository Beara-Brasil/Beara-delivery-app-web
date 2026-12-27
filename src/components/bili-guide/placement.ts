export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PointPose = "pointSide" | "pointUp" | "pointDown";

export interface Placement {
  /** Canto do Bili, ou `null` quando ele não cabe sem cobrir o item. */
  bili: { x: number; y: number } | null;
  block: { x: number; y: number };
  /** Bloco mais estreito, ao lado do Bili. Sem isto, usa a largura pedida. */
  blockWidth?: number;
  pose: PointPose | null;
  /** O desenho aponta para a direita; `true` espelha. */
  flip: boolean;
}

interface PlacementInput {
  /** Item na tela, já com a folga do contorno. `null`: tudo no meio. */
  target: Box | null;
  view: { width: number; height: number };
  block: { width: number; height: number };
  bili: { width: number; height: number };
  /** Só o bloco, sem o Bili. */
  blockOnly?: boolean;
}

/** Espaço entre o Bili, o bloco e o item. */
const GAP = 12;
/** Respiro até a beirada da tela. */
const EDGE = 8;
/** Espessura do contorno em volta do item. */
const RING = 6;
/** Distância do Bili ao item quando ele aponta de lado (o braço ocupa). */
const ARM = 36;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** De que lado do item o Bili cabe apontando. */
function sidesThatFit(target: Box, viewWidth: number, biliWidth: number) {
  const needed = biliWidth + ARM + 4;
  return {
    fitsRight: viewWidth - target.x - target.width - EDGE >= needed,
    fitsLeft: target.x - EDGE >= needed,
  };
}

/**
 * Quanto deixar entre o cabeçalho e o item ao rolar a página até ele. Com o
 * Bili ao lado, ele é mais alto que o item e subiria por cima do nome da tela:
 * o item para mais embaixo, se o bloco de texto ainda couber.
 */
export function gapBelowHeader({
  target,
  view,
  block,
  bili,
  header,
}: {
  target: Box;
  view: { width: number; height: number };
  block: { height: number };
  bili: { width: number; height: number };
  header: number;
}): number {
  const smallest = view.height < 420 ? 6 : 16;
  const { fitsRight, fitsLeft } = sidesThatFit(target, view.width, bili.width);
  if (!fitsRight && !fitsLeft) return smallest;
  const fits =
    header + EDGE + bili.height + GAP + block.height + EDGE <= view.height;
  return fits
    ? Math.max(smallest, EDGE + (bili.height - target.height) / 2)
    : smallest;
}

/**
 * Onde ficam o Bili e o bloco de texto sem cobrir o item explicado. Conta
 * pura, para poder testar: o jsdom não calcula layout.
 */
export function placeGuide({
  target,
  view,
  block,
  bili,
  blockOnly = false,
}: PlacementInput): Placement {
  const maxX = view.width - block.width - EDGE;

  if (!target) {
    const x = (view.width - block.width) / 2;
    const total = bili.height + GAP + block.height;
    const y = Math.max(EDGE, (view.height - total) / 2);
    return {
      bili: { x: (view.width - bili.width) / 2, y },
      block: {
        x,
        y: Math.max(
          EDGE,
          Math.min(y + bili.height + GAP, view.height - block.height - EDGE),
        ),
      },
      pose: null,
      flip: false,
    };
  }

  const right = target.x + target.width;
  const bottom = target.y + target.height;
  const centerX = target.x + target.width / 2;
  const centerY = target.y + target.height / 2;
  const roomBelow = view.height - bottom - EDGE - GAP - RING;
  const roomAbove = target.y - EDGE - GAP - RING;

  if (!blockOnly) {
    // 1) Item estreito: o Bili fica do lado e o bloco embaixo ou em cima.
    const { fitsRight, fitsLeft } = sidesThatFit(target, view.width, bili.width);
    if (fitsRight || fitsLeft) {
      const onLeft = fitsLeft && (!fitsRight || centerX > view.width / 2);
      const biliX = onLeft ? target.x - bili.width - ARM : right + ARM;
      const biliY = clamp(
        centerY - bili.height / 2,
        EDGE,
        view.height - bili.height - EDGE,
      );
      const x = clamp(
        (biliX + bili.width / 2 + centerX) / 2 - block.width / 2,
        EDGE,
        maxX,
      );
      const below = Math.max(bottom + RING, biliY + bili.height) + GAP;
      const above = Math.min(target.y - RING, biliY) - GAP - block.height;
      const y =
        below + block.height <= view.height - EDGE
          ? below
          : above >= EDGE
            ? above
            : null;
      if (y !== null) {
        return {
          bili: { x: biliX, y: biliY },
          block: { x, y },
          pose: "pointSide",
          flip: !onLeft,
        };
      }
    }

    // 2) Item largo: os dois lado a lado, embaixo ou em cima dele.
    const sideWidth = Math.min(
      block.width,
      view.width - 2 * EDGE - bili.width - GAP,
    );
    const pair = sideWidth + bili.width + GAP;
    const start = clamp(
      centerX - pair / 2,
      EDGE,
      Math.max(EDGE, view.width - pair - EDGE),
    );
    const biliFirst = centerX <= view.width / 2;
    const biliX = biliFirst ? start : start + sideWidth + GAP;
    const blockX = biliFirst ? start + bili.width + GAP : start;
    const tallest = Math.max(block.height, bili.height);
    if (roomBelow >= tallest) {
      const y = bottom + RING + GAP;
      return {
        bili: { x: biliX, y },
        block: { x: blockX, y },
        blockWidth: sideWidth,
        pose: "pointUp",
        flip: !biliFirst,
      };
    }
    if (roomAbove >= tallest) {
      const base = target.y - RING - GAP;
      return {
        bili: { x: biliX, y: base - bili.height },
        block: { x: blockX, y: base - block.height },
        blockWidth: sideWidth,
        pose: "pointDown",
        flip: !biliFirst,
      };
    }
  }

  // 3) Não cabem os dois: só o bloco. Em tela muito baixa (celular deitado)
  // ele fica no canto oposto ao nome do item, que é onde cobre menos.
  const alone = { bili: null, pose: null, flip: false };
  const x = clamp(centerX - block.width / 2, EDGE, Math.max(EDGE, maxX));
  if (roomBelow >= block.height) {
    return { ...alone, block: { x, y: bottom + RING + GAP } };
  }
  if (roomAbove >= block.height) {
    return { ...alone, block: { x, y: target.y - RING - GAP - block.height } };
  }
  return {
    ...alone,
    block: {
      x: centerX <= view.width / 2 ? Math.max(EDGE, maxX) : EDGE,
      y: Math.max(EDGE, view.height - block.height - EDGE),
    },
  };
}
