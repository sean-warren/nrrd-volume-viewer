import { useEffect, useRef } from "react";
import type { CardinalDirection } from "./lib";

const REPEAT_THROTTLE_MS = 200;

interface KeyboardHandlers {
  onCardinal: (direction: CardinalDirection) => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onCycleIncrement: () => void;
  onFitToView: () => void;
}

type HotkeyAction =
  | { type: "cardinal"; direction: CardinalDirection }
  | { type: "roll"; direction: "left" | "right" }
  | { type: "cycleIncrement" }
  | { type: "fitToView" };

/**
 * Keyboard shortcut mappings for ViewCube controls.
 * All shortcuts require the Alt modifier key.
 *
 * Keys are lowercase and match `event.key.toLowerCase()`.
 */
const HOTKEY_MAP: Record<string, HotkeyAction> = {
  arrowup: { type: "cardinal", direction: "up" },
  arrowdown: { type: "cardinal", direction: "down" },
  arrowleft: { type: "cardinal", direction: "left" },
  arrowright: { type: "cardinal", direction: "right" },

  w: { type: "cardinal", direction: "up" },
  s: { type: "cardinal", direction: "down" },
  a: { type: "cardinal", direction: "left" },
  d: { type: "cardinal", direction: "right" },

  q: { type: "roll", direction: "left" },
  e: { type: "roll", direction: "right" },

  r: { type: "cycleIncrement" },
  f: { type: "fitToView" },
} as const;

/**
 * Keyboard shortcut handler for ViewCube controls.
 * All shortcuts require the Alt modifier key.
 * Repeated keypresses are throttled.
 */
export function useViewCubeKeyboard(handlers: KeyboardHandlers): void {
  const lastRepeatTime = useRef<Record<string, number>>({});

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;

      const key = e.key.toLowerCase();
      const action = HOTKEY_MAP[key];
      if (!action) return;

      if (e.repeat) {
        const now = Date.now();
        const lastTime = lastRepeatTime.current[key] ?? 0;
        if (now - lastTime < REPEAT_THROTTLE_MS) return;
        lastRepeatTime.current[key] = now;
      }

      e.preventDefault();

      switch (action.type) {
        case "cardinal":
          handlers.onCardinal(action.direction);
          break;
        case "roll":
          if (action.direction === "left") handlers.onRotateLeft();
          else handlers.onRotateRight();
          break;
        case "cycleIncrement":
          handlers.onCycleIncrement();
          break;
        case "fitToView":
          handlers.onFitToView();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlers]);
}
