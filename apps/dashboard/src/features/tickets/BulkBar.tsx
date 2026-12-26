/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, useToast } from "@openmodmail/ui";
import { qk } from "../../api/queryKeys";
import { claimTicket, closeTicket } from "../../api/tickets";
import { useAuth } from "../../auth/context";
import styles from "./Lists.module.css";

interface Props {
  ids: string[];
  onClear: () => void;
}

/** Runs one action on every selected thread and reports how many succeeded. */
export function BulkBar({ ids, onClear }: Props) {
  const { can } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function run(label: string, fn: (id: string) => Promise<unknown>) {
    setBusy(true);
    const results = await Promise.allSettled(ids.map(fn));
    const failed = results.filter((r) => r.status === "rejected").length;
    await qc.invalidateQueries({ queryKey: qk.tickets.all });
    void qc.invalidateQueries({ queryKey: qk.overview });
    setBusy(false);
    if (failed === 0) toast.success(`${label} ${ids.length} thread${ids.length === 1 ? "" : "s"}.`);
    else toast.error(`${failed} of ${ids.length} could not be changed. You may lack permission.`);
    onClear();
  }

  return (
    <div className={styles.bulk} role="region" aria-label="Selected threads">
      <span>{ids.length} selected</span>
      {can("tickets.claim") && (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => void run("Claimed", claimTicket)}
        >
          Claim
        </Button>
      )}
      {can("tickets.close") && (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => void run("Closed", closeTicket)}
        >
          Close
        </Button>
      )}
      <Button size="sm" variant="ghost" disabled={busy} onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}
