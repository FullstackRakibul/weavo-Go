# MailRelay .NET Studio — Complete System, API, UI & Architecture Documentation

## 1. Project Purpose & Background

**MailRelay .NET Studio** is an enterprise Email Service API Workbench and downloadable **.NET 8 ASP.NET Core Web API + Worker** solution built for developer teams to send transactional emails, system notifications, compliance reports, and high-importance operational alerts over a centralized JSON REST API.

### Problem Solved
Legacy worker implementations (such as `hameemWorkerService` / `MailServiceTest.cs` using `System.Net.Mail.SmtpClient`) couple SMTP credentials directly inside individual background services, lack centralized sender masking, block threads on synchronous SMTP handshakes, and provide no unified API for external applications.

MailRelay solves this by providing:
1. **Centralized JSON REST API (`POST /api/v1/mail/send`)**: Any external application (.NET, Node.js, Python, Java, CI/CD pipelines, ERP services) can send email by posting a standard JSON payload with an `X-Api-Key` header.
2. **True Sender Masking (`noreply@domain.com`)**: Publicly displays a masked `From` identity (e.g., `"System Notifications" <noreply@hameemgroup.com>`) while authenticating against the underlying SMTP relay using a separate `Sender` envelope account (`smtp-relay@hameemgroup.com`), alongside configurable `Reply-To` routing and allowed-domain validation.
3. **Important Mail & Notification Triage**: Supports `Critical`, `High`, `Normal`, and `Low` priority levels mapped to RFC-compliant `X-Priority`, `Importance`, and `X-Mail-Category` headers (`Important`, `Notification`, `Compliance`, `Transactional`).
4. **Interactive Developer Console + Full .NET 8 Code Export**: Lets engineering teams test live JSON requests, inspect inbox rendering and RFC-5322 MIME headers, manage masking profiles/templates/API keys, and export the complete production-ready `.NET 8` + `MailKit` solution as a `.zip` archive.

---

## 2. System Architecture & File Structure

The workspace operates as a full-stack application combining an interactive **React + TypeScript** developer portal with an **Express API server** that mirrors the exact **.NET 8 Web API** contract, plus a complete bundled **.NET 8 C# codebase** ready for export.

### Repository Layout

| Path | Role |
| :--- | :--- |
| `server.ts` | Express backend server (port `3000`) implementing `/api/v1/*` endpoints, CORS, `X-Api-Key` auth, idempotency deduplication, XSS-safe template interpolation, RFC-5322 MIME generation, and Vite middleware/static serving. |
| `index.html` | HTML entry point loading `Plus Jakarta Sans`, `DM Sans`, and `JetBrains Mono` from Google Fonts and setting page metadata. |
| `metadata.json` | Application name, description, and capability declarations. |
| `package.json` | Runtime/dev dependencies (`react`, `express`, `lucide-react`, `jszip`, `tailwindcss`, `tsx`, `typescript`, `vite`) and scripts (`dev`, `start`, `build`, `lint`). |
| `src/main.tsx` | React 19 root mount entry point. |
| `src/index.css` | Tailwind CSS v4 import, `@theme` font variables (`--font-display`, `--font-sans`, `--font-mono`), base styles, and `.tabular-nums` helper. |
| `src/App.tsx` | Main application shell: responsive sidebar navigation, top breadcrumb/CTA bar, parallel workspace data loader, and section router. |
| `src/types/mail.ts` | Shared TypeScript interfaces and union types matching the .NET DTO contract (`MaskingProfile`, `MailTemplate`, `MailSendRequest`, `DeliveryLogEntry`, `ApiKeyEntry`, `MailPriority`, `MailCategory`, `DeliveryStatus`). |
| `src/data/dotnetProjectFiles.ts` | Complete source code for all 12 files of the exportable `.NET 8` (`MailRelay.Api`) solution, including `MailKitSmtpSender.cs`, `Program.cs`, and `HameemWorkerClientExample.cs`. |
| `src/utils/zipExport.ts` | Client-side `JSZip` packager generating `MailRelay.Net8.Solution.zip` with all `.NET 8` files and a `README.md` setup guide. |
| `src/components/WorkbenchView.tsx` | Tab 1: Live JSON Request / Visual Form API composer, endpoint bar, JSON Response viewer, Inbox Preview, MIME Header inspector, and multi-language client code generator. |
| `src/components/MaskingProfilesView.tsx` | Tab 2: Sender masking profile directory, creation form, deletion, and MailKit masking architecture notes. |
| `src/components/TemplatesView.tsx` | Tab 3: HTML notification template gallery, rendered/source toggle, variable inspector, and Workbench launcher. |
| `src/components/DeliveryLogsView.tsx` | Tab 4: Searchable, priority-filterable delivery audit table, MIME header inspector, and retry trigger. |
| `src/components/ApiKeysView.tsx` | Tab 5: Scoped developer team `X-Api-Key` issuance, masking, copy, and revocation table. |
| `src/components/DotNetExplorerView.tsx` | Tab 6: Folder-structured `.NET 8` solution code browser, per-file copy, and ZIP export trigger. |

---

## 3. Backend API & Request Pipeline (`server.ts`)

### Global Middleware
1. **CORS (`Access-Control-Allow-Origin: *`)**: Enabled on all `/api/*` routes for `GET`, `POST`, `DELETE`, and `OPTIONS`, allowing `Content-Type`, `X-Api-Key`, and `Authorization` headers so external applications can call the API cross-origin.
2. **JSON Body Parser**: `express.json({ limit: '5mb' })` to support Base64-encoded attachments.
3. **JSON Syntax Error Handler**: Catches malformed JSON payloads and returns a structured `400 Bad Request` JSON response (`Invalid JSON Payload`).

### REST Endpoints

| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Returns service health, runtime label, profile count, template count, and total dispatched messages. |
| `GET` | `/api/v1/profiles` | Public | Lists all configured sender masking profiles. |
| `POST` | `/api/v1/profiles` | Public | Validates and creates a new masking profile (`name`, `displayName`, `maskedAddress`, `replyTo`, `smtpAuthUser`, `defaultPriority`, `category`, `notes`). |
| `DELETE` | `/api/v1/profiles/:id` | Public | Deletes a custom masking profile (blocks deletion of the default profile). |
| `GET` | `/api/v1/templates` | Public | Returns built-in HTML notification templates and their variable schemas. |
| `GET` | `/api/v1/keys` | Public | Lists developer team API keys and usage counts. |
| `POST` | `/api/v1/keys` | Public | Generates a new `hm_live_<hex>` API key with specified `scopes`. |
| `DELETE` | `/api/v1/keys/:id` | Public | Revokes an API key (prevents deleting the final remaining active key). |
| `GET` | `/api/v1/logs` | Public | Returns delivery logs with optional `priority`, `category`, and `q` (search) query parameters. |
| `POST` | `/api/v1/logs/:id/retry` | Public | Increments `attemptCount`, resets status to `Delivered`, updates timestamp and latency. |
| `POST` | `/api/v1/mail/send` | `X-Api-Key` or `Bearer` | Primary email dispatch endpoint accepting `MailSendRequest` JSON. |

### `POST /api/v1/mail/send` Execution Flow
1. **Authentication**: Validates `X-Api-Key` (or `Authorization: Bearer <key>`) against active `apiKeys`. Returns `401 Unauthorized` (RFC 9110 ProblemDetails JSON) if missing or invalid.
2. **Recipient Validation**: Ensures `to` contains at least one valid email and validates all `cc` and `bcc` addresses (`400 Validation Failed`).
3. **Idempotency Deduplication**: If `idempotencyKey` matches a prior entry in `deliveryLogs`, immediately returns `200 OK` with `deduplicated: true` and the original delivery record.
4. **Masking Resolution**: Resolves `profileId` (falling back to the default profile), applies optional request-level overrides (`fromDisplayName`, `fromMaskedAddress`, `replyTo`), and validates `maskedAddress` (`400 Invalid Masking Address`).
5. **Template Interpolation / Body Resolution**: If `templateId` is provided, looks up the template (`404 Template Not Found` if unknown), substitutes `{{variable}}` placeholders with defaults/overrides, and escapes variable values via `escapeHtml()` to prevent HTML/XSS injection. Defaults `isHtml` to `true` if omitted.
6. **MIME Construction (`buildMimeMessage`)**:
   - Generates `<random.timestamp@domain>` `Message-ID`.
   - Sets `From: "<displayName>" <maskedAddress>` and `Sender: <smtpEnvelopeFrom>`.
   - Sets `X-Priority: 1 (Highest)` and `Importance: high` for `Critical`/`High`, `3 (Normal)`/`normal` for `Normal`, `5 (Lowest)`/`low` for `Low`.
   - Adds `X-Mail-Category` and `X-Masked-Identity: true`.
   - Sets `Content-Type: multipart/mixed` when attachments exist, or `text/html; charset=utf-8`.
7. **Queue / Delivery Response**:
   - When `queueAsync: true`, records status as `Queued`, transitions it to `Delivered` asynchronously after `900ms`, and returns **`202 Accepted`**.
   - When `queueAsync: false`, records status as `Delivered` immediately and returns **`200 OK`**.
   - Increments `requestCount` and updates `lastUsedAt` on the calling API key.

### Seeded Default Data
- **Masking Profiles**:
  - `prof_noreply` *(Default)*: `"System Notifications" <noreply@hameemgroup.com>` · Reply-To `helpdesk@hameemgroup.com`
  - `prof_important_ops`: `"IT Operations Alert" <alerts@hameemgroup.com>` · `Critical` / `Important`
  - `prof_compliance`: `"Compliance & Audit Desk" <compliance-noreply@hameemgroup.com>` · `High` / `Compliance`
  - `prof_security`: `"Security Verification" <security@domain.com>` · `High` / `Transactional`
- **Notification Templates**:
  - `tpl_ot_compliance`: OT Compliance Report (`unitName`, `otType`, `startDate`, `endDate`, `flaggedCount`) — upgraded responsive HTML replacement for `EmailTemplateBuilder.BuildOTComplianceEmail`.
  - `tpl_critical_incident`: Important Incident Alert (`serviceName`, `incidentTitle`, `environment`, `actionUrl`).
  - `tpl_dev_notification`: Developer Deployment Notice (`version`, `environment`, `author`, `notes`).
  - `tpl_security_otp`: Security Verification Code (`appName`, `otpCode`, `expiryMinutes`).
- **API Keys**:
  - `hameemWorkerService Prod` (`hm_live_9f82c1a4e7b03d5512a9`, scopes: `mail:send`, `mail:important`, `templates:read`)
  - `Helpdesk Alerting API` (`hm_live_3c44b8d109fa22e8710b`, scopes: `mail:send`, `mail:important`)

---

## 4. Target .NET 8 Production Architecture (`MailRelay.Api`)

The **.NET 8 Codebase** tab and **Download .NET Solution** action export a complete, compilable ASP.NET Core 8 solution (`MailRelay.Net8.Solution.zip`):

1. **`MailRelay.Api.csproj`**: Targets `net8.0` with `MailKit 4.9.0` (replacing legacy `System.Net.Mail.SmtpClient` for full RFC-5322 `From`/`Sender` masking), `Microsoft.Extensions.Caching.Memory 8.0.1`, and `Swashbuckle.AspNetCore 7.2.0`.
2. **`Program.cs`**: Registers strongly-typed options (`SmtpRelayOptions`, `MaskingProfileOptions`, `ApiClientKeyOptions`), `IMemoryCache`, `EmailTemplateEngine`, `MailKitSmtpSender`, a bounded `Channel<QueuedMailItem>` (`2,000` capacity), `QueuedMailBackgroundService`, fixed-window `RateLimiter` (`120` requests/min + `20` queued), `ExternalApiClients` CORS policy, Swagger/OpenAPI with `X-Api-Key` header auth, and `/health`.
3. **`Configuration/SmtpRelayOptions.cs`**: Separates `AuthUserName`/`AuthPassword` from `MaskingProfiles` and enforces `AllowedMaskingDomains`.
4. **`Models/MailSendRequest.cs`**: Strongly-typed DTOs with `DataAnnotations` (`[Required]`, `[MinLength(1)]`, `[EmailAddress]`) and `JsonStringEnumConverter` enums (`MailPriorityLevel`, `MailCategory`).
5. **`Services/MailKitSmtpSender.cs`**:
   - Resolves masking identity and verifies the masked domain against `AllowedMaskingDomains`.
   - Sets `message.From` to the masked identity and `message.Sender` to the SMTP relay account.
   - Applies `MessageImportance`, `XMessagePriority`, `X-Mail-Category`, and `X-Masked-Identity` headers.
   - Attaches decoded Base64 `MailAttachmentDto` files via `BodyBuilder`.
   - Executes `SmtpClient` (`MailKit.Net.Smtp`) with `SecureSocketOptions.StartTlsWhenAvailable` and exponential backoff retries (`2^attempt` seconds up to `MaxRetryAttempts`).
6. **`Services/QueuedMailBackgroundService.cs`**: Long-running `BackgroundService` draining `_channel.Reader.ReadAllAsync(stoppingToken)` so API calls return `202 Accepted` without waiting for SMTP sockets.
7. **`Services/EmailTemplateEngine.cs`**: XSS-safe (`WebUtility.HtmlEncode`) HTML template engine implementing `ot-compliance` and `critical-incident`.
8. **`Middleware/ApiKeyAuthMiddleware.cs`**: Constant-time API key verification using `CryptographicOperations.FixedTimeEquals` (excluding `/swagger` and `/health`) and storing `ApiClientName` in `HttpContext.Items`.
9. **`Controllers/MailController.cs`**: Exposes `GET /api/v1/mail/profiles` and `POST /api/v1/mail/send` with 24-hour `IMemoryCache` idempotency protection.
10. **`appsettings.json` & `Dockerfile`**: Complete relay configuration template and multi-stage `.NET 8` SDK-to-ASP.NET container image.
11. **`Migration/HameemWorkerClientExample.cs`**: Drop-in `MailRelayApiClient` showing how `hameemWorkerService` migrates from `MailServiceTest.cs` to HTTP JSON calls against `/api/v1/mail/send`.

---

## 5. Tabs, Views & Functional Breakdown

### Global Application Shell (`src/App.tsx`)
- **Left Sidebar (`256px` desktop / slide-over mobile drawer)**:
  - Wordmark header (`MailRelay .NET`).
  - 6 navigation tabs with live numeric counters on **Masking Profiles** and **Delivery Logs**.
  - Footer architecture summary (`Runtime: .NET 8 / MailKit`, `Queue: Channel<T>`, `Masking: RFC-5322 From`).
- **Top Bar (`60px`)**:
  - Left: Mobile menu toggle (below `lg`) + breadcrumb (`MailRelay Studio / <Active Tab>`).
  - Right: Primary action button **Download .NET Solution** (`downloadDotNetSolutionZip()`).
- **Data Lifecycle**: Loads profiles, templates, logs, and keys in parallel on mount (`fetchAllData`) with animated pulse skeleton placeholders during load and a retry banner if network requests fail.

---

### Tab 1: API Workbench (`src/components/WorkbenchView.tsx`)
Purpose: Interactive JSON API testing console, live email previewer, and client integration generator.

- **Live Endpoint Banner**: Displays `POST <origin>/api/v1/mail/send`, header hint (`Content-Type: application/json`, `X-Api-Key`), and **Copy Endpoint URL** button.
- **Left Panel — Request Builder**:
  - **Mode Switch**:
    - **JSON Request** *(default)*: Editable `application/json` payload textarea with live `JSON.parse` validation, **Format JSON** button, and 4 one-click presets:
      1. `noreply@domain.com` (basic masked notification)
      2. `Important Alert + CC` (`Critical` priority, `Important` category, synchronous `200 OK`)
      3. `OT Compliance Template` (with `templateVariables` and generated `idempotencyKey`)
      4. `Base64 Attachment` (with encoded `test_attachment.txt`)
    - **Visual Form**: Structured builder whose inputs automatically compile into clean JSON:
      - Masking Profile Preset dropdown + inline overrides for **Display Name**, **Masked Email**, and **Reply-To** (showing underlying `SMTP Auth` account).
      - **Priority** (`Critical`, `High`, `Normal`, `Low`) and **Category** (`Important`, `Notification`, `Compliance`, `Transactional`) segmented selectors.
      - **To**, **CC**, and **BCC** inputs (comma/semicolon/newline separated).
      - **Payload Content** toggle (`Custom Body` with HTML toggle vs `HTML Template` with live variable fields).
      - **Attachments** manager (**Add CSV** sample generator + native file input).
      - **Idempotency Key** input and **Async queue (202 Accepted)** checkbox.
  - **Header Auth Selector**: Choose any active `X-Api-Key` or `Simulate Invalid Key (Test 401 JSON Error)`.
  - **Primary Submit**: **Send JSON Request** / **Send via API** dispatches `POST /api/v1/mail/send`, records client-measured round-trip latency, switches the right panel to **JSON Response**, and pushes the resulting log entry into global state while refreshing API key request counts.
- **Right Panel — Live Inspector (4 Sub-Tabs)**:
  1. **JSON Response**: Displays exact HTTP status (`HTTP 200 OK`, `HTTP 202 Accepted`, or `4xx` error), latency in `ms`, and formatted JSON response body (or expected schema preview prior to sending).
  2. **Inbox Preview**: Real-time visual rendering of the active JSON/Visual payload showing a High/Critical importance alert strip, subject, masked `From`, `Reply-To`, `To`, `Cc`, HTML/plain body, and attachment chips.
  3. **MIME Headers**: Live RFC-5322 header preview demonstrating `From` vs `Sender` decoupling and priority headers.
  4. **External Clients**: Live-synced code snippets with one-click **Copy Code** across 4 languages:
     - `.NET C#` (`HttpClient` + raw string literal JSON)
     - `cURL`
     - `Fetch / JS`
     - `Python` (`requests.post`)

---

### Tab 2: Masking Profiles (`src/components/MaskingProfilesView.tsx`)
Purpose: Manage reusable `noreply@domain.com` sender identities and SMTP credential decoupling rules.

- **New Masking Profile Form**: Toggleable creation form validating Profile Name, Inbox Display Name, Masked From Email, Reply-To Email, SMTP Relay Account, Priority, Category, and Usage Notes (`POST /api/v1/profiles`).
- **Profiles Grid**: Displays each profile's metadata (`Category · Priority · Default Profile`), domain verification status, `From` / `Reply-To` / `SMTP Auth` mapping block, `profileId`, delete button (for non-default profiles via `DELETE /api/v1/profiles/:id`), and **Test in Workbench** (switches to API Workbench with that profile pre-selected).
- **Engineering Reference Card**: Explains why MailKit `From` + `Sender` separation and `AllowedMaskingDomains` prevent spoofing and Exchange/M365 rejection.

---

### Tab 3: Templates (`src/components/TemplatesView.tsx`)
Purpose: Inspect responsive HTML templates and launch them directly in the API Workbench.

- **Left Template List**: Lists all templates with category, default priority, variable count, and description.
- **Right Template Inspector**:
  - Displays `templateId` and `{{variable}}` schema.
  - **Rendered / HTML Source** segmented toggle to switch between live rendered HTML (with default values) and raw HTML markup.
  - **Use in Workbench** button switches to Tab 1 in Template mode with that template pre-selected.

---

### Tab 4: Delivery Logs (`src/components/DeliveryLogsView.tsx`)
Purpose: Audit every email sent through the API, filter by priority, inspect MIME headers, and retry deliveries.

- **Controls**: Live search input (`Search recipient, subject, or Message-ID`) and Priority segmented filter (`All`, `Critical`, `High`, `Normal`, `Low`).
- **Audit Table**: High-density tabular rows displaying `Status` (with semantic icon), `Subject & Masked From` (`maskedFrom → recipient`), `Priority`, and right-aligned monospace `Latency` (`ms`).
- **Detail Inspector**: Clicking any row displays the full subject, `Message-ID`, calling API key name, `Attempts` count, timestamp, attachments, full RFC-5322 MIME headers, and a **Retry** button (`POST /api/v1/logs/:id/retry`).

---

### Tab 5: API Keys (`src/components/ApiKeysView.tsx`)
Purpose: Issue and manage `X-Api-Key` credentials for internal microservices and developer teams.

- **Issue API Key Form**: Accepts `Service / App Name`, `Owning Team`, and `Allow Important / Critical Priority` scope toggle (`POST /api/v1/keys`).
- **Keys Table**: Shows service name, team owner, partially masked key (`hm_live_...••••••...`), granted scopes, tabular `Requests` counter, **Copy** button (copies full `X-Api-Key`), and **Revoke** icon button (`DELETE /api/v1/keys/:id`, disabled when only 1 key remains).

---

### Tab 6: .NET 8 Codebase (`src/components/DotNetExplorerView.tsx`)
Purpose: Browse, copy, and download the complete C# `.NET 8` implementation.

- **Solution Tree**: Organizes all 12 files by folder (`Root`, `Configuration`, `Models`, `Services`, `Middleware`, `Controllers`, `Config`, `Deploy`, `Migration`).
- **Code Viewer**: Displays file path, architectural summary, **Copy File** button, and syntax-styled monospace source block.
- **Download .NET Solution (.zip)**: Packages the entire `MailRelay.Api` folder and `README.md` via `JSZip`.

---

## 6. Full UI Design System

The UI follows an enterprise developer-console design system tailored for high-density technical workflows, clean legibility, and zero visual clutter.

### Typography (`index.html` & `src/index.css`)
- **Display / Headings (`--font-display`)**: `Plus Jakarta Sans` (`500`, `600`, `700`) — used for `h1`–`h4` headings and the `MailRelay .NET` brand mark.
- **Body / Controls (`--font-sans`)**: `DM Sans` (`400`–`700`) — used for navigation, descriptions, form labels, and table prose.
- **Code / Telemetry (`--font-mono`)**: `JetBrains Mono` (`400`, `500`, `600`) — used for JSON editors, MIME headers, `.NET` C# code viewers, email addresses, API keys, endpoints, and numeric metrics.
- **Tabular Alignment**: `.tabular-nums` (`font-variant-numeric: tabular-nums`) is enforced on latencies, request counts, timestamps, attachment sizes, and sidebar counters.

### Color Palette (60-30-10 Distribution)
- **60% Neutral Canvas**: Slate 50 (`#f8fafc`) page backdrop (`bg-slate-50`).
- **30% Structural Surfaces**: Crisp White (`#ffffff`) cards/panels/sidebar with subtle `1px` hairline borders (`border-slate-200`, `border-slate-100`), subdued surface fills (`bg-slate-50`, `bg-slate-100`), and high-contrast Slate 900 (`#0f172a`) code blocks for JSON/MIME/C#.
- **10% High-Intent & Semantic Accents**:
  - **Primary Actions / Active States**: Royal Blue (`bg-blue-600`, `hover:bg-blue-700`, `text-blue-700`, `bg-blue-50`) and Slate 900 (`bg-slate-900`) for primary workspace actions and active sidebar items.
  - **Success / Delivered / Verified**: Emerald (`text-emerald-700`, `bg-emerald-50`, `border-emerald-200`) paired with check icons.
  - **Critical / High Priority / Errors**: Red (`bg-red-600`, `text-red-700`, `bg-red-50`, `border-red-200`) paired with alert/shield icons.
  - **Queued / Pending**: Amber (`text-amber-700`) paired with clock icons.

### Layout, Spacing & Restraint Rules
- **Top Bar Contract**: Single-row `60px` (`h-15`) header with 2 zones (`Breadcrumb` on left, single `Download .NET Solution` CTA on right) and `whitespace-nowrap shrink-0` controls.
- **Single-Elevation Depth**: Flat surfaces separated by `1px` borders (`border-slate-200`) and whitespace (`gap-6`, `p-6`); no stacked shadows or nested bordered cards.
- **Zero-Pill Metadata Discipline**: Informational metadata (categories, priorities, scopes, statuses, counts) uses clean inline typography separated by `·` or icons rather than rounded pill badges.
- **Interactive Controls**: Segmented switches (`bg-slate-100 rounded-lg p-1`) use clear active white surfaces (`bg-white text-slate-900 shadow-xs`) for state toggles (`JSON Request | Visual Form`, `JSON Response | Inbox Preview | MIME Headers | External Clients`, `Rendered | HTML Source`).
- **Responsive Grid**: Desktop baseline targets `1440px` (`max-w-[1440px]`) with a `256px` fixed sidebar (`lg:w-64`), `12-column` split workbench (`xl:grid-cols-12`), and slide-over mobile navigation drawer below `lg`.

---

## 7. Running & Deploying

### Local Development (Interactive Studio + Express JSON API)
```bash
npm install
npm run dev
```
Runs the Express API and Vite React frontend on `http://localhost:3000`.

### Production Build
```bash
npm run build
npm run lint
npm start
```

### Exporting & Running the .NET 8 Service
1. Click **Download .NET Solution** in the top bar (or open **.NET 8 Codebase**).
2. Extract `MailRelay.Net8.Solution.zip`.
3. Configure `SmtpRelay` credentials in `appsettings.json` (or via `dotnet user-secrets`).
4. Run:
   ```bash
   dotnet restore
   dotnet run
   ```
5. Open `/swagger` to test endpoints or point external applications directly to `POST /api/v1/mail/send`.
