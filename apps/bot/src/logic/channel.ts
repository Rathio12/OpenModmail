export const ticketChannelName = (number: number): string => `ticket-${number}`;
export const closedChannelName = (number: number): string => `closed-${number}`;

/** Extract the ticket number from a `ticket-N` / `closed-N` channel name. */
export function parseTicketNumber(name: string): number | null {
  const m = /^(?:ticket|closed)-(\d+)$/.exec(name);
  return m?.[1] ? Number(m[1]) : null;
}
