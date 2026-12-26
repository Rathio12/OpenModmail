/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Download, Ticket } from "lucide-react";
import {
  Avatar,
  Button,
  ClickableRow,
  EmptyState,
  Pagination,
  PriorityBadge,
  Skeleton,
  StatusBadge,
  Table,
} from "@openmodmail/ui";
import { Page, PageHeader } from "../../components/PageHeader";
import { ErrorBlock } from "../../components/QueryState";
import { toApiFilters } from "../../features/tickets/filters";
import { useTicketList } from "../../features/tickets/hooks";
import { SavedViews } from "../../features/tickets/SavedViews";
import { BulkBar } from "../../features/tickets/BulkBar";
import { TicketFiltersBar } from "../../features/tickets/TicketFiltersBar";
import { useFilterParams } from "../../features/tickets/useFilterParams";
import { downloadText, toCsv } from "../../lib/csv";
import { timeAgo } from "../../lib/format";
import { listTickets } from "../../api/tickets";
import styles from "../../features/tickets/Lists.module.css";

const PAGE_SIZE = 25;
const EXPORT_PAGE = 100;
const EXPORT_MAX = 2000;

export default function TicketsPage() {
  const { filters, setFilters, search } = useFilterParams();
  const navigate = useNavigate();
  const list = useTicketList(toApiFilters(filters, PAGE_SIZE));
  const [exporting, setExporting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const pageIds = list.data?.items.map((t) => t.id) ?? [];
  const allPicked = pageIds.length > 0 && pageIds.every((id) => picked.includes(id));
  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function exportCsv() {
    setExporting(true);
    try {
      const rows: (string | number | null)[][] = [];
      for (let page = 1; rows.length < EXPORT_MAX; page++) {
        const res = await listTickets({ ...toApiFilters(filters, EXPORT_PAGE), page });
        for (const t of res.items)
          rows.push([
            t.number,
            t.subject,
            t.customer.username,
            t.status,
            t.priority,
            t.assignee?.displayName ?? "",
            t.category?.name ?? "",
            t.tags.join(" "),
            t.createdAt,
            t.lastMessageAt,
          ]);
        if (rows.length >= res.total || res.items.length === 0) break;
      }
      downloadText(
        "threads.csv",
        toCsv(
          [
            "number",
            "subject",
            "customer",
            "status",
            "priority",
            "assignee",
            "category",
            "tags",
            "created",
            "last message",
          ],
          rows,
        ),
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <Page wide>
      <PageHeader
        title="Threads"
        description="All conversations, most recent activity first."
        actions={
          <Button
            variant="secondary"
            leftIcon={<Download size={14} />}
            loading={exporting}
            onClick={() => void exportCsv()}
          >
            Export CSV
          </Button>
        }
      />
      <div className="stack">
        <TicketFiltersBar value={filters} onChange={setFilters} />
        <SavedViews search={search} />
        {picked.length > 0 && <BulkBar ids={picked} onClear={() => setPicked([])} />}
        {list.isPending ? (
          <div className="stack-sm" aria-busy="true" aria-label="Loading threads">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} width="100%" height={40} radius="var(--radius-md)" />
            ))}
          </div>
        ) : list.isError ? (
          <ErrorBlock
            error={list.error}
            onRetry={() => void list.refetch()}
            title="Couldn’t load threads"
          />
        ) : list.data.items.length === 0 ? (
          <EmptyState
            icon={<Ticket size={20} />}
            title="No threads found"
            description="No threads match these filters."
          />
        ) : (
          <Table caption="Tickets">
            <thead>
              <tr>
                <th scope="col" style={{ width: 32 }}>
                  <input
                    type="checkbox"
                    aria-label="Select all threads on this page"
                    checked={allPicked}
                    onChange={() => setPicked(allPicked ? [] : pageIds)}
                  />
                </th>
                <th scope="col">#</th>
                <th scope="col">Subject</th>
                <th scope="col">Customer</th>
                <th scope="col">Status</th>
                <th scope="col">Priority</th>
                <th scope="col">Assignee</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((t) => (
                <ClickableRow
                  key={t.id}
                  onClick={(e) => {
                    if (!(e.target as HTMLElement).closest("a")) navigate(`/tickets/${t.id}`);
                  }}
                >
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select thread ${t.number}`}
                      checked={picked.includes(t.id)}
                      onChange={() => toggle(t.id)}
                    />
                  </td>
                  <td className="text-muted">{t.number}</td>
                  <td className={styles.tableCell}>
                    <Link
                      to={`/tickets/${t.id}`}
                      className={`${styles.subjectLink} truncate`}
                      style={{ display: "block" }}
                    >
                      {t.subject}
                    </Link>
                    {t.unread && (
                      <span className="text-xs" style={{ color: "var(--accent)" }}>
                        Unread
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={styles.cellUser}>
                      <Avatar name={t.customer.username} src={t.customer.avatarUrl} size="xs" />
                      <span className="truncate">{t.customer.username}</span>
                    </span>
                  </td>
                  <td>
                    <StatusBadge status={t.status} />
                  </td>
                  <td>
                    <PriorityBadge priority={t.priority} />
                  </td>
                  <td>
                    {t.assignee ? (
                      <span className={styles.cellUser}>
                        <Avatar
                          name={t.assignee.displayName}
                          src={t.assignee.avatarUrl}
                          size="xs"
                        />
                        <span className="truncate">{t.assignee.displayName}</span>
                      </span>
                    ) : (
                      <span className="text-muted">Unassigned</span>
                    )}
                  </td>
                  <td className="text-muted" style={{ whiteSpace: "nowrap" }}>
                    {timeAgo(t.lastMessageAt)}
                  </td>
                </ClickableRow>
              ))}
            </tbody>
          </Table>
        )}
        {list.data && (
          <div className={styles.pager}>
            <Pagination
              page={filters.page}
              pageSize={PAGE_SIZE}
              total={list.data.total}
              onChange={(page) => setFilters({ page })}
            />
          </div>
        )}
      </div>
    </Page>
  );
}
