/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { useState, type FormEvent } from "react";
import { Button, Card, Field, Input, Switch, Textarea } from "@openmodmail/ui";
import {
  DEFAULT_BUSINESS_HOURS,
  WEEKDAYS,
  hoursError,
  type BusinessHours,
  type Weekday,
} from "@openmodmail/shared";
import { updateSettings } from "../../api/admin";
import { qk } from "../../api/queryKeys";
import { useAuth } from "../../auth/context";
import { useApiMutation } from "../../lib/useApiMutation";
import styles from "../../components/shared.module.css";

const LABEL: Record<Weekday, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

const localZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
};

export function BusinessHoursCard({ initial }: { initial?: BusinessHours }) {
  const { can } = useAuth();
  const manage = can("settings.manage");
  const [hours, setHours] = useState<BusinessHours>(
    initial ?? { ...DEFAULT_BUSINESS_HOURS, timezone: localZone() },
  );
  const error = hours.enabled ? hoursError(hours) : null;
  const save = useApiMutation(() => updateSettings({ settings: { businessHours: hours } }), {
    success: "Business hours saved",
    invalidate: [qk.settings],
  });
  const setDay = (d: Weekday, v: BusinessHours["days"][Weekday]) =>
    setHours((h) => ({ ...h, days: { ...h.days, [d]: v } }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!error) save.mutate();
  };

  return (
    <Card>
      <form className={styles.form} onSubmit={submit} noValidate>
        <Switch
          label="Business hours"
          description="Customers who open a thread outside these hours get the message below. Threads are still created and staff can reply any time."
          checked={hours.enabled}
          disabled={!manage}
          onChange={(e) => setHours({ ...hours, enabled: e.target.checked })}
        />
        {hours.enabled && (
          <>
            <Field
              label="Time zone"
              hint="For example Europe/Berlin or America/New_York."
              error={error}
            >
              <Input
                value={hours.timezone}
                disabled={!manage}
                onChange={(e) => setHours({ ...hours, timezone: e.target.value.trim() })}
              />
            </Field>
            <div className="stack-sm">
              {WEEKDAYS.map((d) => {
                const day = hours.days[d];
                return (
                  <div key={d} className={styles.formRow}>
                    <Switch
                      label={LABEL[d]}
                      checked={day !== null}
                      disabled={!manage}
                      onChange={(e) =>
                        setDay(d, e.target.checked ? { open: "09:00", close: "17:00" } : null)
                      }
                    />
                    {day && (
                      <>
                        <Input
                          type="time"
                          aria-label={`${LABEL[d]} opens`}
                          value={day.open}
                          disabled={!manage}
                          onChange={(e) => setDay(d, { ...day, open: e.target.value })}
                        />
                        <Input
                          type="time"
                          aria-label={`${LABEL[d]} closes`}
                          value={day.close}
                          disabled={!manage}
                          onChange={(e) => setDay(d, { ...day, close: e.target.value })}
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <Field label="Message outside hours">
              <Textarea
                rows={3}
                maxLength={1000}
                value={hours.offlineMessage}
                disabled={!manage}
                onChange={(e) => setHours({ ...hours, offlineMessage: e.target.value })}
              />
            </Field>
          </>
        )}
        {manage && (
          <div className={styles.formActions}>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!!error}>
              Save business hours
            </Button>
          </div>
        )}
      </form>
    </Card>
  );
}
