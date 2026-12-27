"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Bili } from "./bili";
import {
  createBiliMotion,
  prefersReducedMotion,
  type BiliMotion,
} from "./motion";
import { BILI_HEIGHT, BILI_WIDTH } from "./pieces";
import { gapBelowHeader, placeGuide, type Box } from "./placement";
import type { PageGuide, PageGuideItem } from "./types";

/** Folga entre o item e o contorno, em px. */
const TARGET_PADDING = 6;
const BLOCK_WIDTH = 340;
/** Abaixo desta largura os botões do bloco vão para duas linhas. */
const NARROW_BLOCK = 270;

const isVisible = (element: Element) => element.getClientRects().length > 0;

/**
 * O elemento do item. As telas têm versão de celular e de computador do mesmo
 * botão, e uma das duas está sempre escondida: vale a que aparece.
 */
function findTarget(name: string): HTMLElement | null {
  const matches = document.querySelectorAll<HTMLElement>(
    `[data-guide="${name}"]`,
  );
  return Array.from(matches).find(isVisible) ?? null;
}

/** Item em barra fixa (Entrada/Saída no celular) não anda com a rolagem. */
function isFixed(element: HTMLElement) {
  for (
    let node: HTMLElement | null = element;
    node && node !== document.body;
    node = node.parentElement
  ) {
    if (getComputedStyle(node).position === "fixed") return true;
  }
  return false;
}

/** A janela em que o item está, quando a ajuda abre de dentro de uma. */
const modalOf = (element: HTMLElement | null) =>
  element?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ??
  null;

/** A parte da janela que rola em volta do item, se houver. */
function scrollAreaIn(modal: HTMLElement, element: HTMLElement) {
  for (
    let node = element.parentElement;
    node && modal.contains(node);
    node = node.parentElement
  ) {
    const canScroll = /auto|scroll/.test(getComputedStyle(node).overflowY);
    if (canScroll && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

function boxAround(element: HTMLElement): Box {
  const rect = element.getBoundingClientRect();
  return {
    x: rect.left - TARGET_PADDING,
    y: rect.top - TARGET_PADDING,
    width: rect.width + TARGET_PADDING * 2,
    height: rect.height + TARGET_PADDING * 2,
  };
}

type View = "intro" | "list" | number;

export interface BiliGuideProps {
  guide: PageGuide;
  onClose: () => void;
  /**
   * Cabeçalho grudado no topo: o item precisa parar abaixo dele. Dentro de
   * uma janela não se aplica: lá quem rola é o conteúdo dela.
   */
  headerRef?: RefObject<HTMLElement | null>;
  /** Quem recebe o foco quando a ajuda fecha. */
  returnFocusRef: RefObject<HTMLElement | null>;
}

/**
 * Modo ajuda: o Bili anda até cada item da tela e explica o que é e por que
 * existe. Um só para todas as telas; o que muda é o `guide`. Usa o Dialog do
 * Radix por baixo, então foco preso, Esc e rolagem travada vêm dele.
 */
export function BiliGuide(props: BiliGuideProps) {
  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => !open && props.onClose()}
    >
      <DialogPrimitive.Portal>
        {/* A cena é um componente à parte porque o Portal só monta o conteúdo
            depois do primeiro render: medir o bloco aqui fora não acharia
            nada. */}
        <div>
          <GuideScene {...props} />
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function GuideScene({
  guide,
  onClose,
  headerRef,
  returnFocusRef,
}: BiliGuideProps) {
  // Só entra o que está na tela agora: caixa fechado, dado que não carregou
  // ou perfil que não vê o item encurtam a ajuda sozinhos.
  const [items] = useState<PageGuideItem[]>(() =>
    guide.items.filter((item) => findTarget(item.target)),
  );
  const [view, setView] = useState<View>("intro");
  const textId = useId();

  const blockRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const biliRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef<BiliMotion | null>(null);
  const placedRef = useRef("");

  const item = typeof view === "number" ? items[view] : null;
  const isLast = typeof view === "number" && view === items.length - 1;

  const place = useCallback(
    (instant: boolean) => {
      const block = blockRef.current;
      const ring = ringRef.current;
      const walker = walkerRef.current;
      const bili = biliRef.current;
      if (!block || !ring || !walker || !bili) return;
      motionRef.current ??= createBiliMotion(walker, bili);

      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const biliHeight = Math.round(
        Math.max(112, Math.min(width < 700 ? 180 : 220, height * 0.25)),
      );
      const unit = biliHeight / BILI_HEIGHT;
      const biliSize = {
        width: Math.round(BILI_WIDTH * unit),
        height: biliHeight,
      };
      bili.style.setProperty("--u", `${unit}px`);
      block.style.setProperty(
        "--list-height",
        `${Math.max(96, height - biliHeight - 150)}px`,
      );

      const measure = (blockWidth: number) => {
        block.style.width = `${blockWidth}px`;
        block.dataset.narrow = String(blockWidth < NARROW_BLOCK);
        return { width: blockWidth, height: block.offsetHeight };
      };
      const fullWidth = Math.min(BLOCK_WIDTH, width - 16);

      const element = item ? findTarget(item.target) : null;
      const modal = modalOf(element);
      if (element && modal && !instant) {
        // Item de dentro de uma janela: a página fica parada e quem rola é o
        // conteúdo da janela. O que está fora dele (abas, rodapé) não anda.
        const area = scrollAreaIn(modal, element);
        if (area) {
          const top = area.getBoundingClientRect().top;
          const box = boxAround(element);
          const gap = gapBelowHeader({
            target: box,
            view: { width, height },
            block: measure(fullWidth),
            bili: biliSize,
            header: top,
          });
          const room = Math.max(0, area.clientHeight - box.height);
          area.scrollTop += box.y - top - Math.min(gap, room);
        }
      } else if (element && !instant && !isFixed(element)) {
        // Primeiro as listas que rolam por dentro (Categorias) e as tabelas
        // mais largas que a tela; depois a página, com a conta do cabeçalho.
        element.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        const header = headerRef?.current?.offsetHeight ?? 0;
        const box = boxAround(element);
        const gap = gapBelowHeader({
          target: box,
          view: { width, height },
          block: measure(fullWidth),
          bili: biliSize,
          header,
        });
        window.scrollTo(0, Math.max(0, box.y + window.scrollY - header - gap));
      }
      const target = element ? boxAround(element) : null;

      // O tamanho da tela muda por qualquer motivo (dado que chegou, teclado):
      // só refaz se o item saiu do lugar, para não cortar a caminhada.
      const key = JSON.stringify([
        width,
        height,
        target && [target.x, target.y, target.width, target.height].map(Math.round),
      ]);
      if (instant && key === placedRef.current) return;
      placedRef.current = key;

      const base = { target, view: { width, height }, bili: biliSize };

      let placement = placeGuide({ ...base, block: measure(fullWidth) });
      if (placement.blockWidth) {
        // Ao lado do Bili o bloco é mais estreito, logo mais alto: confere se
        // ainda cabe.
        const narrow = measure(placement.blockWidth);
        placement = placeGuide({ ...base, block: narrow });
        if (placement.blockWidth) measure(placement.blockWidth);
        else {
          placement = placeGuide({
            ...base,
            block: measure(fullWidth),
            blockOnly: true,
          });
        }
      }

      block.style.transform = `translate(${Math.round(placement.block.x)}px, ${Math.round(placement.block.y)}px)`;
      const spot = target ?? { x: width / 2, y: -40, width: 0, height: 0 };
      ring.style.width = `${spot.width}px`;
      ring.style.height = `${spot.height}px`;
      ring.style.transform = `translate(${spot.x}px, ${spot.y}px)`;

      const wave = view === "intro" && !instant && !prefersReducedMotion();
      motionRef.current.move({
        to: placement.bili,
        pose: placement.pose ?? (wave ? "wave" : "idle"),
        flip: placement.flip,
        unit,
        viewWidth: width,
        letters: item
          ? [item.what, item.why, item.warning].join("").length
          : view === "intro"
            ? guide.intro.what.length
            : 0,
        instant,
      });
    },
    [guide, headerRef, item, view],
  );

  useLayoutEffect(() => {
    place(false);
    titleRef.current?.focus({ preventScroll: true });
  }, [place]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => place(true), 120);
    };
    window.addEventListener("resize", refresh);
    const observer = new ResizeObserver(refresh);
    observer.observe(document.body);
    // Dentro de uma janela: o teclado do celular fecha quando a ajuda abre, e
    // a janela muda de altura e de lugar, com uma transição. O `resize` da
    // página não avisa disso.
    const modal = items[0] ? modalOf(findTarget(items[0].target)) : null;
    if (modal) {
      observer.observe(modal);
      modal.addEventListener("transitionend", refresh);
      window.visualViewport?.addEventListener("resize", refresh);
    }
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", refresh);
      modal?.removeEventListener("transitionend", refresh);
      window.visualViewport?.removeEventListener("resize", refresh);
      observer.disconnect();
    };
  }, [items, place]);

  useEffect(() => () => motionRef.current?.stop(), []);

  const title =
    view === "intro"
      ? guide.intro.title
      : view === "list"
        ? "O que você quer entender?"
        : (item?.title ?? "");

  const next = () => {
    if (items.length === 0 || isLast) onClose();
    else setView(typeof view === "number" ? view + 1 : 0);
  };
  const nextLabel =
    items.length === 0
      ? "Entendi"
      : view === "intro"
        ? "Começar"
        : view === "list"
          ? "Ver tudo em ordem"
          : isLast
            ? "Concluir"
            : "Próximo";

  return (
    <>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[60] overflow-hidden print:hidden">
        <div
          ref={ringRef}
          data-testid="guide-ring"
          className="absolute top-0 left-0 rounded-xl shadow-[0_0_0_3px_#fff,0_0_0_6px_var(--color-brand-500),0_0_0_200vmax_rgba(24,14,6,0.62)] transition-[transform,width,height] duration-300 motion-reduce:transition-none"
        />
        <div
          ref={walkerRef}
          className="pointer-events-none absolute top-0 left-0 will-change-transform"
        >
          <Bili ref={biliRef} />
        </div>
      </DialogPrimitive.Overlay>
      <DialogPrimitive.Content
        ref={blockRef}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          titleRef.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusRef.current?.focus({ preventScroll: true });
        }}
        // Tocar fora não fecha: seria fácil perder a ajuda sem querer.
        onInteractOutside={(event) => event.preventDefault()}
        className="group fixed top-0 left-0 z-[61] max-h-[calc(100dvh-16px)] overflow-auto rounded-2xl bg-card px-3.5 py-3 text-foreground shadow-2xl outline-none print:hidden"
      >
        {/* A chave recomeça o surgimento do texto a cada passo. */}
        <div
          key={String(view)}
          className="animate-in fade-in-0 duration-200 motion-reduce:animate-none"
        >
          <DialogPrimitive.Title
            ref={titleRef}
            tabIndex={-1}
            // O foco vem para o título a cada passo; assim o leitor de tela
            // lê o texto junto.
            aria-describedby={view === "list" ? undefined : textId}
            className="pr-10 text-base leading-tight font-extrabold outline-none"
          >
            {title}
          </DialogPrimitive.Title>

          {view === "list" ? (
            <>
              <DialogPrimitive.Description className="sr-only">
                Escolha um item para ver a explicação.
              </DialogPrimitive.Description>
              <ul className="my-2 max-h-(--list-height) divide-y divide-border overflow-auto overscroll-contain border-y border-border">
                {items.map((entry, index) => (
                  <li key={entry.title}>
                    <button
                      type="button"
                      onClick={() => setView(index)}
                      className="min-h-11 w-full cursor-pointer px-1 py-1.5 text-left text-[15px] font-semibold hover:bg-muted"
                    >
                      {entry.title}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <DialogPrimitive.Description asChild>
              <div>
                <div
                  id={textId}
                  className="mt-1 mb-2.5 space-y-2 text-[15px] leading-snug"
                >
                  <p>{item ? item.what : guide.intro.what}</p>
                  {item?.why && (
                    <p>
                      <strong>Por quê:</strong> {item.why}
                    </p>
                  )}
                  {item?.warning && (
                    <p>
                      <strong>Cuidado:</strong> {item.warning}
                    </p>
                  )}
                </div>
              </div>
            </DialogPrimitive.Description>
          )}
        </div>

        <div
          className={cn(
            "flex flex-wrap items-center gap-2",
            item && "group-data-[narrow=true]:grid group-data-[narrow=true]:grid-cols-2",
          )}
        >
          {typeof view === "number" && (
            <span className="mr-auto text-[13px] whitespace-nowrap text-muted-foreground">
              {view + 1} de {items.length}
            </span>
          )}
          {view !== "list" && items.length > 0 && (
            <Button
              variant="link"
              className="h-11 px-1.5 font-bold underline"
              onClick={() => setView("list")}
            >
              Ver lista
            </Button>
          )}
          {typeof view === "number" && (
            <Button
              variant="outline"
              className="h-11 px-3 font-bold"
              onClick={() => setView(view === 0 ? "intro" : view - 1)}
            >
              Voltar
            </Button>
          )}
          <Button className="h-11 px-3 font-bold" onClick={next}>
            {nextLabel}
          </Button>
        </div>

        <DialogPrimitive.Close
          aria-label="Fechar a ajuda"
          className="absolute top-1 right-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </>
  );
}
