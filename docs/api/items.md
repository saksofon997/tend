### `GET /api/v1/items`

List the signed-in user's tend items with computed status. Returned items include
`canDelete`, which is `true` only when the signed-in user owns the item.

**Auth:** Session cookie (required)

**Query parameters**

| Param | Type | Description |
|-------|------|-------------|
| includeArchived | `"true"` \| `"false"` | Include archived items (default: false) |
| lifeArea | string | Filter by life area |

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ items: Item[] }` | Items owned by or shared with the current user |
| 401 | `{ error: string }` | Not signed in |

---

### `POST /api/v1/items`

Create a tend item. If `lastTendedAt` is omitted, it defaults to now and an initial tend event is recorded. The returned item includes `canDelete: true` for the owner.

**Auth:** Session cookie (required)

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | string | yes | Display name |
| type | `"must"` \| `"want"` | yes | Reminder strictness |
| rhythmDays | integer | yes | Target rhythm in days (1–365) |
| lifeArea | string | no | Life area enum value |
| lastTendedAt | ISO datetime | no | Defaults to now |
| lastTendedOn | `YYYY-MM-DD` | no | Last tended calendar day, read in the user's saved timezone. Today is stored as now. Wins over `lastTendedAt` |
| sharedWithEmail | email \| null | no | Existing Tend user's email to share the item with |

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 201 | `{ item: Item }` | Created |
| 400 | `{ error: string }` | Validation failure |
| 401 | `{ error: string }` | Not signed in |

---

### `GET /api/v1/items/:id`

Fetch one item, its recent tend events, and a calm regularity summary for the
item calendar. The returned item includes `canDelete`, which is `true` only when
the signed-in user owns the item. Status and `daysSinceLastTended` use calendar
days in the user's timezone.

**Auth:** Session cookie (required)

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ item: Item, recentEvents: TendEvent[], regularity: ItemRegularity }` | Found |
| 404 | `{ error: string }` | Not found |
| 401 | `{ error: string }` | Not signed in |

`recentEvents` returns the latest 20 events. `regularity` covers the item's whole
history, however long, and counts a day once even when it has several events. It
includes `tendedDates` (`YYYY-MM-DD` in the user's timezone, oldest first),
`tendedDayEventCounts` (number of events on each of those dates, not limited to
the `recentEvents` preview), `tendedDayCount`, `tendedDaysThisMonth`, and
`typicalGapDays` (median gap between tended days, or `null`).

---

### `PATCH /api/v1/items/:id`

Update an item. Recomputes stored and returned status from rhythm and last tended date.
The returned item includes `canDelete`, which is `true` only when the signed-in user owns the item.

**Auth:** Session cookie (required)

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | string | no | Display name |
| type | `"must"` \| `"want"` | no | Reminder strictness |
| rhythmDays | integer | no | Target rhythm in days |
| lifeArea | string \| null | no | Life area |
| lastTendedAt | ISO datetime \| null | no | Correct last tended day. A value on the current last tended day (user timezone) changes nothing. A later day adds a tend event; an earlier day moves the latest event. `null` does not erase history or mark the item never tended: it resets `lastTendedAt` to the newest event, or to `null` when the item has no events. The returned `lastTendedAt` is the newest event. |
| lastTendedOn | `YYYY-MM-DD` | no | Same correction as a calendar day in the user's saved timezone. Wins over `lastTendedAt` |
| archived | boolean | no | `true` archives; `false` restores |
| sharedWithEmail | email \| null | no | Existing Tend user's email to share with; `null` removes sharing. Omit it when sharing is unchanged. If the friend sends the owner's email, sharing stays as it is |

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ item: Item }` | Updated |
| 400 | `{ error: string }` | Validation failure |
| 404 | `{ error: string }` | Not found |
| 401 | `{ error: string }` | Not signed in |

---

### `DELETE /api/v1/items/:id?confirm=true`

Permanently delete an item and its tend history.

**Auth:** Session cookie (required)

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ ok: true }` | Deleted |
| 400 | `{ error: string }` | Missing `confirm=true` |
| 404 | `{ error: string }` | Not found |
| 401 | `{ error: string }` | Not signed in |

---

### `POST /api/v1/items/:id/tend`

Mark an item as tended. Appends a tend event. The returned `lastTendedAt` is the newest event in the item's history, including the one just added, so a backdated event does not rewind status. Either participant can mark a shared item as tended.

**Auth:** Session cookie (required)

**Request body**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| tendedAt | ISO datetime | no | Defaults to now |
| tendedOn | `YYYY-MM-DD` | no | Tended calendar day, read in the user's saved timezone. Today is stored as now. Wins over `tendedAt` |

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ item: Item, event: TendEvent }` | Tended |
| 404 | `{ error: string }` | Not found |
| 401 | `{ error: string }` | Not signed in |

---

### `DELETE /api/v1/items/:id/days/:date`

Remove every tend event logged on one calendar day in the signed-in user's
timezone, including events older than the `recentEvents` preview. The removal is
atomic: either all of the day's events go, or none do. Recomputes `lastTendedAt`
from the latest remaining event, or `null` if none remain. Either participant can
remove a day from a shared item. Repeating the request is safe; a day with
nothing logged returns `deletedEvents: 0`.

**Auth:** Session cookie (required)

**Path parameters**

| Field | Type | Description |
|-------|------|-------------|
| id | string (uuid) | Item id |
| date | `YYYY-MM-DD` | Day to clear, as listed in `regularity.tendedDates` |

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ item: Item, deletedEvents: number }` | Day cleared and item resynced |
| 400 | `{ error: string }` | Not a real calendar date |
| 404 | `{ error: string }` | Item not found |
| 401 | `{ error: string }` | Not signed in |

---

### `GET /api/v1/items/presets`

Starter suggestions from the domain catalog.

**Auth:** Session cookie (required)

**Responses**

| Status | Body | Description |
|--------|------|-------------|
| 200 | `{ presets: Preset[] }` | Preset list |
| 401 | `{ error: string }` | Not signed in |

---

### `Item`

| Field | Type | Description |
|-------|------|-------------|
| id | string (uuid) | Item id |
| name | string | Display name |
| type | `"must"` \| `"want"` | Reminder strictness |
| rhythmDays | integer | Target rhythm in days |
| lifeArea | string \| null | Optional life area |
| sharedWith | SharedUser \| null | Other participant for a shared Tend, from the current user's perspective |
| lastTendedAt | ISO datetime \| null | Last tended timestamp |
| status | `"fresh"` \| `"getting_stale"` \| `"needs_attention"` | Computed on read |
| daysSinceLastTended | integer \| null | Whole days since last tended |
| archivedAt | ISO datetime \| null | Archive timestamp |
| createdAt | ISO datetime | Created at |
| updatedAt | ISO datetime | Updated at |

### `SharedUser`

| Field | Type | Description |
|-------|------|-------------|
| id | string (uuid) | User id |
| displayName | string | Display name shown in shared Tend labels |
| email | string | Email used to edit sharing |

### `TendEvent`

| Field | Type | Description |
|-------|------|-------------|
| id | string (uuid) | Event id |
| itemId | string (uuid) | Parent item |
| tendedAt | ISO datetime | When the item was tended |
| createdAt | ISO datetime | Record created at |

### `Preset`

| Field | Type | Description |
|-------|------|-------------|
| name | string | Suggested item name |
| type | `"must"` \| `"want"` | Default type |
| rhythmDays | integer | Default rhythm |
| lifeArea | string | Default life area |
