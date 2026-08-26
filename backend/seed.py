import os
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine
from app import models, auth, schemas, crud

# Make sure tables exist
models.Base.metadata.create_all(bind=engine)

def seed_data():
    db: Session = SessionLocal()
    try:
        # Check if admin already exists
        admin = crud.get_user_by_email(db, "admin@school.com")
        if not admin:
            admin_user = schemas.UserCreate(
                email="admin@school.com",
                password="password123",
                first_name="Super",
                last_name="Admin",
                role=models.RoleEnum.admin
            )
            crud.create_user(db, admin_user)
            print("Seeded Admin: admin@school.com")

        # Seed Teacher
        teacher = crud.get_user_by_email(db, "teacher@school.com")
        if not teacher:
            teacher_user = schemas.UserCreate(
                email="teacher@school.com",
                password="password123",
                first_name="John",
                last_name="Doe",
                role=models.RoleEnum.teacher
            )
            crud.create_user(db, teacher_user)
            print("Seeded Teacher: teacher@school.com")
            
        # Seed Student
        student = crud.get_user_by_email(db, "student@school.com")
        if not student:
            student_user = schemas.UserCreate(
                email="student@school.com",
                password="password123",
                first_name="Alice",
                last_name="Smith",
                role=models.RoleEnum.student
            )
            crud.create_user(db, student_user)
            print("Seeded Student: student@school.com")

        # Seed Parent
        parent = crud.get_user_by_email(db, "parent@school.com")
        if not parent:
            parent_user = schemas.UserCreate(
                email="parent@school.com",
                password="password123",
                first_name="Bob",
                last_name="Smith",
                role=models.RoleEnum.parent
            )
            crud.create_user(db, parent_user)
            print("Seeded Parent: parent@school.com")

        print("Database seeding completed successfully.")
    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()
