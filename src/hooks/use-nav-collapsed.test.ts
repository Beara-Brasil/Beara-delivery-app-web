import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { NAV_COLLAPSE_SCRIPT } from "@/lib/nav-collapse";

import { useNavCollapsed } from "./use-nav-collapsed";

afterEach(() => {
  document.documentElement.removeAttribute("data-nav-collapsed");
  localStorage.clear();
});

describe("useNavCollapsed", () => {
  it("recolhe e abre, guardando a escolha e o atributo do <html>", () => {
    const { result } = renderHook(() => useNavCollapsed());
    expect(result.current.collapsed).toBe(false);

    act(() => result.current.toggle());
    expect(result.current.collapsed).toBe(true);
    expect(document.documentElement.hasAttribute("data-nav-collapsed")).toBe(true);
    expect(localStorage.getItem("beara:nav-collapsed")).toBe("1");

    act(() => result.current.toggle());
    expect(result.current.collapsed).toBe(false);
    expect(document.documentElement.hasAttribute("data-nav-collapsed")).toBe(false);
    expect(localStorage.getItem("beara:nav-collapsed")).toBeNull();
  });

  it("o script do <head> aplica a escolha salva antes de o React montar", () => {
    localStorage.setItem("beara:nav-collapsed", "1");
    new Function(NAV_COLLAPSE_SCRIPT)();
    expect(document.documentElement.hasAttribute("data-nav-collapsed")).toBe(true);

    const { result } = renderHook(() => useNavCollapsed());
    expect(result.current.collapsed).toBe(true);
  });
});
