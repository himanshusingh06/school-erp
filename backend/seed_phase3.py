from app.database import SessionLocal, engine
from app import models
from app.auth import get_password_hash

def seed_phase3():
    db = SessionLocal()
    
    # 1. Create sessions
    session_24_25 = models.AcademicSession(name="2024-2025", start_date="2024-04-01", end_date="2025-03-31", is_active=True)
    session_25_26 = models.AcademicSession(name="2025-2026", start_date="2025-04-01", end_date="2026-03-31", is_active=False)
    db.add(session_24_25)
    db.add(session_25_26)
    db.commit()
    db.refresh(session_24_25)
    db.refresh(session_25_26)

    # 2. Get first class and student
    first_class = db.query(models.ClassRoom).first()
    student = db.query(models.User).filter(models.User.role == "student").first()
    teacher = db.query(models.User).filter(models.User.role == "teacher").first()

    if first_class and student:
        student_profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student.id).first()
        if not student_profile:
            student_profile = models.StudentProfile(user_id=student.id, class_id=first_class.id)
            db.add(student_profile)
            db.commit()
            db.refresh(student_profile)
        else:
            student_profile.class_id = first_class.id
            db.commit()

            # Create enrollment
            enrollment = models.StudentSessionEnrollment(
                student_profile_id=student_profile.id,
                session_id=session_24_25.id,
                class_id=first_class.id,
                roll_number="101"
            )
            db.add(enrollment)
            db.commit()
            
            if teacher:
                # Create assignments
                assignment1 = models.Assignment(
                    title="Math Homework 1",
                    description="Solve algebra equations",
                    due_date="2024-05-15",
                    class_id=first_class.id,
                    teacher_id=teacher.id,
                    session_id=session_24_25.id
                )
                db.add(assignment1)
                db.commit()

    db.close()

if __name__ == "__main__":
    seed_phase3()
    print("Seed data for Phase 3 inserted.")
