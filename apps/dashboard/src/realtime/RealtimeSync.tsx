import { useQueryClient } from "@tanstack/react-query";
import { qk } from "../api/queryKeys";
import type { RealtimeEvent } from "../api/types";
import { useRealtimeEvents } from "./SocketProvider";

/** Realtime events are only hints: they invalidate cached queries, which then refetch the truth. */
export function RealtimeSync() {
  const qc = useQueryClient();
  useRealtimeEvents((e: RealtimeEvent) => {
    const id = e.ticketId;
    if (e.type.startsWith("ticket.")) {
      void qc.invalidateQueries({ queryKey: qk.tickets.all });
      void qc.invalidateQueries({ queryKey: qk.overview });
      if (id) {
        if (e.type === "ticket.deleted") qc.removeQueries({ queryKey: qk.ticket(id) });
        else void qc.invalidateQueries({ queryKey: qk.ticket(id) });
      }
    } else if (e.type === "message.created") {
      void qc.invalidateQueries({ queryKey: qk.tickets.all });
      if (id) {
        void qc.invalidateQueries({ queryKey: qk.messages(id) });
        void qc.invalidateQueries({ queryKey: qk.events(id) });
      }
    } else if (e.type === "notification.created") {
      void qc.invalidateQueries({ queryKey: qk.notifications });
    }
  });
  return null;
}
