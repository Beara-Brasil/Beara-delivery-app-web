import { BILI_STRIDE, BILI_WIDTH } from "./pieces";

export type BiliPose =
  | "idle"
  | "walk"
  | "wave"
  | "pointSide"
  | "pointUp"
  | "pointDown";

/** Tempo para sair da pose anterior e chegar no começo da nova, em ms. */
const LINK_MS = 140;
/** O aceno dura 2,6 s no CSS; depois disso ele volta a parado. */
const WAVE_MS = 2700;
/** Acima disto (px) ele não anda na diagonal: entra pela beirada. */
const SAME_LINE = 24;
const MAX_CYCLES = 5;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

interface MoveOptions {
  to: { x: number; y: number } | null;
  pose: BiliPose;
  flip: boolean;
  /** px por unidade do desenho. */
  unit: number;
  viewWidth: number;
  /** Letras do texto do passo: decide por quanto tempo ele mexe a boca. */
  letters: number;
  /** Vai direto para o lugar, sem andar nem falar (girou o celular etc.). */
  instant?: boolean;
}

/**
 * Move o Bili na tela. Mexe direto no DOM, fora do React: a posição depende
 * de medir o bloco e muda a cada passo, e o desenho não pode renderizar de
 * novo no meio da caminhada.
 */
export function createBiliMotion(walker: HTMLElement, bili: HTMLElement) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let current: { x: number; y: number } | null = null;

  const posed = () =>
    Array.from(bili.querySelectorAll<HTMLElement>("[data-posed]"));

  function talk(letters: number) {
    delete bili.dataset.talking;
    if (!letters || prefersReducedMotion()) return;
    void bili.offsetWidth;
    const syllables = Math.max(2, Math.min(6, Math.round(letters / 30)));
    bili.style.setProperty("--syllables", String(syllables));
    bili.dataset.talking = "true";
  }

  function setPose(pose: BiliPose, flip: boolean) {
    const parts = posed();
    const link =
      !!bili.dataset.pose &&
      !prefersReducedMotion() &&
      typeof parts[0]?.animate === "function";
    const from = link
      ? parts.map((part) => getComputedStyle(part).transform)
      : [];

    bili.dataset.flip = String(flip);
    // Mesma pose de novo (ex.: Suprimento depois de Venda): recomeça.
    if (bili.dataset.pose === pose) {
      bili.dataset.pose = "";
      void bili.offsetWidth;
    }
    bili.style.setProperty("--link", link ? `${LINK_MS}ms` : "0s");
    bili.dataset.pose = pose;

    if (!link) return;
    parts.forEach((part, index) => {
      const to = getComputedStyle(part).transform;
      if (to === from[index]) return;
      part.animate([{ transform: from[index] }, { transform: to }], {
        duration: LINK_MS,
        easing: "ease-out",
      });
    });
  }

  function arrive({ pose, flip, letters, instant }: MoveOptions) {
    setPose(pose, flip);
    const said = instant ? 0 : letters;
    if (pose === "wave") {
      delete bili.dataset.talking;
      timer = setTimeout(() => {
        setPose("idle", flip);
        talk(said);
      }, WAVE_MS);
      return;
    }
    talk(said);
  }

  function move(options: MoveOptions) {
    clearTimeout(timer);
    const { to, flip, unit, viewWidth, instant } = options;
    if (!to) {
      walker.style.visibility = "hidden";
      current = null;
      return;
    }
    walker.style.visibility = "";

    const stride = BILI_STRIDE * unit;
    const width = BILI_WIDTH * unit;
    let from = current;
    if (from) {
      const rect = walker.getBoundingClientRect();
      from = { x: rect.left, y: rect.top };
    }
    if (!from || Math.abs(from.y - to.y) > SAME_LINE) {
      from = {
        x: flip
          ? Math.min(viewWidth + 8, to.x + MAX_CYCLES * stride)
          : Math.max(-width - 8, to.x - MAX_CYCLES * stride),
        y: to.y,
      };
    } else if (Math.abs(to.x - from.x) > (MAX_CYCLES + 1) * stride) {
      // Tela larga: não atravessa tudo.
      const side = Math.sign(from.x - to.x);
      from = { x: to.x + side * MAX_CYCLES * stride, y: to.y };
    }
    current = to;

    const distance = to.x - from.x;
    const end = `translate(${to.x}px, ${to.y}px)`;
    walker.style.transition = "none";
    if (instant || prefersReducedMotion() || Math.abs(distance) < 14) {
      walker.style.transform = end;
      arrive(options);
      return;
    }

    walker.style.transform = `translate(${from.x}px, ${from.y}px)`;
    void walker.offsetWidth;
    // Ciclos inteiros: o pé não escorrega e ele para com as pernas juntas.
    const cycles = Math.max(1, Math.round(Math.abs(distance) / stride));
    const cycle = Math.max(0.36, Math.min(0.5, 1.8 / cycles));
    const duration = cycles * cycle * 1000;
    delete bili.dataset.talking;
    bili.style.setProperty("--cycle", `${cycle}s`);
    bili.style.setProperty("--steps", String(cycles));
    setPose("walk", distance < 0);
    walker.style.transition = `transform ${duration}ms linear ${LINK_MS}ms`;
    walker.style.transform = end;
    timer = setTimeout(() => arrive(options), duration + LINK_MS);
  }

  return { move, stop: () => clearTimeout(timer) };
}

export type BiliMotion = ReturnType<typeof createBiliMotion>;
