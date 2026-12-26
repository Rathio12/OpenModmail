/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";
import { OmIcon } from "../../components/OmIcon";
import { Avatar, Card, EmptyState, Skeleton } from "@openmodmail/ui";
import { getOverview, getTrends } from "../../api/admin";
import { qk } from "../../api/queryKeys";
import { listTickets } from "../../api/tickets";
import type { Overview, Trends } from "../../api/types";
import { useAuth } from "../../auth/context";
import { Page } from "../../components/PageHeader";
import { ErrorBlock } from "../../components/QueryState";
import { LineChart, Sparkline } from "../../features/charts";
import { densify, lastDays, shortDay } from "../../features/analytics/series";
import { describeEvent } from "../../features/tickets/events";
import { formatDuration, timeAgo } from "../../lib/format";
import styles from "./Overview.module.css";

const RANGE = 30;

interface Stat {
  label: string;
  value: string;
  to?: string;
  hint?: string;
  series?: ReadonlyArray<number | null>;
  /** Draws the number in the danger colour: something here needs a person. */
  alert?: boolean;
}

function stats(o: Overview, t: Trends | undefined): Stat[] {
  const range = lastDays(RANGE);
  const series = (s: Trends["created"], fill: number | null) =>
    t ? densify(range, s, fill) : undefined;
  return [
    {
      label: "Open",
      value: String(o.open),
      to: "/tickets?status=OPEN",
      hint: "New threads per day",
      series: t && series(t.created, 0),
    },
    {
      label: "Unassigned",
      value: String(o.unassigned),
      alert: o.unassigned > 0,
      to: "/tickets?assignee=unassigned&status=active",
    },
    { label: "Pending", value: String(o.pending), to: "/tickets?status=PENDING" },
    {
      label: "Waiting for user",
      value: String(o.waitingForUser),
      to: "/tickets?status=WAITING_FOR_USER",
    },
    {
      label: "Resolved",
      value: String(o.resolved),
      to: "/tickets?status=RESOLVED",
      hint: "Closed per day",
      series: t && series(t.closed, 0),
    },
    {
      label: "First response",
      value: formatDuration(o.avgFirstResponseMs),
      hint: "Average, last 30 days",
      series: t && series(t.responseMs, null),
    },
  ];
}

function StatCard({ stat }: { stat: Stat }) {
  const body = (
    <>
      <span className={styles.statLabel}>{stat.label}</span>
      <span className={styles.statRow}>
        <span className={styles.statValue}>{stat.value}</span>
        {stat.series && <Sparkline values={stat.series} />}
      </span>
      {stat.hint && <span className={styles.statHint}>{stat.hint}</span>}
    </>
  );
  return stat.to ? (
    <Link to={stat.to} className={styles.stat} data-alert={stat.alert || undefined}>
      {body}
    </Link>
  ) : (
    <div className={styles.stat} data-alert={stat.alert || undefined}>
      {body}
    </div>
  );
}

function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 5
    ? "Good night"
    : h < 12
      ? "Good morning"
      : h < 18
        ? "Good afternoon"
        : "Good evening";
}

function summary(o: Overview | undefined): string {
  if (!o) return "";
  if (o.unassigned === 0) return "Every active thread has an owner.";
  return `${o.unassigned} ${o.unassigned === 1 ? "thread has" : "threads have"} no owner yet.`;
}

function Hero({ o }: { o: Overview | undefined }) {
  const { can, user } = useAuth();
  const actions = [
    can("tickets.read") && {
      to: "/inbox",
      label: "Open the inbox",
      icon: <OmIcon name="mail" size={18} />,
    },
    can("tickets.read") && {
      to: "/tickets?assignee=unassigned&status=active",
      label: "Unassigned threads",
      icon: <OmIcon name="user" size={18} />,
    },
    can("analytics.read") && {
      to: "/analytics",
      label: "Analytics",
      icon: <OmIcon name="log" size={18} />,
    },
    { to: "/account/preferences", label: "Quick replies", icon: <OmIcon name="reply" size={18} /> },
  ].filter((a): a is { to: string; label: string; icon: JSX.Element } => a !== false);
  return (
    <section className={styles.hero}>
      <h1 className={styles.heroTitle}>
        {greeting()}
        {user?.displayName ? `, ${user.displayName}` : ""}
      </h1>
      <p className={styles.heroText}>{summary(o)}</p>
      <div className={styles.actions}>
        {actions.map((a) => (
          <Link key={a.to} to={a.to} className={styles.action}>
            {a.icon}
            {a.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

function NeedsYou() {
  const q = useQuery({
    queryKey: ["overview", "waiting"],
    queryFn: () => listTickets({ assignee: "unassigned", status: ["OPEN"], pageSize: 25 }),
  });
  const waiting = [...(q.data?.items ?? [])]
    .sort((a, b) => a.lastMessageAt.localeCompare(b.lastMessageAt))
    .slice(0, 3);
  return (
    <Card
      title="Needs you"
      description="Open threads nobody has picked up, oldest first"
      padded={false}
    >
      {q.isPending ? (
        <Skeleton width="100%" height={120} />
      ) : waiting.length === 0 ? (
        <EmptyState
          title="Nothing is waiting"
          description="New threads without an owner show up here."
        />
      ) : (
        <ul role="list" className={styles.feed}>
          {waiting.map((t) => (
            <li key={t.id} className={styles.needRow}>
              <span className={styles.feedMain}>
                <span className="text-muted">#{t.number}</span>
                <span className="truncate">{t.subject}</span>
              </span>
              <span className={styles.feedSub}>
                {t.customer.username} · last message {timeAgo(t.lastMessageAt)}
              </span>
              <Link to={`/inbox/${t.id}`} className={styles.needAction}>
                Reply
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function VolumeChart({ trends }: { trends: Trends }) {
  const range = lastDays(RANGE);
  return (
    <Card title="Thread volume" description={`New and closed threads per day, last ${RANGE} days`}>
      <LineChart
        ariaLabel={`Threads created and closed per day over the last ${RANGE} days`}
        labels={range.map(shortDay)}
        formatValue={(n) => String(Math.round(n))}
        series={[
          {
            name: "Created",
            color: "var(--accent-solid)",
            area: true,
            values: densify(range, trends.created, 0),
          },
          { name: "Closed", color: "var(--success)", values: densify(range, trends.closed, 0) },
        ]}
      />
    </Card>
  );
}

function OverviewData() {
  const q = useQuery({ queryKey: qk.overview, queryFn: getOverview });
  const trends = useQuery({ queryKey: qk.trends(RANGE), queryFn: () => getTrends(RANGE) });
  if (q.isError)
    return (
      <ErrorBlock
        error={q.error}
        onRetry={() => void q.refetch()}
        title="Couldn’t load the overview"
      />
    );
  const o = q.data;
  const maxMsgs = Math.max(1, ...(o?.staffActivity.map((s) => s.messages) ?? []));
  return (
    <div className="stack">
      <div className={styles.top}>
        <Hero o={o} />
        <NeedsYou />
      </div>
      {o ? (
        <div className={styles.stats}>
          {stats(o, trends.data).map((s) => (
            <StatCard key={s.label} stat={s} />
          ))}
        </div>
      ) : (
        <Skeleton width="100%" height={96} radius="var(--radius-xl)" />
      )}
      {trends.data && <VolumeChart trends={trends.data} />}
      {o && (
        <div className={styles.columns}>
          <Card title="Recent activity" description="Latest thread events" padded={false}>
            {o.recentActivity.length === 0 ? (
              <EmptyState title="Nothing yet" description="Thread events will show up here." />
            ) : (
              <ul role="list" className={styles.feed}>
                {o.recentActivity.map((e) => (
                  <li key={e.id}>
                    <Link to={`/inbox/${e.ticketId}`} className={styles.feedItem}>
                      <span className={styles.feedMain}>
                        <span className="text-muted">#{e.ticket.number}</span>{" "}
                        <span className="truncate">{e.ticket.subject}</span>
                      </span>
                      <span className={styles.feedSub}>
                        {describeEvent(e)} · {timeAgo(e.createdAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Staff activity" description="Replies in the last 7 days" padded={false}>
            {o.staffActivity.length === 0 ? (
              <EmptyState title="No replies this week" />
            ) : (
              <ul role="list" className={styles.feed}>
                {[...o.staffActivity]
                  .sort((a, b) => b.messages - a.messages)
                  .map((s) => (
                    <li key={s.userId ?? s.name} className={styles.staffRow}>
                      <Avatar name={s.name} size="sm" />
                      <span className={styles.staffName}>{s.name}</span>
                      <span className={styles.bar} aria-hidden="true">
                        <span style={{ width: `${(s.messages / maxMsgs) * 100}%` }} />
                      </span>
                      <span className={styles.staffCount}>{s.messages}</span>
                    </li>
                  ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export default function OverviewPage() {
  const { can } = useAuth();
  return (
    <Page>
      {can("analytics.read") ? (
        <OverviewData />
      ) : (
        <div className="stack">
          <Hero o={undefined} />
          <EmptyState
            icon={<Ticket size={20} />}
            title="Statistics aren’t available for your role"
            description={
              can("tickets.read")
                ? "You can still work on threads from the inbox."
                : "Ask an administrator for access."
            }
          />
        </div>
      )}
    </Page>
  );
}
