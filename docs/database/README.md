# Database Documentation — VYKO

## 1. Overview

VYKO uses **PostgreSQL** as its relational database, with SQLAlchemy as the ORM responsible for mapping Python models to database tables.

The database stores user accounts and the information associated with each user's personal organization modules.

## 2. Database tables

The application currently defines the following tables:

| Table | Purpose |
|---|---|
| `users` | User accounts and preferences |
| `finance_transactions` | Income and expense records |
| `goals` | Personal goals and progress |
| `habits` | User habits |
| `habit_completions` | Habit completion history |
| `study_subjects` | Subjects or topics being studied |
| `study_sessions` | Individual study sessions |
| `tasks` | Personal tasks and deadlines |

## 3. Table structure

### 3.1 Users

Table: `users`

Stores account information and user preferences.

Main fields:
- `id`: UUID primary key.
- `name`: User's name.
- `email`: Unique email address.
- `hashed_password`: Hashed password.
- `is_active`: Account status.
- `notifications`: Notification preference.
- `email_notifications`: Email notification preference.
- `compact_mode`: Compact interface preference.
- `confirm_actions`: Action confirmation preference.
- `created_at`: Account creation timestamp.

### 3.2 Finance Transactions

Table: `finance_transactions`

Stores financial transactions.

Main fields:
- `id`: UUID primary key.
- `user_id`: Reference to the owning user.
- `description`: Transaction description.
- `amount`: Monetary amount.
- `transaction_type`: Income or expense.
- `category`: Transaction category.
- `transaction_date`: Transaction date.
- `created_at`: Record creation timestamp.

Constraints:
- Amount must be greater than zero.
- Transaction type must be `income` or `expense`.

### 3.3 Goals

Table: `goals`

Stores personal goals and their progress.

Main fields:
- `id`: UUID primary key.
- `user_id`: Reference to the owning user.
- `title`: Goal title.
- `description`: Optional description.
- `category`: Goal category.
- `progress`: Progress percentage.
- `status`: Current goal status.
- `target_date`: Optional target date.
- `created_at`: Creation timestamp.
- `updated_at`: Last update timestamp.

Constraints:
- Progress must be between 0 and 100.
- Status must be `pending`, `in_progress`, `completed` or `cancelled`.

### 3.4 Habits

Table: `habits`

Stores habits created by users.

Main fields:
- `id`: UUID primary key.
- `user_id`: Reference to the owning user.
- `title`: Habit title.
- `description`: Optional description.
- `category`: Habit category.
- `is_active`: Indicates whether the habit is active.
- `created_at`: Creation timestamp.

### 3.5 Habit Completions

Table: `habit_completions`

Stores the dates on which habits were completed.

Main fields:
- `id`: UUID primary key.
- `habit_id`: Reference to the associated habit.
- `completion_date`: Completion date.
- `created_at`: Record creation timestamp.

Constraint:
- A habit cannot have more than one completion record for the same date.

### 3.6 Study Subjects

Table: `study_subjects`

Stores the subjects users are studying.

Main fields:
- `id`: UUID primary key.
- `user_id`: Reference to the owning user.
- `name`: Subject name.
- `description`: Optional description.
- `color`: Subject display color.
- `is_active`: Indicates whether the subject is active.
- `created_at`: Creation timestamp.

Constraint:
- Subject names must be unique for each user.

### 3.7 Study Sessions

Table: `study_sessions`

Stores individual study sessions.

Main fields:
- `id`: UUID primary key.
- `user_id`: Reference to the owning user.
- `subject_id`: Reference to the associated study subject.
- `duration_minutes`: Session duration.
- `study_date`: Date of the study session.
- `notes`: Optional notes.
- `created_at`: Creation timestamp.

Constraint:
- Session duration must be greater than zero.

### 3.8 Tasks

Table: `tasks`

Stores personal tasks and their status.

Main fields:
- `id`: UUID primary key.
- `user_id`: Reference to the owning user.
- `title`: Task title.
- `description`: Optional description.
- `priority`: Task priority.
- `status`: Current task status.
- `due_date`: Optional deadline.
- `created_at`: Creation timestamp.
- `updated_at`: Last update timestamp.

Constraints:
- Priority must be `low`, `medium` or `high`.
- Status must be `pending`, `in_progress`, `completed` or `cancelled`.

## 4. Relationships

The database uses foreign keys to associate records with their owners.

- One user can have multiple finance transactions.
- One user can have multiple goals.
- One user can have multiple habits.
- One habit can have multiple completion records.
- One user can have multiple study subjects.
- One study subject can have multiple study sessions.
- One user can have multiple study sessions.
- One user can have multiple tasks.

User-owned records use foreign keys referencing `users.id`. These relationships are configured with cascading deletion at the database level.

## 5. Data integrity

The database uses:
- UUID primary keys.
- Foreign key constraints.
- Unique constraints.
- Check constraints for valid values.
- Indexed columns for selected user references.
- Timestamp fields for record tracking.

These mechanisms help maintain consistency and prevent invalid data.

## 6. ORM and migrations

SQLAlchemy models are located in:

`backend/app/models/`

The database base configuration is located in:

`backend/app/database/base.py`

Database connection and session configuration are located in:

`backend/app/database/session.py`

Database schema changes are managed through Alembic migrations.

## 7. Database provider

The production database is hosted on **Neon**, using PostgreSQL.

Database credentials are supplied through environment variables and must not be committed to the repository.

---

**VYKO — Database Documentation**