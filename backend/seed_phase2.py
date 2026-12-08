import os
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine
from app import models, auth, schemas, crud

# Make sure all new tables are created
models.Base.metadata.create_all(bind=engine)

def seed_data():
    db: Session = SessionLocal()
    try:
        # Create some classes
        classes = crud.get_classes(db)
        if not classes:
            c1 = crud.create_class(db, schemas.ClassRoomCreate(name="Class 10A", grade="10", section="A"))
            c2 = crud.create_class(db, schemas.ClassRoomCreate(name="Class 10B", grade="10", section="B"))
            print("Seeded ClassRooms")

        print("Phase 2 database seeding completed successfully.")
    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()
