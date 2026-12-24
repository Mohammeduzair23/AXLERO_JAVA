# Axlero Dashboard Builder

> A full-stack, multi-tenant dashboard platform for importing sales data, defining dynamic widgets, visualizing metrics, and exporting reports.

**Axlero Dashboard Builder** combines a Spring Boot REST API with a React/Vite client. It supports workspace-based access control, role-based permissions, dynamic JPA Criteria aggregations, Redis caching, CSV sales imports, and Excel reporting.

<p>
  <img src="https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white" alt="Java 17">
  <img src="https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F?logo=springboot&logoColor=white" alt="Spring Boot 3.5">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=0A0A0A" alt="React 18">
  <img src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" alt="Vite 5">
  <img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Redis-Cache-DC382D?logo=redis&logoColor=white" alt="Redis">
</p>

---

## Preview

| Workspace hierarchy | Dashboard builder |
|---|---|
| ![Workspace hierarchy](docs/Screenshot%202026-12-05%20183303.png) | ![Application architecture](docs/Screenshot%202026-12-05%20182800.png) |

---

## Key Features

- **Multi-tenant workspaces** with isolated dashboards, widgets, members, and sales records
- **Role-based access** for `OWNER`, `EDITOR`, and `VIEWER`
- **JWT authentication** with protected API routes and frontend route guards
- **Dynamic metric engine** supporting sum, count, average, minimum, and maximum
- **Multiple chart types**: bar, line, pie, area, and KPI
- **Sales imports** using direct batch or resumable chunk workflows
- **Redis-backed metric caching** with automatic cache eviction after imports
- **Excel exports** organized as one worksheet per widget
- **Responsive React UI** with validation, toast notifications, and loading states
- **Consistent API errors** with field-level validation details

---

## Technology Stack

| Area | Technologies |
|---|---|
| Backend | Java 17, Spring Boot 3.5, Spring Security, Spring Data JPA, Hibernate |
| Data | PostgreSQL, Redis |
| API | REST, JWT, Bean Validation, Springdoc OpenAPI |
| Frontend | React 18, Vite, React Router, Axios, Recharts |
| Reporting | Apache POI |
| Testing | JUnit 5, Spring Test, Mockito, Spring Security Test |

---

## System Overview

```text
React / Vite
    |
    | HTTP + Bearer JWT
    v
Spring MVC Controllers
    |
    v
Service and Authorization Layer
    |
    v
Spring Data JPA Repositories
    |
    +--> PostgreSQL
    |
    +--> Redis (metric cache)
```

The backend follows a layered architecture:

| Package | Responsibility |
|---|---|
| `controllers` | HTTP routing, request validation, and response mapping |
| `services` | Business rules, transactions, imports, caching, and authorization |
| `repositories` | Spring Data persistence interfaces |
| `entities` | JPA domain model |
| `dto/request` | Validated API input |
| `dto/response` | API-safe output records |
| `security` | JWT generation, filtering, and authentication |
| `exceptions` | Domain exceptions and centralized error handling |
| `config` | Security, OpenAPI, cache, and infrastructure configuration |

Entities are never returned directly by the API. DTOs keep database details, password hashes, and internal relationships out of the public contract.

---

## Getting Started

### Prerequisites

- Java 17 or newer
- Maven 3.9+
- Node.js 18+ and npm
- PostgreSQL
- Redis

### 1. Create the database

```sql
CREATE DATABASE dashboard_db;
```

### 2. Configure environment variables

Copy the example file:

```bash
copy .env.example .env
```

Update `.env`:

```properties
DB_URL=jdbc:postgresql://localhost:5432/dashboard_db
DB_USERNAME=postgres
DB_PASSWORD=change-me
JWT_SECRET=replace-with-a-random-secret-of-at-least-32-characters
JWT_EXPIRATION_MS=3600000
REDIS_HOST=localhost
REDIS_PORT=6379
SERVER_PORT=8080
```

> Never commit `.env` or real credentials. The file is excluded by `.gitignore`.

### 3. Start PostgreSQL and Redis

```bash
docker run --name dashboard-postgres ^
  -e POSTGRES_DB=dashboard_db ^
  -e POSTGRES_PASSWORD=change-me ^
  -p 5432:5432 ^
  -d postgres:16

docker run --name dashboard-redis ^
  -p 6379:6379 ^
  -d redis:7
```

The Docker commands use Windows Command Prompt syntax. On PowerShell or Bash, replace the line continuation character `^` with `` ` `` or `\` as appropriate.

### 4. Run the backend

```bash
mvn clean spring-boot:run
```

The API starts at <http://localhost:8080>.

Useful endpoints:

- Swagger UI: <http://localhost:8080/swagger-ui.html>
- OpenAPI JSON: <http://localhost:8080/v3/api-docs>
- Health: <http://localhost:8080/actuator/health>

### 5. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. During development, Vite proxies `/api` requests to the backend, so separate CORS configuration is not required.

---

## Configuration

| Variable | Purpose | Default in example |
|---|---|---|
| `DB_URL` | PostgreSQL JDBC URL | `jdbc:postgresql://localhost:5432/dashboard_db` |
| `DB_USERNAME` | Database username | `postgres` |
| `DB_PASSWORD` | Database password | Required |
| `JWT_SECRET` | JWT signing secret (32+ characters) | Required |
| `JWT_EXPIRATION_MS` | Access-token lifetime | `3600000` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `SERVER_PORT` | Backend HTTP port | `8080` |

For a separately hosted frontend, set `VITE_API_URL` in `frontend/.env` and configure CORS on the backend.

---

## Core Workflows

### Authentication

1. Register or log in through `/api/auth/register` or `/api/auth/login`.
2. Include the returned JWT in each protected request:

```http
Authorization: Bearer <token>
```

3. Use `/api/auth/me` to retrieve the current user.

### Workspace permissions

| Role | Workspace | Members | Dashboards and widgets | Sales |
|---|---|---|---|:|
| `VIEWER` | Read | Read | Read and query | Read |
| `EDITOR` | Read | Read | Create, update, and delete | Import |
| `OWNER` | Rename and delete | Add and remove | Full editor access | Import |

Workspace membership is enforced on every operation. If a caller is not a member, the API returns `404` to prevent workspace-id discovery.

### Dynamic widgets

A widget defines:

- Metric: `AMOUNT` or `QUANTITY`
- Aggregation: `SUM`, `COUNT`, `AVG`, `MIN`, or `MAX`
- Optional grouping: `REGION`, `PRODUCT`, or `SALE_DATE`
- Chart: `BAR`, `LINE`, `PIE`, `AREA`, or `KPI`

Example:

```json
{
  "title": "Revenue by region",
  "metricField": "AMOUNT",
  "aggregationType": "SUM",
  "groupByField": "REGION",
  "chartType": "BAR",
  "displayOrder": 0
}
```

Without a grouping field, the engine returns a single point labeled `Total`.

---

## API Reference

All JSON endpoints are rooted under `/api`. `{workspaceId}`, `{dashboardId}`, and `{widgetId}` are UUID path parameters.

| Resource | Main endpoints |
|---|---|
| Authentication | `/api/auth/register`, `/api/auth/login`, `/api/auth/me` |
| Workspaces | `/api/workspaces`, `/api/workspaces/{workspaceId}/members` |
| Dashboards | `/api/workspaces/{workspaceId}/dashboards` |
| Widgets | `/api/workspaces/{workspaceId}/dashboards/{dashboardId}/widgets` |
| Sales | `/api/workspaces/{workspaceId}/sales` |
| Sales imports | `/api/workspaces/{workspaceId}/sales/imports` |
| Metrics | `/api/workspaces/{workspaceId}/metrics/query` |
| Export | `/api/workspaces/{workspaceId}/dashboards/{dashboardId}/export` |

Interactive documentation: <http://localhost:8080/swagger-ui.html>

For endpoint examples and recommended request order, see [API_FLOW.md](docs/API_FLOW.md).

---

## Dynamic Query and Cache Design

The metric engine uses JPA `CriteriaBuilder` and `CriteriaQuery` instead of concatenating SQL strings.

1. Request values are limited by typed enums.
2. Workspace IDs and date ranges are bound as Hibernate parameters.
3. Every result is scoped to the current workspace.
4. Redis caches executed metric queries for five minutes.
5. Sales imports evict the metrics cache so dashboards remain current.

If Redis becomes unavailable, cache operations are configured to fall back to database execution rather than failing the request.

---

## Error Handling

The API uses one consistent error envelope:

```json
{
  "timestamp": "2026-12-24T12:47:21.011Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/workspaces",
  "fieldErrors": [
    {
      "field": "name",
      "message": "must not be blank"
    }
  ]
}
```

| Status | Meaning |
|---|---|
| `400` | Invalid request or date range |
| `401` | Missing, invalid, or expired JWT |
| `403` | Authenticated member lacks the required role |
| `404` | Resource does not exist or caller is not a workspace member |
| `409` | Duplicate or conflicting resource |
| `500` | Unexpected server error |

---

## Testing

Run the backend test suite:

```bash
mvn clean test
```

Run the frontend tests:

```bash
cd frontend
npm test
```

Build the frontend for production:

```bash
cd frontend
npm run build
```

---

## Project Structure

```text
dash-builder/
├── src/main/java/com/axlero/dashboardbuilder/
│   ├── config/
│   ├── controllers/
│   ├── dto/
│   ├── entities/
│   ├── exceptions/
│   ├── repositories/
│   ├── security/
│   └── services/
├── src/main/resources/
│   ├── application.yml
│   └── application-dev.yml
├── frontend/src/
│   ├── api/
│   ├── components/
│   ├── context/
│   ├── pages/
│   ├── hooks/
│   ├── styles/
│   └── utils/
├── docs/
└── pom.xml
```

---

## Security Notes

- Passwords are handled through Spring Security.
- JWTs are required for protected endpoints.
- Workspace access is checked before resource operations.
- Metric columns originate from allowlisted enums.
- Request values are parameterized; SQL is not built through string concatenation.
- Secrets belong in `.env` locally or environment variables in production.

For production deployment, also add HTTPS, a production database profile, database migration tooling, origin allowlisting, log management, and secret management.

---

## Documentation

- [API flow and request examples](docs/API_FLOW.md)
- [Architecture screenshot](docs/Screenshot%202026-12-05%20182800.png)
- [Domain hierarchy screenshot](docs/Screenshot%202026-12-05%20183303.png)
- [JWT authentication flow](docs/jwt_authentication_flow_diagram.png)

---

## Contributing

1. Create a focused branch.
2. Keep changes small and coherent.
3. Add or update tests for behavior changes.
4. Run backend and frontend validation before opening a pull request.
5. Use Conventional Commit-style messages:
   - `feat: add widget filtering`
   - `fix: prevent duplicate workspace members`
   - `test: cover workspace role permissions`

---

## License

No license has been specified for this repository. Add a license before making the project public or redistributing it.
