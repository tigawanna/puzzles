"use client";

import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/strands/motion";
import type { ThemeWord } from "@/lib/strands/types";

const POP_MS = 120;
const DROP_MS = 280;
const STAGGER_MS = 80;

type HintFlightProps = {
  word: ThemeWord | null;
  generation: number;
  onLift: (count: number) => void;
  onLand: (count: number) => void;
  onDone: () => void;
};

export function HintFlight({ word, generation, onLift, onLand, onDone }: HintFlightProps) {
  const liftRef = useRef(onLift);
  const landRef = useRef(onLand);
  const doneRef = useRef(onDone);

  useLayoutEffect(() => {
    if (!word || generation === 0) return;

    if (prefersReducedMotion()) {
      doneRef.current();
      return;
    }

    const board = document.querySelector("[data-board]");
    const line = document.querySelector("[data-played-word]");
    if (!board || !line) {
      doneRef.current();
      return;
    }

    const clones: HTMLSpanElement[] = [];
    const timers: number[] = [];
    let cancelled = false;
    let finished = false;

    const cleanup = () => {
      for (const timer of timers) window.clearTimeout(timer);
      for (const clone of clones) clone.remove();
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      cleanup();
      doneRef.current();
    };

    const letters = word.path.map((index, order) => {
      const cell = board.querySelector(`[data-cell="${index}"]`);
      const slot = line.querySelector(`[data-slot="${order}"]`);
      if (!(cell instanceof HTMLElement) || !(slot instanceof HTMLElement)) return null;
      return { cell, slot, letter: word.word[order] ?? cell.textContent ?? "" };
    });

    if (letters.some((letter) => letter == null)) {
      finish();
      return;
    }

    letters.forEach((entry, order) => {
      if (!entry) return;
      const from = entry.cell.getBoundingClientRect();
      const to = entry.slot.getBoundingClientRect();
      const style = getComputedStyle(entry.cell);
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);

      const clone = document.createElement("span");
      clone.textContent = entry.letter;
      clone.setAttribute("aria-hidden", "true");
      clone.style.position = "fixed";
      clone.style.left = `${from.left}px`;
      clone.style.top = `${from.top}px`;
      clone.style.width = `${from.width}px`;
      clone.style.height = `${from.height}px`;
      clone.style.display = "flex";
      clone.style.alignItems = "center";
      clone.style.justifyContent = "center";
      clone.style.margin = "0";
      clone.style.pointerEvents = "none";
      clone.style.zIndex = "30";
      clone.style.fontFamily = style.fontFamily;
      clone.style.fontSize = style.fontSize;
      clone.style.fontWeight = style.fontWeight;
      clone.style.letterSpacing = style.letterSpacing;
      clone.style.color = "var(--hint)";
      clone.style.transformOrigin = "center";
      document.body.appendChild(clone);
      clones.push(clone);

      const delay = order * STAGGER_MS;
      timers.push(window.setTimeout(() => liftRef.current(order + 1), delay));

      const pop = clone.animate(
        [
          { transform: "translate(0px, 0px) scale(1)" },
          { transform: "translate(0px, -8px) scale(1.2)" },
        ],
        {
          duration: POP_MS,
          delay,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          fill: "forwards",
        },
      );

      pop.onfinish = () => {
        if (cancelled) return;
        const drop = clone.animate(
          [
            { transform: "translate(0px, -8px) scale(1.2)" },
            { transform: `translate(${dx}px, ${dy - 18}px) scale(1.08)`, offset: 0.55 },
            { transform: `translate(${dx}px, ${dy}px) scale(1)` },
          ],
          {
            duration: DROP_MS,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            fill: "forwards",
          },
        );
        drop.onfinish = () => {
          if (cancelled) return;
          landRef.current(order + 1);
          clone.remove();
          if (order === word.path.length - 1) finish();
        };
      };
    });

    const onResize = () => {
      cancelled = true;
      finish();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      cleanup();
      window.removeEventListener("resize", onResize);
    };
  }, [generation, word]);

  return null;
}
