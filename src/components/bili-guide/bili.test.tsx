import { readFileSync } from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Bili } from "./bili";
import { BILI_GROUPS, BILI_PIECES } from "./pieces";

const css = readFileSync(path.join(__dirname, "bili.module.css"), "utf8");
const partsInCss = new Set(
  Array.from(css.matchAll(/\[data-part="(\w+)"\]/g), (match) => match[1]),
);

describe("Bili", () => {
  it("monta todas as peças e grupos de pieces.ts", () => {
    const { container } = render(<Bili />);
    const parts = new Set(
      Array.from(container.querySelectorAll<HTMLElement>("[data-part]")).map(
        (part) => part.dataset.part,
      ),
    );
    expect([...parts].sort()).toEqual(
      [...Object.keys(BILI_PIECES), ...Object.keys(BILI_GROUPS)].sort(),
    );
  });

  it("todo movimento do CSS mexe numa parte que existe", () => {
    const known = [...Object.keys(BILI_PIECES), ...Object.keys(BILI_GROUPS)];
    expect(partsInCss.size).toBeGreaterThan(0);
    for (const part of partsInCss) expect(known).toContain(part);
  });

  it("o braço levantado entra no mesmo instante em que o de baixo sai", () => {
    const swap = (name: string) =>
      css.match(new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`))?.[1];
    const mirror = (frames = "") =>
      frames.replace(/hidden|visible/g, (value) =>
        value === "hidden" ? "visible" : "hidden",
      );
    for (const pose of ["point-side", "point-up", "wave"]) {
      const raised = swap(`${pose}-arm-raised-swap`);
      expect(raised).toContain("visible");
      expect(swap(`${pose}-arm-right-swap`)).toBe(mirror(raised));
    }
  });

  it("é enfeite para o leitor de tela", () => {
    const { container, queryByRole } = render(<Bili />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(queryByRole("img")).not.toBeInTheDocument();
  });

  it("nenhuma animação é infinita (docs/regras-de-codigo.md)", () => {
    // O comentário do topo cita a palavra; aqui só interessam as regras.
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toContain("infinite");
  });
});
