from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

_BACKEND_DIR = os.path.dirname(os.path.dirname(__file__))
load_dotenv(os.path.join(_BACKEND_DIR, '.env'))
load_dotenv(os.path.join(os.path.dirname(_BACKEND_DIR), '.env'))


def _normalize_db_url(url: str) -> str:
    if url and url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://"):]
    return url


_DEFAULT_PG_URL = "postgresql://postgres:Himanshu%401@localhost:5432/school_erp"
_EXPLICIT_DB_URL = _normalize_db_url(os.getenv("DATABASE_URL", "").strip())

if _EXPLICIT_DB_URL:
    SQLALCHEMY_DATABASE_URL = _EXPLICIT_DB_URL
else:
    SQLALCHEMY_DATABASE_URL = _DEFAULT_PG_URL
    try:
        _probe_engine = create_engine(_DEFAULT_PG_URL, connect_args={"connect_timeout": 2})
        with _probe_engine.connect():
            pass
        _probe_engine.dispose()
    except Exception:
        _sqlite_path = os.path.join(_BACKEND_DIR, "school_erp.db")
        SQLALCHEMY_DATABASE_URL = f"sqlite:///{_sqlite_path}"
        print(f"[DB] Default PostgreSQL unavailable; falling back to SQLite at {_sqlite_path}")

if SQLALCHEMY_DATABASE_URL.startswith("sqlite"):
    engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
else:
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300,
    )
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
