"use client";

import { useCallback, useSyncExternalStore } from "react";

import {
  NAV_COLLAPSE_ATTRIBUTE as ATTRIBUTE,
  NAV_COLLAPSE_STORAGE_KEY as STORAGE_KEY,
} from "@/lib/nav-collapse";

/**
 * Menu lateral recolhido no PC (só ícones), lembrado entre visitas.
 *
 * Quem desenha o estado é o CSS: o atributo `data-nav-collapsed` no <html>
 * troca a largura (`--nav-rail`, em globals.css) e a variante
 * `nav-collapsed:` esconde os rótulos. O NAV_COLLAPSE_SCRIPT
 * (lib/nav-collapse.ts), no <head> do layout raiz, põe o atributo antes da
 * primeira pintura; assim o menu não abre largo e depois encolhe. Este hook
 * só lê e troca o atributo, para o botão saber o que mostrar.
 */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return document.documentElement.hasAttribute(ATTRIBUTE);
}

function getServerSnapshot() {
  return false;
}

export function setNavCollapsed(collapsed: boolean) {
  document.documentElement.toggleAttribute(ATTRIBUTE, collapsed);
  try {
    if (collapsed) localStorage.setItem(STORAGE_KEY, "1");
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Navegação privada sem storage: vale só até recarregar.
  }
  listeners.forEach((listener) => listener());
}

export function useNavCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toggle = useCallback(() => setNavCollapsed(!getSnapshot()), []);
  return { collapsed, toggle };
}
