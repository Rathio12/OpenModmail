/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { useState } from "react";
import {
  MAX_QUICK_REPLIES,
  parseQuickReplies,
  quickRepliesFor,
} from "../../features/tickets/quickReplies";
import { AboutCard } from "../../components/AboutCard";
import { Button, Card, Select, Switch, Textarea, useToast } from "@openmodmail/ui";
import type { ThemePreference, UserPreferences } from "../../api/types";
import { usePreferences } from "../../auth/usePreferences";
import { useAuth } from "../../auth/context";
import { Page, PageHeader } from "../../components/PageHeader";
import { errorMessage } from "../../components/QueryState";
import { useTheme } from "../../theme/ThemeProvider";
import styles from "../../components/shared.module.css";

const NOTIFICATION_TYPES: ReadonlyArray<{ key: string; label: string; description: string }> = [
  { key: "ticket.created", label: "New threads", description: "When a customer opens a thread." },
  {
    key: "ticket.assigned",
    label: "Assignments",
    description: "When a thread is assigned to you.",
  },
  {
    key: "message.created",
    label: "Customer replies",
    description: "When a customer replies on a thread you own.",
  },
];

export default function PreferencesPage() {
  const { user } = useAuth();
  const { preference, setPreference, background, setBackground } = useTheme();
  const { preferences, update } = usePreferences();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [quickText, setQuickText] = useState<string | null>(null);
  const quickShown = quickText ?? quickRepliesFor(preferences.quickReplies).join("\n");

  const save = async (patch: UserPreferences): Promise<boolean> => {
    setBusy(true);
    try {
      await update(patch);
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Preferences"
        description="Appearance and notifications for your account."
      />
      <div className={styles.sections}>
        <Card>
          <h2 className="text-md" style={{ margin: "0 0 var(--space-3)" }}>
            Appearance
          </h2>
          <div className={styles.form}>
            <label className="text-sm" htmlFor="pref-theme">
              Theme
            </label>
            <Select
              id="pref-theme"
              value={preference}
              onChange={(e) => setPreference(e.target.value as ThemePreference)}
            >
              <option value="dark">Dark</option>
              <option value="black">Black</option>
              <option value="light">Light</option>
              <option value="system">Match system</option>
            </Select>
            <label className="text-sm" htmlFor="pref-bg">
              Page background
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
              <input
                id="pref-bg"
                type="color"
                value={background ?? "#111316"}
                onChange={(e) => setBackground(e.target.value)}
                aria-describedby="pref-bg-hint"
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={background === null}
                onClick={() => setBackground(null)}
              >
                Use the theme colour
              </Button>
            </div>
            <p id="pref-bg-hint" className="text-sm text-muted">
              Only you see this colour, on every page. Text switches between light and dark to stay
              readable.
            </p>
            <Switch
              label="Start with the sidebar collapsed"
              checked={preferences.sidebarCollapsed === true}
              disabled={busy}
              onChange={(e) => void save({ sidebarCollapsed: e.target.checked })}
            />
          </div>
        </Card>
        <Card>
          <h2 className="text-md" style={{ margin: "0 0 var(--space-3)" }}>
            Quick replies
          </h2>
          <div className={styles.form}>
            <label className="text-sm" htmlFor="pref-quick">
              One reply per line, up to {MAX_QUICK_REPLIES}
            </label>
            <Textarea
              id="pref-quick"
              rows={5}
              value={quickShown}
              onChange={(e) => setQuickText(e.target.value)}
            />
            <p className="text-sm text-muted">
              They show as chips above the reply box. Only you see your list.
            </p>
            <div>
              <Button
                variant="primary"
                size="sm"
                disabled={busy || quickText === null}
                onClick={() =>
                  void save({ quickReplies: parseQuickReplies(quickShown) }).then(
                    (ok) => ok && setQuickText(null),
                  )
                }
              >
                Save quick replies
              </Button>
            </div>
          </div>
        </Card>
        <Card>
          <h2 className="text-md" style={{ margin: "0 0 var(--space-3)" }}>
            Notifications
          </h2>
          <div className={styles.form}>
            {NOTIFICATION_TYPES.map((n) => (
              <Switch
                key={n.key}
                label={n.label}
                description={n.description}
                checked={preferences.notifications?.[n.key] !== false}
                disabled={busy}
                onChange={(e) =>
                  void save({
                    notifications: { ...preferences.notifications, [n.key]: e.target.checked },
                  })
                }
              />
            ))}
            <Switch
              label="Also message me on Discord"
              description={
                user?.discordLinked
                  ? "Send these notifications as a Discord direct message."
                  : "Link your Discord account on the Profile page to enable this."
              }
              checked={preferences.discordDm === true}
              disabled={busy || !user?.discordLinked}
              onChange={(e) => void save({ discordDm: e.target.checked })}
            />
          </div>
        </Card>
        <AboutCard />
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Enjoying OpenModmail?{" "}
          <a href="https://ko-fi.com/derechtealec" target="_blank" rel="noopener noreferrer">
            Support the project on Ko-fi
          </a>
          {" · "}From the author:{" "}
          <a href="https://corlbot.net" target="_blank" rel="noopener noreferrer">
            CorlBot
          </a>
        </p>
      </div>
    </Page>
  );
}
