/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Inbox } from "lucide-react";
import { EmptyState, Pagination, Skeleton, cx } from "@openmodmail/ui";
import { BackLink } from "../../components/BackLink";
import { ErrorBlock } from "../../components/QueryState";
import { toApiFilters } from "../../features/tickets/filters";
import { useTicketList } from "../../features/tickets/hooks";
import { TicketFiltersBar } from "../../features/tickets/TicketFiltersBar";
import { TicketListRow } from "../../features/tickets/TicketListItem";
import { TicketView } from "../../features/tickets/TicketView";
import { useCategories } from "../../features/settings/hooks";
import { useFilterParams } from "../../features/tickets/useFilterParams";
import styles from "./Inbox.module.css";

const PAGE_SIZE = 25;
const STATUS_TABS = [
  { value: "active", label: "Active" },
  { value: "CLOSED", label: "Closed" },
  { value: "", label: "All" },
] as const;
const DEFAULTS = { status: "active" } as const;

/** Master-detail inbox. On narrow screens the list and the conversation are separate screens. */
export default function InboxPage() {
  const { ticketId } = useParams();
  const { filters, setFilters, search } = useFilterParams(DEFAULTS);
  const list = useTicketList(toApiFilters(filters, PAGE_SIZE));
  const categories = useCategories();
  const qs = search ? `?${search}` : "";
  const navigate = useNavigate();
  const ids = list.data?.items.map((t) => t.id);

  // j / k move through the list, Escape closes the open thread. Ignored while typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "Escape" && ticketId) return void navigate(`/inbox${qs}`);
      if ((e.key !== "j" && e.key !== "k") || !ids?.length) return;
      const at = ticketId ? ids.indexOf(ticketId) : -1;
      const next = e.key === "j" ? Math.min(ids.length - 1, at + 1) : Math.max(0, at - 1);
      if (ids[next]) navigate(`/inbox/${ids[next]}${qs}`);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ids, ticketId, qs, navigate]);

  return (
    <div className={cx(styles.inbox, ticketId && styles.hasTicket)}>
      <section className={styles.listPane} aria-label="Thread list">
        <div className={styles.listHead}>
          <h1 className={styles.title}>
            Inbox
            {list.data && (
              <span className={styles.count}>
                {list.data.total}{" "}
                {filters.status === "active"
                  ? "open"
                  : filters.status === "CLOSED"
                    ? "closed"
                    : "total"}
              </span>
            )}
          </h1>
          {categories.data && categories.data.length > 0 && (
            <div className={styles.cats} role="group" aria-label="Category">
              {[{ id: "", name: "All" }, ...categories.data].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={cx(styles.cat, filters.category === c.id && styles.catActive)}
                  aria-pressed={filters.category === c.id}
                  onClick={() => setFilters({ category: c.id, page: 1 })}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
          <div className={styles.tabs} role="group" aria-label="Thread status">
            {STATUS_TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                className={cx(styles.tab, filters.status === t.value && styles.tabActive)}
                aria-pressed={filters.status === t.value}
                onClick={() => setFilters({ status: t.value, page: 1 })}
              >
                {t.label}
              </button>
            ))}
          </div>
          <TicketFiltersBar value={filters} onChange={setFilters} compact />
        </div>
        <div className={styles.listScroll}>
          {list.isPending ? (
            <ul className={styles.skeletons} aria-busy="true" aria-label="Loading threads">
              {Array.from({ length: 6 }, (_, i) => (
                <li key={i}>
                  <Skeleton width="100%" height={72} radius="var(--radius-md)" />
                </li>
              ))}
            </ul>
          ) : list.isError ? (
            <ErrorBlock
              error={list.error}
              onRetry={() => void list.refetch()}
              title="Couldn’t load threads"
            />
          ) : list.data.items.length === 0 ? (
            <EmptyState
              icon={<Inbox size={20} />}
              title="Nothing here"
              description="No threads match these filters. A new customer message will show up here on its own."
            />
          ) : (
            <ul role="list" className={styles.items}>
              {list.data.items.map((t) => (
                <TicketListRow
                  key={t.id}
                  ticket={t}
                  to={`/inbox/${t.id}${qs}`}
                  selected={t.id === ticketId}
                />
              ))}
            </ul>
          )}
        </div>
        {list.data && list.data.total > PAGE_SIZE && (
          <div className={styles.listFoot}>
            <Pagination
              page={filters.page}
              pageSize={PAGE_SIZE}
              total={list.data.total}
              onChange={(page) => setFilters({ page })}
            />
          </div>
        )}
      </section>

      <section className={styles.detailPane} aria-label="Conversation">
        {ticketId ? (
          <TicketView
            key={ticketId}
            ticketId={ticketId}
            backSlot={<BackLink to={`/inbox${qs}`} label="Back to thread list" mobileOnly />}
          />
        ) : (
          <EmptyState
            icon={<Inbox size={20} />}
            title="No thread open"
            description="Pick a thread on the left, or press j to open the first one."
          />
        )}
      </section>
    </div>
  );
}
