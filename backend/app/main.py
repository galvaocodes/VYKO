
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.auth import router as auth_router
from app.api.v1.profile import router as profile_router
from app.api.v1.finance import router as finance_router
from app.api.v1.goals import router as goals_router
from app.api.v1.habits import router as habits_router
from app.api.v1.tasks import router as tasks_router
from app.api.v1.studies import router as studies_router
from app.api.v1.wellness import router as wellness_router
from app.core.config import settings

app = FastAPI(
    title="VYKO API",
    description="API da plataforma de gestão pessoal VYKO",
    version="1.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(finance_router)
app.include_router(goals_router)
app.include_router(habits_router)
app.include_router(tasks_router)
app.include_router(studies_router)
app.include_router(wellness_router)


@app.get("/")
def root():
    return {
        "message": "VYKO API carregada com sucesso"
    }
