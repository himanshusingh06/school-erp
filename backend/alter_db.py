from app.database import engine
from sqlalchemy import text

with engine.begin() as conn:
    conn.execute(text("ALTER TABLE subjects ALTER COLUMN class_id DROP NOT NULL;"))
    print("Dropped NOT NULL constraint on subjects.class_id")
