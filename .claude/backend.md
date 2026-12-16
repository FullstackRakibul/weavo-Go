# Calcifer Backend Reference

> The .NET API behind WeavoGo. Source: `backend/v1/`. Verified against the code on 2026-12-14.
> Read this before touching `backend/` or wiring an Angular service to an endpoint.

| Key | Value |
|-----|-------|
| Framework | ASP.NET Core, `net8.0`, nullable + implicit usings on |
| Data | EF Core 8 + SQL Server, ASP.NET Identity |
| Auth | JWT bearer (HMAC-SHA256) + custom RBAC |
| Root namespace | `Calcifer.Api` |
| Base path | `/api/v1` |
| Local URL | `http://localhost:5042` (Swagger at `/swagger`) |
| Production URL | `https://api.hameemgroup.com:9090/api/v1` (IIS, out-of-process) |

---

## Safety Rules

1. **Never print, copy or commit values from `appsettings*.json`.** They contain real connection strings and JWT secrets. Use `appsettings.Example.json` for the shape.
2. **Starting the API changes the database.** `DatabaseInitializer.SeedAsync` runs `MigrateAsync()` plus seeding on every startup, against whatever `CalciferDBContext` points to. Check the target before `dotnet run`.
3. **`CoreERPContext` is read-only.** It maps existing ERP views (`vw_*`). Never add migrations or writes for it.
4. Do not edit or index `bin/`, `obj/`, `.vs/` or `logs/`.

---

## Commands

Run from the repo root:

```bash
dotnet build backend/v1/Calcifer.Api.csproj
dotnet run --project backend/v1/Calcifer.Api.csproj        # applies migrations and seeds, see above

# Two DbContexts exist, so --context is required
dotnet ef migrations add <Name> --project backend/v1/Calcifer.Api.csproj --context CalciferAppDbContext
```

There is no test project. To use the local API from Angular, set `apiUrl` in `src/environment.ts` to `http://localhost:5042/api`; `http://localhost:4200` is already an allowed CORS origin in development.

---

## Folder Map (`backend/v1/`)

| Path | Contents |
|------|----------|
| `Program.cs` | Startup, middleware order, CORS, Swagger |
| `DependencyContainer/DependencyInversion.cs` | **All DI registrations**, Identity, JWT, policies |
| `Middleware/MiddlewareDependencyInversion.cs` | **All minimal API route groups are mapped here** |
| `Middleware/RequestLoggingMiddleware.cs` | Logs each request, sets `X-Correlation-Id` |
| `Features/<Name>/` | Feature slices. `Employees/` is the template to copy |
| `Shared/Repositories/` | `IRepository<T>`, `RepositoryBase<T>` |
| `Rbac/` | RBAC entities, services, seeds, administration API |
| `AuthHandler/` | Identity API, auth/RBAC/license filters, JWT settings |
| `Services/`, `Interface/` | Older layer-based services (auth, employee directory, licensing) |
| `MinimalApis/` | Older endpoint files (directory, public, common status) |
| `DbContexts/` | `CalciferAppDbContext`, DTOs, auth/licensing models |
| `DbContexts/ScaffoldModels/` | `CoreERPContext` and its views |
| `Infrastructure/` | `DatabaseInitializer`, `AuditSaveChangesInterceptor` |
| `Helper/` | Caching, log writer/reader, response envelope, employee ID generator |

---

## Request Pipeline

```
StaticFiles → Routing → CORS → Authentication → RequestLogging → Authorization
  → Controllers   (RbacAuthorizationFilter reads [RequirePermission])
  → Minimal APIs  (AuthorizationFilter on the group, then .RequireRbac per endpoint)
  → Fallback 404 JSON
```

### Response envelope

```json
{ "status": true, "message": "Employees retrieved", "data": {} }
```

- Paged `data`: `{ items, totalCount, page, pageSize, totalPages }`.
- Auth failures add `errorCode`: `AUTH_REQUIRED` or `INVALID_TOKEN` (401), `PERMISSION_DENIED` (403, plus `required`).
- Angular's `HttpService` unwraps `data` and throws when `status` is false.
- Two `ApiResponseDto<T>` types exist: `Helper.ApiResponse` (class, `Ok`/`Fail`) and `Rbac.DTOs` (record, used through `ApiResponse.Success`/`Error`). New features follow `Features/Employees` and use the `Rbac.DTOs` one. Importing both namespaces makes the name ambiguous.

---

## RBAC

Permission key: `Module:Resource:Action`, for example `HCM:Employee:Read`. Wildcards: `Module:*:*` and `*:*:*`.

- **Modules, actions, roles** are constants in `Rbac/Enums/Rbacenums.cs`. Use them rather than string literals.
- **Actions:** Create, Read, Update, Delete, Export. Export is defined but not seeded.
- **Roles:** `SUPERADMIN`, `HR_MANAGER`, `PRODUCTION_MANAGER`, `STORE_MANAGER`, `EMPLOYEE`, `VIEWER`.
- **Sources of permission:** role permissions, unit roles (user + role + org unit), direct user permissions.
- **The JWT wins.** Permissions are embedded as `perms` claims at login, and the database is only checked when the token has none. Permission changes therefore apply after the user logs in again.
- **Self scope is not a permission.** `EMPLOYEE` has `HCM:Employee:Read`; handlers must limit the result to the user's own record. See `EmployeeController.GetAll`.
- New resources go in `ModuleResources` in `Rbac/Seeds/Rbacpermissionseeder.cs`, or nobody can be granted them.

JWT claims: `sub`, `email`, `jti`, `name`, `emp_id`, role, `unit_role` (`Unit:Role`), `perms`.

### Module IDs differ between frontend and backend

| Angular `ModuleId` | Backend `RbacModule` |
|---|---|
| `hcm` | `HCM` |
| `sample_development` | `SampleDev` |
| `supply_chain` | `SupplyChain` |
| `ie` | `IE` |
| `sales` | `Commercial` |
| `mis` | `MIS` |
| `office_docs` | `OfficeDocs` |
| all others | same word in PascalCase |

---

## Endpoints

All paths are under `/api/v1`.

### Auth and roles

| Method | Path | Access |
|--------|------|--------|
| POST | `/auth/login` | Open. Email or employee ID. Bad credentials return 400, not 401 |
| POST | `/auth/register` | Open |
| GET | `/auth/me` | Signed in |
| POST | `/auth/change-password` | Signed in |
| GET, POST | `/roles` | SuperAdmin |
| DELETE | `/roles/{roleId}` | SuperAdmin |
| POST | `/roles/assign`, `/roles/remove` | SuperAdmin |
| GET | `/roles/user/{userId}` | SuperAdmin |

Older controllers also exist at `/Controllers/Auth/{register,login,logout}` and `/Role/{create,assign}`. Prefer the minimal APIs above.

### Employees

| Method | Path | Access | Source |
|--------|------|--------|--------|
| GET | `/employees/view-directory` | Signed in, no RBAC check | CoreERP views. Used by the Employees page |
| GET, POST | `/hcm/employees` | `HCM:Employee:*` | Calcifer DB (minimal API) |
| GET, PUT, DELETE | `/hcm/employees/{id:int}` | `HCM:Employee:*` | Calcifer DB (minimal API) |
| same CRUD | `/employees` | `HCM:Employee:*` | Calcifer DB (controller version of the sample) |

Directory filters, combined with AND: `empCode`, `name`, `phone`, `pabx`, `email`, plus `page` and `pageSize` (default 50, max 500).

### Administration: `/rbac/administration`

Each endpoint requires `Administration:<Resource>:<Action>`.

| Area | Paths |
|------|-------|
| Overview | `GET /overview/stats` |
| Permissions | `GET /permissions`, `GET /permissions/{id}` |
| Roles | `GET, POST /roles` · `GET, PUT, DELETE /roles/{id}` |
| Role permissions | `GET, POST, PUT /roles/{roleId}/permissions` (PUT is a bulk sync) · `DELETE .../{permId}` |
| Users | `GET, POST /users` · `GET, PUT, DELETE /users/{id}` |
| Unit roles | `GET, POST /users/{userId}/unit-roles` · `POST .../unit-roles/revoke` |
| Direct permissions | `GET, POST /users/{userId}/direct-permissions` · `DELETE .../{permId}` |
| Effective permissions | `GET /users/{userId}/permissions` |
| Org units | `GET, POST /org-units` · `GET /org-units/tree` · `GET, PUT, DELETE /org-units/{id}` |
| Audit logs | `GET /audit-logs`, `GET /audit-logs/export` |
| Text logs | `GET /logs`, `/logs/files`, `/logs/{date}/{userId}`, `/logs/download` |
| Sessions | `GET /sessions` · `POST /sessions/{sessionId}/revoke` · `POST /sessions/revoke-all` |
| System status | `GET /system-status` |

### Mail Console: `/api/v1/mail`

Source: `Features/MailConsole/`. Mapped outside the shared `/api/v1` group, and answers with `{ statusCode, message, data }`, not `ApiResponseDto`. The full reference is added when the feature is finished.

- **Admin** `/api/v1/mail/admin/*`: WeavoGo login plus `Administration:MailConsole:<action>`.
- **Client** `POST /api/v1/mail/session`: `X-Client-Id` + `X-Client-Token` give a session secret and a mail JWT. Send and status come later.
- **Client** `POST /api/v1/mail/session/close`: `X-Client-Id`, `X-Client-Secret` and `Authorization: Bearer`. It checks client, JWT and secret, then sets `EndedAt` and returns 200 with `data: null`. A session that is already closed also returns 200. Only that session is closed. Mail already queued is still sent; to read its status later, the app opens a new session.
- **Closed sessions**: send and status with the JWT of a closed session return `401 session_closed`. That covers closing by the app and ending by an admin (end-sessions).
- **Mail JWT**: HS256, signed with the **profile's** issuer and JWT secret. `kid` = profile name, `aud` = `mail-api`, `sub` = client ID, plus `profile`, `sid`, `iat`, `exp`, `jti`. The key is chosen by `kid` only; a missing or unknown `kid` is `jwt_invalid`, and other profiles' keys are never tried. Inbound claim mapping is off, so `sub` keeps its name. `jwt_expired` is returned only when the signature, issuer and audience are valid. Clock skew is 30 s.
- **Changing a profile's JWT secret or issuer makes all its running JWTs invalid at once.** This is intended. Every check uses the current values, so those JWTs fail with `jwt_invalid` before the session is looked at. Saving also ends that profile's sessions. Clients must start a new session. Removing a profile has the same effect.
- Rotating a client token stops only new sessions. Disabling or revoking a client ends its sessions. Removing a profile from a client keeps its sessions, but each send returns `403 profile_not_allowed`.

### Other

- `GET /common-status`, `GET /common-status/{id}`: signed in. Writes: SuperAdmin.
- `GET /public`: signed in, despite the name.
- `/finance/payroll`: example backed by `StubPayrollService`, not real data.
- `GET /welcome`: health-style greeting.

### Written but not mapped

`MapLicenseApis()` (`/license/*`) and `MapEmployeeDirectoryApis()` (`/employees/directory`) are never called from `MiddlewareDependencyInversion`, so both return 404.

---

## Frontend Contract Gaps

These paths are in `api-endpoints.const.ts` but have **no backend implementation**. Build the endpoint before wiring a page to them.

- `/auth/logout`, `/auth/refresh`, `/auth/forgot-password`, `/auth/reset-password`
- `/hcm/attendance`, `/hcm/leave`, `/hcm/payroll`, `/hcm/performance`
- Everything under `/production`, `/inventory`, `/quality`, `/merchandising`, `/reports`

Employee IDs are `int` in the backend, while the frontend endpoint helpers type them as `string`.

The AI backend (`aiApiUrl`) and the FTP file server (`ftpApiBaseUrl`) are separate services. Neither is in this folder.

---

## Cross-Cutting Services

| Service | What it does | Usage |
|---------|--------------|-------|
| `AuditSaveChangesInterceptor` | Fills audit fields and writes `AuditLogs` on every save | Automatic. Never set `CreatedBy`, `UpdatedAt` etc. by hand |
| `RepositoryBase.Remove` | Soft-deletes entities that inherit `AuditBase` | Add a `HasQueryFilter(e => !e.IsDeleted)` for each new entity |
| `ICacheService` | Redis or in-memory, set by `CacheSettings:Provider` | `GetOrCreateAsync("employee:{id}", ...)`; call `RemoveAsync` after writes |
| `ILogWriter` | Text logs in `logs/{yyyy-MM-dd}/{userId}.txt` | `LogActionAsync`, `LogValidationAsync`, `LogErrorAsync` |

---

## Adding a Feature

Copy `Features/Employees/`, which holds the full slice: entity, DTOs, repository, service, endpoints.

1. Create `Features/<Name>/` with an entity that inherits `AuditBase`.
2. Add the `DbSet`, indexes and soft-delete query filter to `CalciferAppDbContext`.
3. Add the repository (`RepositoryBase<T>`) and the service. Return DTOs, never entities.
4. Register both in `DependencyInversion.cs` under "Features".
5. Add `Map<Name>Apis(this RouteGroupBuilder api)` with `.RequireRbac(...)` on **every** endpoint, then call it in `MiddlewareDependencyInversion.cs`.
6. Add any new resource to `Rbacpermissionseeder.cs`.
7. Create a migration with `--context CalciferAppDbContext`.
8. Add the path to `api-endpoints.const.ts` and update this file.

The sample exposes both a controller and minimal API endpoints. For new features use minimal APIs only.
