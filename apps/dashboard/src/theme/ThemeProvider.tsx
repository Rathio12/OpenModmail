/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ThemePreference } from "../api/types";
import { useAuth } from "../auth/context";
import { usePreferences } from "../auth/usePreferences";
import {
  applyBackground,
  isHexColor,
  readStoredBackground,
  storeBackground,
  themeForBackground,
} from "./background";

export const THEME_KEY = "om-theme";
type Resolved = "dark" | "black" | "light";

interface ThemeValue {
  preference: ThemePreference;
  resolved: Resolved;
  setPreference: (p: ThemePreference) => void;
  /** The user's own page colour (#rrggbb), or null for the theme default. */
  background: string | null;
  setBackground: (hex: string | null) => void;
  /** Cycle dark -> black -> light -> system. */
  cycle: () => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function readStoredTheme(): ThemePreference {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "dark" || v === "black" || v === "light" || v === "system" ? v : "system";
  } catch {
    return "system";
  }
}

const systemTheme = (): Resolved =>
  window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
export const resolveTheme = (p: ThemePreference): Resolved => (p === "system" ? systemTheme() : p);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { update } = usePreferences();
  const [preference, setPref] = useState<ThemePreference>(readStoredTheme);
  const [resolved, setResolved] = useState<Resolved>(() => resolveTheme(readStoredTheme()));
  const [background, setBg] = useState<string | null>(readStoredBackground);
  const adoptedFor = useRef<string | null>(null);

  useEffect(() => {
    const apply = () => {
      // A personal colour decides light or dark text; otherwise the chosen theme applies.
      const r = background ? themeForBackground(background) : resolveTheme(preference);
      applyBackground(background);
      setResolved(r);
      document.documentElement.setAttribute("data-theme", r);
    };
    apply();
    if (preference !== "system" || background) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [preference, background]);

  // After sign-in, adopt the account's saved theme once (it follows the user across devices).
  const serverTheme = user?.preferences.theme;
  const serverBackground = isHexColor(user?.preferences.backgroundColor)
    ? user.preferences.backgroundColor
    : null;
  const userId = user?.id ?? null;
  useEffect(() => {
    if (!userId || adoptedFor.current === userId) return;
    adoptedFor.current = userId;
    // The colour belongs to the account: a missing value clears whatever this device had stored.
    setBg(serverBackground);
    storeBackground(serverBackground);
    if (serverTheme && serverTheme !== readStoredTheme()) {
      setPref(serverTheme);
      try {
        localStorage.setItem(THEME_KEY, serverTheme);
      } catch {
        /* storage unavailable */
      }
    }
  }, [userId, serverTheme, serverBackground]);

  const setPreference = useCallback(
    (p: ThemePreference) => {
      setPref(p);
      try {
        localStorage.setItem(THEME_KEY, p);
      } catch {
        /* storage unavailable */
      }
      void update({ theme: p }).catch(() => undefined); // local choice stands even if saving fails
    },
    [update],
  );

  const setBackground = useCallback(
    (hex: string | null) => {
      setBg(hex);
      storeBackground(hex);
      void update({ backgroundColor: hex }).catch(() => undefined);
    },
    [update],
  );

  const cycle = useCallback(() => {
    const next: Record<ThemePreference, ThemePreference> = {
      dark: "black",
      black: "light",
      light: "system",
      system: "dark",
    };
    setPreference(next[preference]);
  }, [preference, setPreference]);

  const value = useMemo(
    () => ({ preference, resolved, setPreference, background, setBackground, cycle }),
    [preference, resolved, setPreference, background, setBackground, cycle],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error("useTheme must be used inside <ThemeProvider>");
  return v;
}
