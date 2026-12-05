# End-to-end API flow (Swagger or Postman)

Prerequisites: PostgreSQL and Redis running, app started (`mvn spring-boot:run`).
Swagger UI: http://localhost:8080/swagger-ui.html (OpenAPI JSON: `/v3/api-docs`).

## All endpoints

Every endpoint except register, login and the Swagger/OpenAPI paths needs `Authorization: Bearer <token>`.
"Min role" is the lowest workspace role that may call it (VIEWER < EDITOR < OWNER). A person who is not a member of the
workspace gets **404** (not 403), so the existence of a workspace is never revealed.

| # | Method | Path | Min role | Success | Purpose |
|---|---|---|---|---|---|
| 1 | POST | `/api/auth/register` | public | 201 | Create an account, returns `token` and `user` |
| 2 | POST | `/api/auth/login` | public | 200 | Sign in, returns `token` and `user` |
| 3 | GET | `/api/auth/me` | any user | 200 | Current user |
| 4 | POST | `/api/workspaces` | any user | 201 | Create a workspace (you become OWNER) |
| 5 | GET | `/api/workspaces` | any user | 200 | Workspaces you belong to, with your role |
| 6 | GET | `/api/workspaces/{ws}` | VIEWER | 200 | One workspace |
| 7 | PUT | `/api/workspaces/{ws}` | OWNER | 200 | Rename |
| 8 | DELETE | `/api/workspaces/{ws}` | OWNER | 204 | Delete with everything in it |
| 9 | GET | `/api/workspaces/{ws}/members` | VIEWER | 200 | List members (`userId`, `email`, `fullName`, `role`) |
| 10 | POST | `/api/workspaces/{ws}/members` | OWNER | 201 | Add a member by email, role `EDITOR` or `VIEWER` |
| 11 | DELETE | `/api/workspaces/{ws}/members/{userId}` | OWNER | 204 | Remove a member (the owner cannot be removed) |
| 12 | POST | `/api/workspaces/{ws}/sales` | EDITOR | 201 | Add up to 1000 sales records at once |
| 13 | POST | `/api/workspaces/{ws}/sales/imports` | EDITOR | 200 | Start (or resume) a batched import |
| 14 | PUT | `/api/workspaces/{ws}/sales/imports/{importId}/batches/{n}` | EDITOR | 200 | Send batch number `n` (starts at 0) |
| 15 | POST | `/api/workspaces/{ws}/metrics/query` | VIEWER | 200 | Run a live aggregation (cached) |
| 16 | POST | `/api/workspaces/{ws}/dashboards` | EDITOR | 201 | Create a dashboard |
| 17 | GET | `/api/workspaces/{ws}/dashboards` | VIEWER | 200 | List dashboards |
| 18 | GET | `/api/workspaces/{ws}/dashboards/{dash}` | VIEWER | 200 | One dashboard |
| 19 | PUT | `/api/workspaces/{ws}/dashboards/{dash}` | EDITOR | 200 | Rename or change description |
| 20 | DELETE | `/api/workspaces/{ws}/dashboards/{dash}` | EDITOR | 204 | Delete with its widgets |
| 21 | GET | `/api/workspaces/{ws}/dashboards/{dash}/export` | VIEWER | 200 | Excel file (`dateFrom`, `dateTo` optional) |
| 22 | POST | `.../dashboards/{dash}/widgets` | EDITOR | 201 | Create a widget |
| 23 | GET | `.../dashboards/{dash}/widgets` | VIEWER | 200 | List widgets in display order |
| 24 | GET | `.../dashboards/{dash}/widgets/{widget}/data` | VIEWER | 200 | The numbers a widget draws (cached) |
| 25 | PUT | `.../dashboards/{dash}/widgets/{widget}` | EDITOR | 200 | Update a widget |
| 26 | PUT | `.../dashboards/{dash}/widgets/order` | EDITOR | 204 | Save a new widget order |
| 27 | DELETE | `.../dashboards/{dash}/widgets/{widget}` | EDITOR | 204 | Delete a widget |

Values you can use in requests:

| Field | Allowed values |
|---|---|
| `metricField` | `AMOUNT`, `QUANTITY` |
| `aggregationType` | `SUM`, `COUNT`, `AVG`, `MIN`, `MAX` |
| `groupBy` / `groupByField` (optional) | `REGION`, `PRODUCT`, `SALE_DATE` |
| `chartType` | `BAR`, `LINE`, `PIE`, `AREA`, `KPI` |
| member `role` | `EDITOR`, `VIEWER` |

Error body for every failure: `{ timestamp, status, error, message, path, fieldErrors? }`.

## Option A: Postman (fastest)

1. Import `docs/dashboard-builder.postman_collection.json`.
2. Open the collection, click **Run**, keep the default order, click **Run Axlero Dashboard Builder**.
3. Every request has assertions (green = pass). Variables such as `token`, `workspaceId`, `dashboardId`, `widgetId`
   are saved automatically, so you can also run requests one by one from folder 1 downward.
4. Folder 9 (cleanup) deletes what you created. Skip it if you want to look at the data in PostgreSQL / Redis.

> The Postman collection must contain requests 11, 14, 21 and 26 (remove member, import batches, export, reorder) to
> match this file. If your collection was made before those existed, add them or follow Option B for those steps.

## Option B: Swagger UI

Open http://localhost:8080/swagger-ui.html. Do the steps in order and copy ids from each response into the next.

### 1. Register, then authorise
`POST /api/auth/register`
```json
{ "email": "olivia@example.com", "password": "Passw0rd!23", "fullName": "Olivia Owner" }
```
Copy the `token` from the response. Click **Authorize** (top right), paste the token (no "Bearer " prefix), Authorize.
From now on Swagger sends it on every call. (`POST /api/auth/login` gives a fresh token later.)

Check it works: `GET /api/auth/me` returns your user.

### 2. Create a workspace
`POST /api/workspaces`
```json
{ "name": "Acme Sales" }
```
Copy `id` as **workspaceId**. You are its OWNER.

Then check: `GET /api/workspaces` lists it, `GET /api/workspaces/{workspaceId}` returns it with `"role": "OWNER"`.
Rename it with `PUT /api/workspaces/{workspaceId}` and `{ "name": "Acme Sales EU" }` (200).

### 3. Create a dashboard
`POST /api/workspaces/{workspaceId}/dashboards`
```json
{ "name": "Q1 Sales Overview", "description": "Revenue by region and totals" }
```
Copy `id` as **dashboardId**. `GET .../dashboards` lists it. `PUT .../dashboards/{dashboardId}` with a new `name`
returns 200 with the change.

### 4. Import sales data (otherwise widgets have nothing to show)

**4a. Direct (small data sets)** `POST /api/workspaces/{workspaceId}/sales`
```json
{
  "records": [
    { "region": "North", "product": "Widget", "amount": 100.00, "quantity": 2, "saleDate": "2026-01-10" },
    { "region": "North", "product": "Gadget", "amount": 50.00,  "quantity": 1, "saleDate": "2026-01-15" },
    { "region": "South", "product": "Widget", "amount": 200.00, "quantity": 4, "saleDate": "2026-02-01" },
    { "region": "South", "product": "Gadget", "amount": 75.50,  "quantity": 3, "saleDate": "2026-02-10" },
    { "region": "East",  "product": "Widget", "amount": 120.00, "quantity": 2, "saleDate": "2026-03-05" },
    { "region": "East",  "product": "Gadget", "amount": 60.00,  "quantity": 1, "saleDate": "2026-03-18" }
  ]
}
```
Expect `{ "created": 6 }`.

**4b. Batched and resumable (what the website uses)**

1. `POST /api/workspaces/{workspaceId}/sales/imports`. `contentHash` is any 64-character lowercase hex string
   (in a terminal: `echo -n "my-file-v1" | sha256sum`).
```json
{ "contentHash": "<64 hex characters>", "fileName": "q2.csv", "totalRecords": 1, "totalBatches": 1 }
```
   Copy `id` as **importId**. `receivedBatches` is `0`, which is the number of the next batch to send.
2. `PUT /api/workspaces/{workspaceId}/sales/imports/{importId}/batches/0`
```json
{ "records": [ { "region": "West", "product": "Widget", "amount": 80.00, "quantity": 1, "saleDate": "2026-04-02" } ] }
```
   Expect `"status": "COMPLETED"`.
3. Repeat step 1 with the same `contentHash`: **409** "already imported". Sending batch `3` of a one-batch import: **400**.

The numbers in the next steps assume only the 6 records from 4a. If you also ran 4b, West 80 appears as a fourth region.

### 5. Try a live metric query
`POST /api/workspaces/{workspaceId}/metrics/query`
```json
{ "metricField": "AMOUNT", "aggregationType": "SUM", "groupBy": "REGION" }
```
Expect East 180, North 150, South 275.5.

More to try: `COUNT` by `PRODUCT` (Gadget 3, Widget 3); `AVG` of `QUANTITY` with no `groupBy` (one point, `Total`);
add `"dateFrom": "2026-02-01", "dateTo": "2026-02-28"` to see only February.

### 6. Create widgets
`POST /api/workspaces/{workspaceId}/dashboards/{dashboardId}/widgets`
```json
{ "title": "Revenue by region", "metricField": "AMOUNT", "aggregationType": "SUM",
  "groupByField": "REGION", "chartType": "BAR", "displayOrder": 0 }
```
```json
{ "title": "Total sales", "metricField": "AMOUNT", "aggregationType": "COUNT",
  "chartType": "KPI", "displayOrder": 1 }
```
Copy the first widget's `id` as **widgetId** and the second as **widget2Id**.
`GET .../widgets` lists them ordered by `displayOrder`.

### 7. Get the numbers a widget should draw
`GET /api/workspaces/{workspaceId}/dashboards/{dashboardId}/widgets/{widgetId}/data`

Call it twice. The first call logs "Metric query executed" in the app console (cache miss). The second does not (served from Redis).

Optional Redis proof (in a terminal):
```
redis-cli KEYS "metrics*"        # at least one key
redis-cli TTL "<a key from above>"  # 300 or less (seconds)
```
Then add one more record with `POST .../sales` and call `/data` again: the numbers change straight away and the log line
returns, because importing clears the cache.

### 8. Update, reorder and delete widgets
1. **Update:** `PUT .../widgets/{widget2Id}` with
```json
{ "title": "Number of sales", "metricField": "AMOUNT", "aggregationType": "COUNT",
  "chartType": "KPI", "displayOrder": 1 }
```
   Expect 200 with the new title.
2. **Reorder:** `PUT .../widgets/order` with every widget id once, in the new order:
```json
{ "widgetIds": [ "<widget2Id>", "<widgetId>" ] }
```
   Expect **204**. `GET .../widgets` now lists the KPI first. Sending only one id, or the same id twice, returns **400**.
3. **Delete:** done in step 11 (cleanup).

### 9. Export to Excel
`GET /api/workspaces/{workspaceId}/dashboards/{dashboardId}/export`

In Swagger click **Download file**. In a terminal:
```
curl -H "Authorization: Bearer <token>" -o export.xlsx \
  "http://localhost:8080/api/workspaces/<workspaceId>/dashboards/<dashboardId>/export?dateFrom=2026-02-01&dateTo=2026-03-31"
```
Expect 200 and a valid `.xlsx`: a **Dashboard Info** sheet plus one sheet per widget (with the date filter, only
February and March data). `dateFrom` after `dateTo` returns **400**.

### 10. Teams and roles
1. Register a second user, e.g. `victor@example.com`.
2. As the owner: `POST /api/workspaces/{workspaceId}/members` with `{ "email": "victor@example.com", "role": "VIEWER" }` (201).
   `GET .../members` now lists two people; copy Victor's `userId`.
3. Click **Authorize**, log out, paste Victor's token.
4. `GET /api/workspaces/{workspaceId}/dashboards` works (200), and so do `/data` and the export.
   `POST /api/workspaces/{workspaceId}/dashboards`, widget changes, `PUT .../widgets/order` and `POST .../sales`
   are all refused (**403**: viewers cannot edit). `POST .../members` is also **403** (owner only).
5. Register a third user who is **not** a member: every call to that workspace returns **404**, not 403.
6. As the owner again: `DELETE /api/workspaces/{workspaceId}/members/{victorUserId}` returns **204**. Victor's next call to
   the workspace returns **404**. Removing the owner's own `userId` returns **400**.

### 11. Cleanup (also tests every delete)
1. `DELETE .../widgets/{widgetId}` and `.../widgets/{widget2Id}`: 204 each.
2. `DELETE /api/workspaces/{workspaceId}/dashboards/{dashboardId}`: 204. A following `GET` of it returns 404.
3. `DELETE /api/workspaces/{workspaceId}`: 204. A following `GET` of it returns 404.

### 12. Things that should fail
| Try | Expect |
|---|---|
| Any call with no token | 401 |
| Wrong password on login | 401 |
| Register with a password shorter than 8 characters | 400 with `fieldErrors` |
| Register the same email twice | 409 |
| Create workspace with `"name": ""` | 400 with `fieldErrors` |
| Add a member whose email has no account | 404 |
| Add the same member twice | 409 |
| Add a member with `"role": "OWNER"` | 400 |
| Sales record with `"amount": -5` or `"quantity": 0` or a bad date | 400 |
| Sales request with an empty `records` list | 400 |
| Import started again with the same `contentHash` | 409 |
| Metric query with `"groupBy": "region; DROP TABLE sales_records;--"` | 400 |
| Metric query with `"metricField": "password"` | 400 |
| Metric query with `"aggregationType": "MEDIAN"` | 400 |
| `dateFrom` after `dateTo` (query or export) | 400 |
| Widget with `"chartType": "DONUT"` | 400 |
| Malformed JSON body | 400 |
| A workspace id that is not a UUID | 400 |
| A valid UUID that does not exist | 404 |
| Viewer creating, editing or deleting anything | 403 |
| Non-member touching a workspace | 404 |
| Wrong HTTP method on a path (for example `DELETE /api/auth/login`) | 405 |

## Checklist

- [ ] Auth: register, login, `/me`, 401, 409
- [ ] Workspaces: create, list, get, rename, delete
- [ ] Members: add, list, duplicate, unknown email, remove, owner protected
- [ ] Sales: direct import, batched import, duplicate blocked, validation errors
- [ ] Metrics: correct sums, empty result is 0, injection rejected
- [ ] Cache: miss then hit, Redis key with TTL, cleared after an import
- [ ] Dashboards: create, list, get, update, delete
- [ ] Widgets: create, list, data, update, reorder (204), delete
- [ ] Excel export: valid file, date range, bad range 400
- [ ] Roles: viewer 403 on writes, outsider 404, no token 401