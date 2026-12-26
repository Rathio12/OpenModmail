/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { Button, Input } from "@openmodmail/ui";
import { usePreferences } from "../../auth/usePreferences";
import { addView, removeView } from "./viewList";
import styles from "./Lists.module.css";

/** Named filter sets, kept in the signed-in user's own preferences. */
export function SavedViews({ search }: { search: string }) {
  const { preferences, update } = usePreferences();
  const views = preferences.savedViews ?? [];
  const [name, setName] = useState("");
  const query = new URLSearchParams(search);
  query.delete("page");
  const filterQuery = query.toString();

  return (
    <div className={styles.views}>
      {views.map((v) => (
        <span key={v.name} className={styles.view}>
          <Link to={`/tickets?${v.query}`}>{v.name}</Link>
          <button
            type="button"
            aria-label={`Delete view ${v.name}`}
            onClick={() => void update({ savedViews: removeView(views, v.name) })}
          >
            <X size={12} />
          </button>
        </span>
      ))}
      {filterQuery && (
        <form
          className={styles.saveView}
          onSubmit={(e) => {
            e.preventDefault();
            void update({ savedViews: addView(views, name, filterQuery) }).then(() => setName(""));
          }}
        >
          <Input
            size="sm"
            aria-label="Name for this view"
            placeholder="Save these filters as…"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
          />
          <Button size="sm" variant="secondary" type="submit" disabled={!name.trim()}>
            Save view
          </Button>
        </form>
      )}
    </div>
  );
}
