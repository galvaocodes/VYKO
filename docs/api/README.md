
# VYKO API Documentation

## Overview

The VYKO API is a RESTful backend developed with FastAPI. It provides the services required by the VYKO personal management platform.

**Production URL:** https://vyko-api.onrender.com

**Interactive API documentation:** https://vyko-api.onrender.com/docs

**API version:** 1.0.0

## Technology

- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- Pydantic
- JWT authentication
- Argon2 password hashing

## Authentication

Most API endpoints require authentication using a Bearer access token.

After a successful login, the API returns an access token.

Include it in protected requests:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Authentication endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Authenticate a user |
| GET | `/auth/me` | Retrieve authenticated user information |

The login endpoint uses form data with `username` (user email) and `password`.

## API Endpoints

All endpoints below are available at the production API URL.

### Profile

| Method | Endpoint | Description |
|---|---|---|
| GET | `/profile/me` | Retrieve profile |
| PATCH | `/profile/me` | Update profile |
| PATCH | `/profile/password` | Change password |
| GET | `/profile/preferences` | Retrieve preferences |
| PATCH | `/profile/preferences` | Update preferences |

### Finance

| Method | Endpoint | Description |
|---|---|---|
| POST | `/finance/transactions` | Create a transaction |
| GET | `/finance/transactions` | List transactions |
| DELETE | `/finance/transactions/{transaction_id}` | Delete a transaction |
| GET | `/finance/summary` | Retrieve financial summary |

Optional query parameters for transaction listing and summary:

- `start_date`
- `end_date`

### Goals

| Method | Endpoint | Description |
|---|---|---|
| POST | `/goals` | Create a goal |
| GET | `/goals` | List goals |
| GET | `/goals/summary` | Retrieve goals summary |
| GET | `/goals/{goal_id}` | Retrieve a goal |
| PATCH | `/goals/{goal_id}` | Update a goal |
| DELETE | `/goals/{goal_id}` | Delete a goal |

Optional query parameters for listing:

- `status`
- `category`

### Habits

| Method | Endpoint | Description |
|---|---|---|
| POST | `/habits` | Create a habit |
| GET | `/habits` | List habits |
| GET | `/habits/summary` | Retrieve habits summary |
| GET | `/habits/{habit_id}` | Retrieve a habit |
| PATCH | `/habits/{habit_id}` | Update a habit |
| DELETE | `/habits/{habit_id}` | Delete a habit |
| GET | `/habits/{habit_id}/completions` | List habit completions |
| POST | `/habits/{habit_id}/complete` | Register habit completion |

The habits listing supports the optional `active_only` parameter.

### Tasks

| Method | Endpoint | Description |
|---|---|---|
| POST | `/tasks` | Create a task |
| GET | `/tasks` | List tasks |
| GET | `/tasks/summary` | Retrieve tasks summary |
| GET | `/tasks/{task_id}` | Retrieve a task |
| PATCH | `/tasks/{task_id}` | Update a task |
| DELETE | `/tasks/{task_id}` | Delete a task |

Optional query parameters:

- `status`
- `priority`

### Studies

#### Subjects

| Method | Endpoint | Description |
|---|---|---|
| POST | `/studies/subjects` | Create a subject |
| GET | `/studies/subjects` | List subjects |
| GET | `/studies/subjects/{subject_id}` | Retrieve a subject |
| PATCH | `/studies/subjects/{subject_id}` | Update a subject |
| DELETE | `/studies/subjects/{subject_id}` | Delete a subject |

#### Study Sessions

| Method | Endpoint | Description |
|---|---|---|
| POST | `/studies/sessions` | Create a study session |
| GET | `/studies/sessions` | List study sessions |
| GET | `/studies/sessions/{session_id}` | Retrieve a session |
| PATCH | `/studies/sessions/{session_id}` | Update a session |
| DELETE | `/studies/sessions/{session_id}` | Delete a session |
| GET | `/studies/summary` | Retrieve study summary |

Optional query parameters for listing sessions:

- `subject_id`
- `start_date`
- `end_date`

## HTTP Status Codes

Common HTTP status codes returned by the API:

| Code | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 204 | Request successful, no response body |
| 400 | Bad request |
| 401 | Authentication required or invalid credentials |
| 404 | Resource not found |
| 409 | Conflict, such as duplicate registration |

## Error Handling

Errors are returned using FastAPI's HTTP exception handling and response validation.

Responses may contain a `detail` field describing the error.

## Interactive Documentation

For complete request schemas, response models, and interactive endpoint exploration, access:

https://vyko-api.onrender.com/docs

## Notes

- Protected resources require authentication.
- User-specific resources are accessed in the context of the authenticated user.
- Resource identifiers use UUIDs where applicable.
- Database operations are handled by the backend through SQLAlchemy.
