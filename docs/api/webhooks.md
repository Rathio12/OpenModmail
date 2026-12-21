# Webhooks

OpenModmail can send signed HTTP POST requests to your server when events happen, such as a new ticket or a new message.

## Events

| Event             | When it fires                          |
| ----------------- | -------------------------------------- |
| `ticket.created`  | A new ticket is opened                 |
| `ticket.updated`  | A ticket's details change              |
| `ticket.assigned` | A ticket is assigned to a staff member |
| `ticket.closed`   | A ticket is closed                     |
| `ticket.deleted`  | A ticket is deleted                    |
| `message.created` | A message is added to a ticket         |

## Payload

Every event uses the same envelope:

```json
{
  "id": "evt_01HZX...",
  "type": "ticket.created",
  "ticketId": "tkt_01HZX...",
  "data": {}
}
```

| Field      | Description                     |
| ---------- | ------------------------------- |
| `id`       | Unique identifier of the event  |
| `type`     | Event name from the table above |
| `ticketId` | The ticket the event relates to |
| `data`     | Event-specific details          |

## Headers

| Header                    | Value                                           |
| ------------------------- | ----------------------------------------------- |
| `x-openmodmail-event`     | The event name, for example `ticket.created`    |
| `x-openmodmail-timestamp` | Unix time (seconds) when the request was signed |
| `x-openmodmail-signature` | `sha256=<hex digest>`                           |

## Verifying the signature

The signature is an HMAC SHA-256 of the timestamp and the raw request body, joined with a period, using your webhook secret:

```text
signature = HMAC_SHA256(secret, `${timestamp}.${rawBody}`)   (hex encoded)
header    = sha256=<hex>
```

Verify the signature against the **raw** request body, before any JSON parsing or re-serialization. Use a constant-time comparison.

```ts
// verify-webhook.ts  (run with: npx tsx verify-webhook.ts)
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyOpenModmailSignature(
  rawBody: string,
  headers: Record<string, string | undefined>,
  secret: string,
): boolean {
  const timestamp = headers["x-openmodmail-timestamp"];
  const signature = headers["x-openmodmail-signature"];
  if (!timestamp || !signature) return false;

  const digest = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const expected = Buffer.from(`sha256=${digest}`);
  const received = Buffer.from(signature);

  return expected.length === received.length && timingSafeEqual(expected, received);
}
```

Also check that the timestamp is recent (for example, within five minutes) to limit replay of old requests.

### Express-style usage

Capture the raw body for this route, then verify it before handling the event:

```ts
const ok = verifyOpenModmailSignature(
  req.rawBody,
  req.headers as Record<string, string>,
  process.env.WEBHOOK_SECRET!,
);
if (!ok) {
  res.status(401).end();
  return;
}
const event = JSON.parse(req.rawBody);
```

## Responses and retries

- Respond quickly with a `2xx` status once you have accepted the event. Do heavy processing afterwards.
- If delivery fails, OpenModmail retries with exponential backoff. A delivery is attempted up to **6 times** in total.
- Handle duplicates: the same event `id` can be delivered more than once, so make your handler idempotent by checking `id`.

## Related

- [API reference](README.md)
- [Architecture](../development/architecture.md), including the delivery outbox
