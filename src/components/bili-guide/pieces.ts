import type { StaticImageData } from "next/image";

import apron from "./pieces/apron.webp";
import armLeft from "./pieces/arm-left.webp";
import armRaised from "./pieces/arm-raised.webp";
import armRight from "./pieces/arm-right.webp";
import brows from "./pieces/brows.webp";
import eyesClosed from "./pieces/eyes-closed.webp";
import eyesHappy from "./pieces/eyes-happy.webp";
import eyesOpen from "./pieces/eyes-open.webp";
import head from "./pieces/head.webp";
import legFar from "./pieces/leg-far.webp";
import legLeft from "./pieces/leg-left.webp";
import legNear from "./pieces/leg-near.webp";
import legRight from "./pieces/leg-right.webp";
import mouthClosed from "./pieces/mouth-closed.webp";
import mouthHalf from "./pieces/mouth-half.webp";
import mouthOpen from "./pieces/mouth-open.webp";
import torso from "./pieces/torso.webp";

/**
 * O desenho do Bili, em peças recortadas que só giram (bili.module.css).
 *
 * TROCAR UMA IMAGEM: ponha o arquivo novo em `pieces/` com o mesmo nome. Se o
 * recorte for o mesmo, acabou. Se mudou de tamanho ou de margem, ajuste aqui
 * `x`, `y`, `width`, `height` e `pivot` (o ponto em que a peça gira, a partir
 * do canto dela).
 *
 * Medidas em "unidades do desenho": o Bili inteiro cabe em BILI_WIDTH por
 * BILI_HEIGHT, e a tela decide quantos px vale cada unidade (`--u`).
 *
 * Origem: o Bili inteiro da arte de 27/12/2026, recortado para girar, com o que
 * ficava escondido (ombro, quadril, meia boca) completado. `armRaised` é o
 * braço da arte em que ele acena: entra no lugar de `armRight` no meio da
 * subida, porque o braço de baixo não tem a palma da mão.
 */
export const BILI_WIDTH = 640;
export const BILI_HEIGHT = 1050;
/** Quanto ele avança a cada ciclo de passos sem o pé escorregar. */
export const BILI_STRIDE = 385;

export interface BiliPiece {
  image: StaticImageData;
  x: number;
  y: number;
  width: number;
  height: number;
  pivot: [number, number];
}

export const BILI_PIECES = {
  legFar: { image: legFar, x: 253.6, y: 726.2, width: 206.2, height: 299.2, pivot: [103.5, 85.5] },
  legNear: { image: legNear, x: 226.6, y: 733.8, width: 206.2, height: 299.2, pivot: [103.5, 85.5] },
  armRight: { image: armRight, x: 435.1, y: 467.5, width: 185.2, height: 378.8, pivot: [64.5, 81] },
  armRaised: { image: armRaised, x: 402.1, y: 202, width: 309.8, height: 398.2, pivot: [91.8, 320.4] },
  torso: { image: torso, x: 114.1, y: 442.8, width: 395.2, height: 483.8, pivot: [225.8, 424.5] },
  legRight: { image: legRight, x: 337.6, y: 730.8, width: 214.5, height: 299.2, pivot: [103.5, 136.5] },
  legLeft: { image: legLeft, x: 102.9, y: 845.5, width: 217.5, height: 197.2, pivot: [113.2, 21.8] },
  apron: { image: apron, x: 159.9, y: 445, width: 394.5, height: 492, pivot: [180, 422.2] },
  armLeft: { image: armLeft, x: 18.9, y: 464.5, width: 213, height: 405.8, pivot: [141, 99] },
  head: { image: head, x: 51.1, y: 16, width: 499.5, height: 491.2, pivot: [288.8, 491.2] },
  mouthClosed: { image: mouthClosed, x: 297.9, y: 354.2, width: 162.8, height: 36.8, pivot: [81.4, 18.4] },
  mouthHalf: { image: mouthHalf, x: 297.9, y: 354.2, width: 158.2, height: 71.2, pivot: [79.1, 35.6] },
  mouthOpen: { image: mouthOpen, x: 297.9, y: 354.2, width: 161.2, height: 108.8, pivot: [80.6, 54.4] },
  eyesOpen: { image: eyesOpen, x: 260.4, y: 243.2, width: 190.5, height: 86.2, pivot: [95.2, 43.1] },
  eyesClosed: { image: eyesClosed, x: 243.9, y: 256.8, width: 213.8, height: 74.2, pivot: [106.9, 37.1] },
  eyesHappy: { image: eyesHappy, x: 243.9, y: 243.2, width: 207, height: 87.8, pivot: [103.5, 43.9] },
  brows: { image: brows, x: 245.4, y: 201.2, width: 206.2, height: 75, pivot: [103.1, 37.5] },
} satisfies Record<string, BiliPiece>;

export type BiliPieceName = keyof typeof BILI_PIECES;

/** Grupos que giram juntos, com o ponto de giro no desenho inteiro. */
export const BILI_GROUPS = {
  body: [339.9, 1038.2],
  bust: [339.9, 867.2],
  breath: [339.9, 867.2],
  headPose: [339.9, 507.2],
  headIdle: [339.9, 507.2],
  eyes: [339.9, 507.2],
} satisfies Record<string, [number, number]>;

export type BiliGroupName = keyof typeof BILI_GROUPS;
