# Public API

This API is for token-authenticated automation (for example agents).

## Base URL and Versioning

- Current stable version: `/api/public/v1`

## Agent Quickstart

Use these rules exactly:

1. Send `Authorization: Bearer <API_TOKEN>` on every request.
2. Send JSON with `Content-Type: application/json` unless the endpoint specifies multipart.
3. Handle auth and throttle errors:
   - `401` -> `{"error":"Unauthorized"}`
   - `403` -> `{"error":"Forbidden"}`
   - `429` -> `{"error":"Too Many Requests"}` (check `Retry-After` header)
4. For checklist `content`, follow the checklist grammar section below.
5. For note `content`, use GitHub-flavored markdown.

## Authentication

- Header: `Authorization: Bearer <token>`
- Token format: `pat_<username>.<tokenId>.<secret>`
- Tokens are scoped. Missing scope returns `403`.
- Expired or revoked tokens return `401`.

## Token Expiry and Revocation

- API tokens default to expiring in 1 year from creation.
- Expired tokens are rejected with `401`.
- Revoked tokens are rejected with `401`.
- Successful requests update `lastUsedAtIso` and token `updatedAtIso`.

## Rate Limiting

- Limit: `120` requests per `60` seconds per token.
- On limit exceed:
  - Status: `429`
  - Header: `Retry-After: 60`

## Scopes

- `journals:upload-audio`
- `notes:create`
- `notes:read`
- `notes:list`
- `notes:update`
- `checklists:create`
- `checklists:read`
- `checklists:list`
- `checklists:update`
- `checklists:generate-share-link`

## Endpoint Behavior

- `POST` note/checklist creation is not idempotent. Journal audio upload deduplicates identical bytes for the same account and date.
- `PATCH` endpoints update `updatedAtIso` when a change is accepted.
- `500` can occur for unexpected server-side failures; treat as retryable with backoff.

## Endpoints

### Journal voice memos

`POST /api/public/v1/journals/audio` requires `journals:upload-audio`. It appends one M4A memo to the journal for the supplied local date, or creates the entry if absent. It does not transcribe the audio or change the journal text, ratings, or existing attachments. The recording can be up to 4,000,000 bytes.

For Apple Shortcuts:

1. Create a token at `/admin/api-tokens` with only the `journals:upload-audio` scope. Keep the token private and don't share a Shortcut containing it.
2. Add **Record Audio** (or use an M4A from Voice Memos). If needed, use **Encode Media → Audio Only** and provide the file as `Recording.m4a`.
3. Use **Current Date** and **Format Date** with the custom local format `yyyy-MM-dd` (Gregorian calendar).
4. In **Get Contents of URL**, use `https://app.seanwlawrence.com/api/public/v1/journals/audio?date=FORMATTED_DATE` (insert the **Formatted Date** variable), method **POST**, and the headers `Authorization: Bearer YOUR_API_TOKEN` and `Content-Type: audio/mp4`.
5. Set **Request Body** to **File**, and select the recorded M4A as the body. Keep a local copy before uploading if the recording matters. Clients that already use a multipart form can still send the `date` and `audio` form fields without a query parameter.
6. A successful response is `201` or `200` with `date`, `journalUrl` (relative to the app), and `alreadySaved`. A retry with the same file and original date does not add a duplicate while the attachment remains in the journal. For `409` or `503`, retry that same local file and date.

```bash
curl 'https://app.seanwlawrence.com/api/public/v1/journals/audio?date=2026-12-20' \
  -H 'Authorization: Bearer YOUR_API_TOKEN' \
  -H 'Content-Type: audio/mp4' \
  --data-binary '@Recording.m4a'
```

### Long journal recordings (up to 128 MB)

For files above 4,000,000 bytes, send the M4A directly to storage rather than through the application's small-file endpoint. Use the same `journals:upload-audio` API token for the first and third requests. The largest file is 128,000,000 bytes. The flow attaches audio only, not a transcript.

1. **Prepare**: `POST https://app.seanwlawrence.com/api/public/v1/journals/audio/prepare` with the bearer token and a JSON body `{"date":"2026-12-20","sizeBytes":20739442}`. Supply the original recording's exact byte count (number or digits-only string), not a rounded MB value. Returns `201` with `uploadId`, `uploadUrl`, `expiresIn` (600 seconds), and `uploadHeaders`. Start uploading within ten minutes; AWS temporary credentials can also expire. There are at most eight prepares per account in ten minutes; a `429` includes `Retry-After`.
2. **Upload**: `PUT` to the exact returned `uploadUrl`, with the actual file as the raw request body, not JSON or form data. Set `Content-Type: audio/mp4` and `If-None-Match: *`. The HTTP client should send the exact `Content-Length` automatically for the raw file. If the client requires you to supply it explicitly, use the prepared `uploadHeaders.Content-Length` value. **Do not send your app bearer token to this URL.** A successful storage response may have no body. Do not share the temporary URL.
3. **Finalize**: `POST https://app.seanwlawrence.com/api/public/v1/journals/audio/finalize` with the bearer token and JSON body `{"uploadId":"<uploadId from prepare>"}`. Returns `201` when attached, or `200` if that session already saved. Use the same upload ID to retry this step, even if the PUT URL has expired. A repeat PUT may return `412` if already uploaded; try finalizing that session rather than starting from scratch. The session and its completion receipt expire after 24 hours. A new session is not a deduplication key for a previous session.

**iPhone Shortcut:** Save the recording locally first and use the same saved File through all three calls. Use **Get Details of Files → File Size** as the exact count in bytes (if needed, format in Bytes and remove any grouping separators and unit label). Use **Current Date** and **Format Date** (`yyyy-MM-dd`) for `date`, and **Get Dictionary Value** to read the prepare response's `uploadUrl` and `uploadId`. In the middle **Get Contents of URL** action, use method **PUT**, Request Body **File**, and the two upload headers above. The first and last **Get Contents of URL** actions use method **POST** and Request Body **JSON**. Treat a successful finalize (not just PUT) as the signal the recording is in the journal. Keep the local file if anything fails.

An unfinished upload remains private and is not listed in the journal. Abandoned storage objects are not automatically deleted by this flow.

### Notes

- `GET /api/public/v1/notes` (`notes:list`)
- `POST /api/public/v1/notes` (`notes:create`)
  - body: `{ "name": string, "content": string }`
- `GET /api/public/v1/notes/{id}` (`notes:read`)
- `PATCH /api/public/v1/notes/{id}` (`notes:update`)
  - body: `{ "name"?: string, "content"?: string }`
  - at least one field required
  - body is GitHub-flavored Markdown format

### Checklists

- `GET /api/public/v1/checklists` (`checklists:list`)
- `POST /api/public/v1/checklists` (`checklists:create`)
  - body: `{ "name": string, "content": string }`
- `GET /api/public/v1/checklists/{id}` (`checklists:read`)
- `PATCH /api/public/v1/checklists/{id}` (`checklists:update`)
  - body: `{ "name"?: string, "content"?: string }`
  - at least one field required
- `POST /api/public/v1/checklists/{id}/share-links` (`checklists:generate-share-link`)
  - returns one share token/url
  - share link expires in 24h

## Checklist Content Grammar

Checklist `content` is parsed using newline/blank-line structure.

Rules:

1. A checklist is split into sections by blank lines (`\n\n`).
2. First line of each section is the section name.
3. Each following non-empty line is an item.
4. Item line syntax:
   - `--` prefix marks item as completed.
   - `( ... )` optional note.
   - `10m` or `2h` optional time estimate.

Examples:

```txt
Morning
Drink water
--Workout (legs) 45m

Work
Ship API docs 1h
--Review PR (token auth) 20m
```

Notes:

- Keep one note group per line for predictable parsing.
- Keep time estimate as a single token ending with `m` or `h`.

## cURL Examples

Create note:

```bash
curl -i -X POST 'http://localhost:3000/api/public/v1/notes' \
  -H 'Authorization: Bearer YOUR_API_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{"name":"Agent note","content":"Created by API"}'
```

Create checklist:

```bash
curl -i -X POST 'http://localhost:3000/api/public/v1/checklists' \
  -H 'Authorization: Bearer YOUR_API_TOKEN' \
  -H 'Content-Type: application/json' \
  --data-raw '{"name":"Agent checklist","content":"Today\nDraft plan\n--Ship v1 1h"}'
```

Generate share link:

```bash
curl -i -X POST 'http://localhost:3000/api/public/v1/checklists/CHECKLIST_UUID/share-links' \
  -H 'Authorization: Bearer YOUR_API_TOKEN'
```
