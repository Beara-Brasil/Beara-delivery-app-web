import Image from "next/image";
import { forwardRef, type CSSProperties, type ReactNode } from "react";

import styles from "./bili.module.css";
import {
  BILI_GROUPS,
  BILI_HEIGHT,
  BILI_PIECES,
  BILI_WIDTH,
  type BiliGroupName,
  type BiliPieceName,
} from "./pieces";

const units = (value: number) => `calc(var(--u) * ${value})`;

/** Partes que a pose move: motion.ts emenda uma pose na outra por elas. */
const POSED = new Set<string>([
  "body",
  "bust",
  "headPose",
  "eyes",
  "armLeft",
  "armRight",
  "armRaised",
]);

function Piece({ name }: { name: BiliPieceName }) {
  const { image, x, y, width, height, pivot } = BILI_PIECES[name];
  return (
    <Image
      src={image}
      alt=""
      // Já vem no tamanho de uso; o otimizador só acrescentaria uma ida ao
      // servidor por peça.
      unoptimized
      loading="eager"
      draggable={false}
      width={Math.round(width)}
      height={Math.round(height)}
      data-piece=""
      data-part={name}
      data-posed={POSED.has(name) ? "" : undefined}
      style={{
        left: units(x),
        top: units(y),
        width: units(width),
        height: units(height),
        transformOrigin: `${units(pivot[0])} ${units(pivot[1])}`,
      }}
    />
  );
}

function Group({
  name,
  children,
}: {
  name: BiliGroupName;
  children: ReactNode;
}) {
  const [x, y] = BILI_GROUPS[name];
  return (
    <div
      data-group=""
      data-part={name}
      data-posed={POSED.has(name) ? "" : undefined}
      style={{ transformOrigin: `${units(x)} ${units(y)}` }}
    >
      {children}
    </div>
  );
}

/**
 * O Bili montado. A ordem das peças é a ordem em que uma cobre a outra. É só
 * enfeite: quem usa leitor de tela recebe o texto do bloco.
 */
export const Bili = forwardRef<HTMLDivElement>(function Bili(_props, ref) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-testid="bili"
      className={styles.bili}
      style={
        { width: units(BILI_WIDTH), height: units(BILI_HEIGHT) } as CSSProperties
      }
    >
      <Group name="body">
        <Piece name="legFar" />
        <Piece name="legNear" />
        <Group name="bust">
          <Group name="breath">
            <Piece name="armRight" />
            <Piece name="armRaised" />
            <Piece name="torso" />
          </Group>
        </Group>
        {/* As pernas ficam na frente do quadril e atrás do avental. */}
        <Piece name="legRight" />
        <Piece name="legLeft" />
        <Group name="bust">
          <Group name="breath">
            <Piece name="apron" />
            <Piece name="armLeft" />
            <Group name="headPose">
              <Group name="headIdle">
                <Piece name="head" />
                <Piece name="mouthClosed" />
                <Piece name="mouthHalf" />
                <Piece name="mouthOpen" />
                <Group name="eyes">
                  <Piece name="eyesOpen" />
                  <Piece name="eyesClosed" />
                </Group>
                <Piece name="eyesHappy" />
                <Piece name="brows" />
              </Group>
            </Group>
          </Group>
        </Group>
      </Group>
    </div>
  );
});
