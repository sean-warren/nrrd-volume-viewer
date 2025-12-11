import { useEffect } from "react";
import type { CardinalDirection } from "./lib";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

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

// -----------------------------------------------------------------------------
// Hotkey Configuration
// -----------------------------------------------------------------------------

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

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

/**
 * Keyboard shortcut handler for ViewCube controls.
 * All shortcuts require the Alt modifier key.
 */
export function useViewCubeKeyboard(handlers: KeyboardHandlers): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;

      const action = HOTKEY_MAP[e.key.toLowerCase()];
      if (!action) return;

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
