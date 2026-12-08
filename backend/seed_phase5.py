import os
from sqlalchemy.orm import Session
from app.database import engine, get_db
from app import models, crud, schemas

models.Base.metadata.create_all(bind=engine)

def seed():
    db = next(get_db())

    # Get a teacher
    teacher_profile = db.query(models.TeacherProfile).first()
    if not teacher_profile:
        print("No teacher profile found.")
        # Fallback to any teacher role user
        teacher = db.query(models.User).filter(models.User.role == models.RoleEnum.teacher).first()
        if not teacher:
            print("No teacher user found either.")
            return
    else:
        teacher = teacher_profile.user
    
    # Get a class
    classroom = db.query(models.ClassRoom).first()
    if not classroom:
        print("No class found.")
        return
        
    # Get a subject
    subject = db.query(models.Subject).first()
    if not subject:
        # Create a dummy subject
        subject = models.Subject(name="Physics Phase 5", class_id=classroom.id)
        db.add(subject)
        db.commit()
        db.refresh(subject)
        print("Created dummy subject.")

    # Create mapping
    mapping = db.query(models.TeacherClassSubject).filter_by(
        teacher_id=teacher.id,
        class_id=classroom.id,
        subject_id=subject.id
    ).first()
    
    if not mapping:
        mapping = models.TeacherClassSubject(
            teacher_id=teacher.id,
            class_id=classroom.id,
            subject_id=subject.id
        )
        db.add(mapping)
        db.commit()
        print(f"Created TeacherClassSubject mapping for teacher {teacher.id}, class {classroom.id}, subject {subject.id}.")

    # Get active session
    session = db.query(models.AcademicSession).filter_by(is_active=True).first()
    session_id = session.id if session else None
    
    # Dummy admission
    email = "newstudent5@example.com"
    if not db.query(models.User).filter_by(email=email).first():
        admission_data = schemas.AdmissionCreate(
            first_name="Phase5",
            last_name="Student",
            email=email,
            password="password",
            class_id=classroom.id,
            roll_number="P5-01",
            parent_email=None
        )
        user = crud.admit_student(db, admission_data, session_id)
        print(f"Dummy admission created for {email}.")
    else:
        print(f"Dummy admission {email} already exists.")

    print("Phase 5 Seeding Complete.")

if __name__ == "__main__":
    seed()
