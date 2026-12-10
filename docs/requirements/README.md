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

Copy `.env.example` to `.env` at the repository root. Use `postgresql+psycopg://` for the PostgreSQL connection URL.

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

## Desenvolvimento local

Siga o [guia de instalação no README principal](../../README.md#rodar-localmente). Ele cobre a criação do banco, a configuração do ambiente, as migrações do Alembic e os comandos de inicialização para Windows, macOS e Linux.

## Testes do backend

Use um terminal separado, entre em `backend/` e ative o ambiente virtual. As variáveis abaixo isolam os testes das configurações do banco de desenvolvimento e produção.

### Windows (PowerShell)

~~~powershell
python -m pip install -r requirements-dev.txt
$env:DATABASE_URL = 'sqlite:///:memory:'
$env:SECRET_KEY = 'vyko-local-test-key-not-for-production'
python -m pytest -q
~~~

### macOS ou Linux

~~~bash
python -m pip install -r requirements-dev.txt
DATABASE_URL='sqlite:///:memory:' SECRET_KEY='vyko-local-test-key-not-for-production' python -m pytest -q
~~~

## Validação do frontend

Execute dentro de `frontend/`.

~~~bash
npm ci
npm run lint
npm run build
~~~

O build fica em `frontend/dist/`. O [GitHub Actions](https://github.com/galvaocodes/VYKO/actions/workflows/ci.yml) executa essas verificações, testa as migrações em um banco PostgreSQL vazio e roda a suíte do backend.

## 9. Deployment

The production environment uses:

- Vercel for frontend deployment.
- Render for backend deployment.
- Neon for PostgreSQL hosting.

Production environment variables must be configured in the respective hosting platforms.

---

**VYKO — Requirements and Dependencies Documentation**
