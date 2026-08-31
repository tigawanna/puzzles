import type { CSSProperties } from "react";
import toast from "react-hot-toast";
import { haptic, type HapticPreset } from "@/lib/strands/haptics";

export type NotifyKind = "found" | "miss" | "extra" | "hint" | "info";

const BASE: CSSProperties = {
  fontFamily: "var(--font-sans)",
  fontWeight: 600,
  boxShadow: "none",
};

const STYLES: Record<NotifyKind, CSSProperties> = {
  found: {
    background: "var(--found-95)",
    color: "var(--found-5)",
    border: "1px solid var(--found-edge)",
  },
  miss: {
    background: "var(--miss-95)",
    color: "var(--miss-5)",
    border: "1px solid var(--miss-edge)",
  },
  extra: {
    background: "var(--extra-95)",
    color: "var(--extra-5)",
    border: "1px solid var(--extra-edge)",
  },
  hint: {
    background: "var(--hint-95)",
    color: "var(--hint-5)",
    border: "1px solid var(--hint-edge)",
  },
  info: {
    background: "var(--info-95)",
    color: "var(--info-5)",
    border: "1px solid var(--info-edge)",
  },
};

const HAPTICS: Record<NotifyKind, HapticPreset> = {
  found: "success",
  miss: "error",
  extra: "nudge",
  hint: "medium",
  info: "light",
};

const TOAST_ID = "strands-notify";

export function notify(kind: NotifyKind, message: string) {
  haptic(HAPTICS[kind]);
  toast(message, {
    id: TOAST_ID,
    icon: null,
    style: { ...BASE, ...STYLES[kind] },
  });
}
