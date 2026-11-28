# Requirements and Dependencies — VYKO

## 1. Overview

This document describes the software requirements, technologies, dependencies and environment configuration needed to run VYKO.

## 2. Technology Stack

### Frontend
- React 19
- TypeScript 6
- Vite 8
- Lucide React
- Node.js and npm

### Backend
- Python
- FastAPI
- Uvicorn
- SQLAlchemy
- Pydantic
- Alembic
- PostgreSQL
- Psycopg

### Infrastructure
- Vercel — frontend hosting
- Render — backend hosting
- Neon — PostgreSQL database

## 3. Backend Dependencies

Backend dependencies are managed in:

`backend/requirements.txt`

Main packages:

| Package | Purpose |
|---|---|
| FastAPI | REST API framework |
| Uvicorn | ASGI server |
| SQLAlchemy | ORM and database access |
| Alembic | Database migrations |
| Psycopg | PostgreSQL driver |
| Pydantic | Data validation |
| Pydantic Settings | Environment configuration |
| PyJWT | JWT authentication |
| pwdlib[argon2] | Password hashing |
| python-dotenv | Environment variable support |
| email-validator | Email validation |
| python-multipart | Multipart form handling |

Install dependencies:

```bash
pip install -r requirements.txt
```

## 4. Frontend Dependencies

Frontend dependencies are managed in:

`frontend/package.json`

Main packages:

| Package | Purpose |
|---|---|
| React | User interface |
| React DOM | React rendering |
| TypeScript | Static typing |
| Vite | Development server and build |
| Lucide React | Interface icons |
| ESLint | Code quality and linting |

Install dependencies:

```bash
npm install
```

## 5. Environment Variables

The backend requires environment variables for application configuration, database access and authentication.

Create a `.env` file inside the `backend/` directory.

Required variables:

| Variable | Description |
|---|---|
| `APP_NAME` | Application name |
| `APP_ENV` | Application environment |
| `APP_DEBUG` | Debug mode |
| `FRONTEND_URL` | Frontend origin |
| `DATABASE_URL` | PostgreSQL connection URL |
| `SECRET_KEY` | Secret used for authentication |

The frontend uses:

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL |

Never commit `.env` files, database credentials or secret keys to version control.

## 6. Local Development Requirements

Recommended tools:

- Python with pip.
- Node.js with npm.
- PostgreSQL database or a configured Neon database.
- Git.
- A code editor such as Visual Studio Code.

## 7. Running the Application

### Backend

Open a terminal:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv .venv
```

On Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the API:

```bash
uvicorn app.main:app --reload
```

The backend runs locally at:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

### Frontend

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Vite displays the local frontend address in the terminal, normally:

`http://localhost:5173`

## 8. Production Build

To generate the frontend production build:

```bash
npm run build
```

The generated files are placed in the `frontend/dist/` directory.

## 9. Deployment

The production environment uses:

- Vercel for frontend deployment.
- Render for backend deployment.
- Neon for PostgreSQL hosting.

Production environment variables must be configured in the respective hosting platforms.

---

**VYKO — Requirements and Dependencies Documentation**