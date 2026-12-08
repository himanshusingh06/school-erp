import os
from sqlalchemy.orm import Session
from app.database import engine, get_db
from app import models, crud, schemas

models.Base.metadata.create_all(bind=engine)

def seed():
    db = next(get_db())

    # Get a teacher
    teacher = db.query(models.User).filter(models.User.role == models.RoleEnum.teacher).first()
    if not teacher:
        print("No teacher user found. Run earlier seed scripts first.")
        return
    
    # Get a class
    classroom = db.query(models.ClassRoom).first()
    if not classroom:
        print("No class found.")
        return
        
    # Ensure some global subjects exist (no class_id)
    subject_names = ["Math", "Science", "English", "History"]
    subjects_dict = {}
    for name in subject_names:
        subject = db.query(models.Subject).filter_by(name=name, class_id=None).first()
        if not subject:
            subject = models.Subject(name=name, class_id=None)
            db.add(subject)
            db.commit()
            db.refresh(subject)
            print(f"Created global subject {name}.")
        subjects_dict[name] = subject

    # Clear old teacher class subject mappings if needed
    db.query(models.TeacherClassSubject).delete()
    db.commit()
    print("Cleared TeacherClassSubject mapping.")

    # Clear old timetable slots
    db.query(models.TimetableSlot).delete()
    db.commit()
    print("Cleared existing Timetable Slots.")

    # Create Timetable slots
    slots_data = [
        {"day_of_week": "Monday", "start_time": "09:00", "end_time": "10:00", "subject_id": subjects_dict["Math"].id},
        {"day_of_week": "Tuesday", "start_time": "10:00", "end_time": "11:00", "subject_id": subjects_dict["Science"].id},
    ]

    for data in slots_data:
        slot = models.TimetableSlot(
            class_id=classroom.id,
            subject_id=data["subject_id"],
            teacher_id=teacher.id,
            day_of_week=data["day_of_week"],
            start_time=data["start_time"],
            end_time=data["end_time"]
        )
        db.add(slot)
    
    db.commit()
    print("Created Timetable Slots.")

    print("Phase 6 Seeding Complete.")

if __name__ == "__main__":
    seed()
