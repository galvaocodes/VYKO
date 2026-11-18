
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings


# Cria a conexão com o PostgreSQL
engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
)


# Gerencia as sessões com o banco
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
)


# Disponibiliza uma sessão para cada operação
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
