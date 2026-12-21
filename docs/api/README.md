# API reference

The OpenModmail HTTP API is served under the base path `/api/v1`. The interactive OpenAPI reference is available on your instance at `/api/docs`.

In these examples, `APP_URL` is the public URL of your instance and `OMK_KEY` is an API key.

```bash
export APP_URL=https://support.example.com
export OMK_KEY=omk_your_api_key
```

## Authentication

The API accepts two kinds of credentials:

| Method             | Used by                  | How to send it                                               |
| ------------------ | ------------------------ | ------------------------------------------------------------ |
| **API key**        | Integrations and scripts | `Authorization: Bearer omk_...`                              |
| **Session cookie** | The dashboard            | Session cookie, with a CSRF token on state-changing requests |

API keys start with `omk_`. Create them in the dashboard, give each key a clear name, and revoke keys you no longer use. A key has the permissions of the role it was issued for. See [Permissions and roles](../configuration/permissions.md).

Keep keys out of source control and client-side code.

## Health check

The health endpoint does not require authentication:

```bash
curl -s "$APP_URL/api/v1/health"
```

## Endpoints

| Method | Path                         | Permission       | Description                       |
| ------ | ---------------------------- | ---------------- | --------------------------------- |
| `GET`  | `/api/v1/tickets`            | `tickets.read`   | List tickets                      |
| `GET`  | `/api/v1/tickets/:id`        | `tickets.read`   | Get one ticket                    |
| `POST` | `/api/v1/tickets/:id/reply`  | `tickets.reply`  | Send a reply to the user          |
| `POST` | `/api/v1/tickets/:id/close`  | `tickets.close`  | Close a ticket                    |
| `POST` | `/api/v1/tickets/:id/assign` | `tickets.assign` | Assign a ticket to a staff member |
| `GET`  | `/api/v1/customers/:id`      | `customers.read` | Get a customer                    |
| `GET`  | `/api/v1/staff`              | `staff.read`     | List staff members                |
| `GET`  | `/api/v1/health`             | None             | Health check                      |

Request and response bodies are described in the OpenAPI reference at `/api/docs`.

### List tickets

```bash
curl -s -H "Authorization: Bearer $OMK_KEY" "$APP_URL/api/v1/tickets"
```

### Get a ticket

```bash
curl -s -H "Authorization: Bearer $OMK_KEY" "$APP_URL/api/v1/tickets/<ticket-id>"
```

### Reply to a ticket

Replies accept an `Idempotency-Key` header, so a retried request does not send the message twice.

```bash
curl -s -X POST \
  -H "Authorization: Bearer $OMK_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"content": "Thanks for reaching out, we are looking into it."}' \
  "$APP_URL/api/v1/tickets/<ticket-id>/reply"
```

Use one unique key per logical reply, and reuse the same key only when retrying that same reply.

## Pagination

List endpoints return results in pages. Check the OpenAPI reference at `/api/docs` for the query parameters and the shape of the paging information in each response.

## Errors

Errors use one consistent JSON shape:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to perform this action."
  }
}
```

- `error.code` is a stable, machine-readable identifier.
- `error.message` is a human-readable description. Do not parse it.

## Rate limits

The API applies rate limits. When a limit is reached, the request is rejected with an error response. Back off and retry after a short delay rather than retrying immediately.

## Idempotency

`POST` requests that change state, such as replies, accept an `Idempotency-Key` header. Requests with the same key are processed once. Use a new key for each new action.

## Related

- [Webhooks](webhooks.md)
- [Architecture](../development/architecture.md)
