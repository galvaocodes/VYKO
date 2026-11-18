
from fastapi import FastAPI

app = FastAPI(
    title="VYKO API",
    description="API da plataforma de organização pessoal VYKO.",
    version="0.1.0",
)


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "VYKO API is running!",
        "status": "ok",
    }


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "application": "VYKO",
    }
