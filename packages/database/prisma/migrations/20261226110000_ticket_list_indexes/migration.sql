-- The inbox filters by status or assignee and sorts by last message; the customer's open thread lookup filters by status.
-- Replaced: (workspaceId, status) is covered by the new leading columns, (customerId) by (customerId, status).
DROP INDEX "Ticket_workspaceId_status_idx";
DROP INDEX "Ticket_customerId_idx";
CREATE INDEX "Ticket_workspaceId_status_lastMessageAt_idx" ON "Ticket"("workspaceId", "status", "lastMessageAt");
CREATE INDEX "Ticket_workspaceId_assigneeId_status_lastMessageAt_idx" ON "Ticket"("workspaceId", "assigneeId", "status", "lastMessageAt");
CREATE INDEX "Ticket_customerId_status_idx" ON "Ticket"("customerId", "status");
