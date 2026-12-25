### `GET /api/v1/activity`

List recent tending events across all items for the signed-in user. The web and mobile UI call this screen **History** (`/history` on web). The API path is unchanged.

**Auth:** Session cookie (required)

**Query parameters**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| limit | integer | no | Max events to return (1–100, default 50) |
| q | string | no | Case-insensitive tend name search (max 100 characters) |
| type | `"must"` \| `"want"` | no | Filter by tend type |
| from | `YYYY-MM-DD` | no | Inclusive start date (calendar day in the user's timezone) |
| to | `YYYY-MM-DD` | no | Inclusive end date (calendar day in the user's timezone) |
| cursor | string | no | `nextCursor` from the previous response; continues right after its last event |

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ events: ActivityEntry[], nextCursor: string \| null }` | Events, newest first. `nextCursor` is `null` when there are no older events |
| 400 | `{ error: string }` | Invalid query or cursor |
| 401 | `{ error: string }` | Not signed in |

**ActivityEntry shape**

| Field | Type | Description |
|-------|------|-------------|
| id | string | Event UUID |
| itemId | string | Parent item UUID |
| itemName | string | Item display name |
| itemType | `"must"` \| `"want"` | Parent item type |
| tendedAt | ISO datetime | When the item was tended |
| createdAt | ISO datetime | When the event was logged |

Omitted filters are ignored. `from` must be on or before `to` when both are set. Extra query fields are ignored so older clients that only send `limit` keep working.

**Pagination**

Events are ordered by `tendedAt`, then `id`, both descending, so events that share a timestamp are neither skipped nor repeated between pages. To read older events, repeat the request with the same filters and `cursor` set to the last `nextCursor`, until it is `null`. Drop the cursor when a filter changes. Treat it as opaque: its format can change.

A cursor marks a position, not a row, so it still works after its event is removed. If an event's date is corrected between requests, it can appear again in a later page; match on `id`.

```
GET /api/v1/activity?q=plants&limit=50
GET /api/v1/activity?q=plants&limit=50&cursor=MjAyNi0wNi0xM1QxMjowMDowMC4wMDBafDBmOGZhZDViLWQ5Y2ItNDY5Zi1hMTY1LTcwODY3NzI4OTUwZQ
```

---

### `PATCH /api/v1/activity/:eventId`

Correct a tended event date. Recomputes the parent item's `lastTendedAt` from the latest remaining event.

**Auth:** Session cookie (required)

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| tendedAt | ISO datetime | yes | Corrected tended timestamp |

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ item: Item, event: TendEvent }` | Updated |
| 400 | `{ error: string }` | Validation failure |
| 404 | `{ error: string }` | Event not found |
| 401 | `{ error: string }` | Not signed in |

**Example**

```json
{ "tendedAt": "2026-06-13T12:00:00.000Z" }
```

---

### `DELETE /api/v1/activity/:eventId`

Remove a tended event. Recomputes the parent item's `lastTendedAt` from the latest remaining event, or `null` if none remain.

**Auth:** Session cookie (required)

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ item: Item }` | Deleted and item resynced |
| 404 | `{ error: string }` | Event not found |
| 401 | `{ error: string }` | Not signed in |

See [items.md](./items.md) for `Item` and `TendEvent` shapes.
