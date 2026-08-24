import { WebHaptics, defaultPatterns } from "web-haptics";
import { useSettingsStore } from "@/lib/strands/stores/settings-store";

export type HapticPreset = keyof typeof defaultPatterns;

let client: WebHaptics | null = null;

function haptics() {
  if (typeof window === "undefined") return null;
  client ??= new WebHaptics();
  return client;
}

export function haptic(preset: HapticPreset) {
  if (typeof window === "undefined") return;
  if (!useSettingsStore.getState().hapticsEnabled) return;
  void haptics()?.trigger(preset);
}
