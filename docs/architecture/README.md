
# VYKO — System Architecture

## 1. Overview

VYKO is a full-stack personal management application built with a decoupled frontend and backend architecture.

The frontend communicates with the backend through a REST API. The backend handles authentication, business rules, data validation, and database operations.

## 2. High-Level Architecture

```text
                  USER
                    |
                    v
          REACT + TYPESCRIPT
              (Vercel)
                    |
              HTTP / JSON
                    |
                    v
             FASTAPI REST API
               (Render)
                    |
          +---------+---------+
          |         |         |
          v         v         v
       ROUTERS   SERVICES   SECURITY
          |         |
          |         v
          |     REPOSITORIES
          |         |
          +---------+
                    |
                    v
             SQLAlchemy ORM
                    |
                    v
              PostgreSQL
                 (Neon)
```

## 3. Frontend Architecture

**Location:** `frontend/`

The frontend is developed with React, TypeScript, and Vite.

Main responsibilities:

- Render the user interface.
- Manage application state and authentication context.
- Communicate with backend endpoints.
- Display personal management data.
- Provide responsive user interactions.

Main source directories:

| Directory | Responsibility |
|---|---|
| `src/components/` | Reusable interface components |
| `src/contexts/` | Shared application contexts |
| `src/pages/` | Application pages |
| `src/services/` | API communication and service logic |
| `src/types/` | TypeScript types and interfaces |
| `src/assets/` | Static frontend assets |

## 4. Backend Architecture

**Location:** `backend/`

The backend uses FastAPI and follows a modular organization.

| Directory | Responsibility |
|---|---|
| `app/api/` | HTTP routes and endpoint definitions |
| `app/core/` | Configuration, security, and dependencies |
| `app/database/` | Database connection and session management |
| `app/models/` | SQLAlchemy database models |
| `app/repositories/` | Data access organization |
| `app/schemas/` | Request and response validation |
| `app/services/` | Business logic and application operations |

### Request lifecycle

1. A client sends an HTTP request.
2. FastAPI routes the request to the corresponding endpoint.
3. Dependencies provide authentication and database access when required.
4. The service layer processes business rules.
5. Database operations are performed through SQLAlchemy.
6. The API returns a structured response to the frontend.

## 5. Authentication and Security

VYKO uses token-based authentication.

- JWT access tokens authenticate users.
- Protected endpoints use authentication dependencies.
- Passwords are hashed using Argon2.
- User-specific operations use the authenticated user's identity.
- Environment variables are used for application configuration and sensitive settings.

## 6. Database Integration

The backend uses SQLAlchemy as its ORM and PostgreSQL as its relational database.

Database sessions are managed centrally and injected into API operations through FastAPI dependencies.

Alembic is used for database schema migrations.

## 7. Deployment Architecture

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend API | Render |
| PostgreSQL Database | Neon |
| Source Code | GitHub |

The frontend accesses the backend through the `VITE_API_URL` environment variable.

## 8. Design Principles

The architecture follows these principles:

- Separation of concerns.
- Modular organization.
- Reusable frontend components.
- Centralized authentication and configuration.
- Validation of incoming and outgoing API data.
- Separation between HTTP endpoints and business logic.
- Relational data persistence.

## 9. Future Improvements

Potential architectural improvements include:

- Automated unit and integration tests.
- Continuous integration workflows.
- Structured application logging.
- API rate limiting.
- Token refresh and session management improvements.
- Expanded monitoring and observability.
