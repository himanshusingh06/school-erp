import sqlite3
from app.database import SessionLocal, engine
from app import models, schemas, crud
import datetime

def alter_db():
    try:
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE classrooms ADD COLUMN class_teacher_id INTEGER;"))
            conn.commit()
        print("Added class_teacher_id to classrooms table.")
    except Exception as e:
        print(f"Migration error or already applied: {e}")

def seed():
    # Make sure tables exist (for new ones)
    models.Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    # 1. Assign class teacher to first class
    first_class = db.query(models.ClassRoom).first()
    first_teacher = db.query(models.User).filter(models.User.role == models.RoleEnum.teacher).first()
    
    if first_class and first_teacher:
        crud.update_class_teacher(db, first_class.id, first_teacher.id)
        print(f"Assigned teacher {first_teacher.first_name} to class {first_class.name}")
        
        # 2. Enroll some students in the first class
        students = db.query(models.User).filter(models.User.role == models.RoleEnum.student).limit(3).all()
        student_ids = [s.id for s in students]
        
        if student_ids:
            crud.enroll_students_in_class(db, first_class.id, student_ids)
            print(f"Enrolled students {student_ids} into class {first_class.name}")
            
            # 3. Create some dummy attendance records
            today_str = datetime.date.today().isoformat()
            
            # We need student_profile_ids
            profiles = db.query(models.StudentProfile).filter(models.StudentProfile.user_id.in_(student_ids)).all()
            
            records = []
            for profile in profiles:
                records.append(
                    schemas.AttendanceRecordCreate(
                        student_profile_id=profile.id,
                        status="Present",
                        remarks="On time"
                    )
                )
            
            if records:
                bulk_data = schemas.BulkAttendanceCreate(
                    date=today_str,
                    records=records
                )
                crud.save_bulk_attendance(db, first_class.id, bulk_data)
                print(f"Saved bulk attendance for class {first_class.name} on {today_str}")

    db.close()
    print("Seed Phase 7 complete.")

if __name__ == "__main__":
    alter_db()
    seed()
