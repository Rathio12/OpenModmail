/**
 * OpenModmail
 * Original project by Rathio12
 * Repository: https://github.com/Rathio12/OpenModmail
 *
 * Copyright (c) 2026 Rathio12
 * SPDX-License-Identifier: SEE LICENSE IN LICENSE
 */

import { useEffect, useMemo, useRef } from "react";
import { Info } from "lucide-react";
import { Avatar, IconButton, PriorityBadge, StatusBadge } from "@openmodmail/ui";
import { useAuth } from "../../auth/context";
import type { Ticket } from "../../api/types";
import { timeAgo } from "../../lib/format";
import { useWatchTicket } from "../../realtime/SocketProvider";
import { Composer } from "./Composer";
import { flattenMessages, useMarkRead, useTicketActions, useTicketMessages } from "./hooks";
import { MessageList } from "./MessageList";
import { ErrorBlock } from "../../components/QueryState";
import styles from "./Conversation.module.css";

interface Props {
  ticket: Ticket;
  /** Mobile/tablet: toggles the details panel. */
  onToggleDetails?: () => void;
  /** Mobile: back to the list. */
  backSlot?: React.ReactNode;
}

/** Header + message thread + composer for one ticket. Shared by Inbox and /tickets/:id. */
export function TicketConversation({ ticket, onToggleDetails, backSlot }: Props) {
  const { can } = useAuth();
  const messages = useTicketMessages(ticket.id);
  const markRead = useMarkRead();
  const actions = useTicketActions(ticket.id);
  useWatchTicket(ticket.id);

  const list = useMemo(() => flattenMessages(messages.data), [messages.data]);
  const newestId = list[list.length - 1]?.id;

  // Mark read when the thread opens and whenever a newer message arrives while it is open.
  const lastMarked = useRef<string | null>(null);
  const { mutate } = markRead;
  useEffect(() => {
    if (!newestId || lastMarked.current === newestId) return;
    lastMarked.current = newestId;
    mutate(ticket.id);
  }, [newestId, ticket.id, mutate]);

  return (
    <section className={styles.conversation} aria-label={`Thread #${ticket.number}`}>
      <header className={styles.header}>
        {backSlot}
        <Avatar name={ticket.customer.username} src={ticket.customer.avatarUrl} size="md" />
        <div className={styles.titleBlock}>
          <h2 className={styles.title}>
            {ticket.subject}
            <span className={styles.number}>#{ticket.number}</span>
          </h2>
          <div className={styles.meta}>
            <span className={styles.customer}>{ticket.customer.username}</span>
            {ticket.category && <span className={styles.category}>{ticket.category.name}</span>}
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <span>{ticket.assignee ? ticket.assignee.displayName : "Unassigned"}</span>
            <span>Opened {timeAgo(ticket.createdAt)}</span>
          </div>
        </div>
        {onToggleDetails && (
          <span className={styles.detailsToggle}>
            <IconButton label="Toggle thread details" icon={<Info />} onClick={onToggleDetails} />
          </span>
        )}
      </header>
      {messages.isError ? (
        <ErrorBlock
          error={messages.error}
          onRetry={() => void messages.refetch()}
          title="Couldn’t load messages"
        />
      ) : (
        <MessageList
          messages={list}
          loading={messages.isPending}
          hasEarlier={messages.hasNextPage}
          loadingEarlier={messages.isFetchingNextPage}
          onLoadEarlier={() => void messages.fetchNextPage()}
          canRetry={can("tickets.reply")}
          retryingId={actions.retry.isPending ? (actions.retry.variables ?? null) : null}
          onRetry={(id) => actions.retry.mutate(id)}
        />
      )}
      <Composer
        key={ticket.id}
        ticketId={ticket.id}
        closed={ticket.status === "CLOSED"}
        canReply={can("tickets.reply")}
        canNote={can("tickets.note")}
      />
    </section>
  );
}
