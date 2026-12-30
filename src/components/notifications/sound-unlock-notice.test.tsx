import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Aviso de som bloqueado (LDMF-458): aparece enquanto o navegador segura o
 * áudio e o som não foi desligado; tocar nele destrava.
 */

const state = { blocked: true, muted: false };
const unlock = vi.fn();
let pathname = "/kitchen";

vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

vi.mock("@/lib/sound", () => ({
  soundManager: {
    subscribe: () => () => {},
    isAudioBlocked: () => state.blocked,
    isMuted: () => state.muted,
    watchAudioState: vi.fn(),
    installUnlockHandlers: vi.fn(),
    unlock: () => unlock(),
  },
}));

const { SoundUnlockNotice } = await import("./sound-unlock-notice");

const aviso = () => screen.queryByRole("button", { name: /ativar o som dos pedidos/ });

describe("SoundUnlockNotice (LDMF-458)", () => {
  beforeEach(() => {
    unlock.mockClear();
    state.blocked = true;
    state.muted = false;
    pathname = "/kitchen";
  });

  it("na página dos pedidos salvos (servidor fora), não tampa a lista", () => {
    pathname = "/saved-orders";
    render(<SoundUnlockNotice />);

    expect(aviso()).not.toBeInTheDocument();
  });

  it("com o áudio bloqueado, pede um toque pra ativar o som", () => {
    render(<SoundUnlockNotice />);

    fireEvent.click(aviso()!);

    expect(unlock).toHaveBeenCalled();
  });

  it("com o áudio liberado, não aparece", () => {
    state.blocked = false;
    render(<SoundUnlockNotice />);

    expect(aviso()).not.toBeInTheDocument();
  });

  it("com o som desligado de propósito, não incomoda", () => {
    state.muted = true;
    render(<SoundUnlockNotice />);

    expect(aviso()).not.toBeInTheDocument();
  });

  it("não propaga pointerdown/touchstart até o document e só destrava no click (LDMF-606)", () => {
    const { container } = render(<SoundUnlockNotice />);
    const globalUnlock = vi.fn();

    document.addEventListener("pointerdown", globalUnlock);
    document.addEventListener("touchstart", globalUnlock);
    // No Next.js App Router, o React delega eventos no próprio `document`;
    // registrar na raiz do render replica esse listener irmão no mesmo alvo.
    container.addEventListener("pointerdown", globalUnlock);
    container.addEventListener("touchstart", globalUnlock);

    try {
      const button = aviso()!;
      fireEvent.pointerDown(button);
      fireEvent.touchStart(button);

      expect(globalUnlock).not.toHaveBeenCalled();
      expect(unlock).not.toHaveBeenCalled();

      fireEvent.click(button);

      expect(unlock).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener("pointerdown", globalUnlock);
      document.removeEventListener("touchstart", globalUnlock);
      container.removeEventListener("pointerdown", globalUnlock);
      container.removeEventListener("touchstart", globalUnlock);
    }
  });
});
