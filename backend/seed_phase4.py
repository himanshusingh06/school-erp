import os
from sqlalchemy.orm import Session
from app.database import engine, get_db
from app import models
from datetime import datetime

models.Base.metadata.create_all(bind=engine)

def seed():
    db = next(get_db())

    # Get first student profile
    student = db.query(models.StudentProfile).first()
    if not student:
        print("No student found. Please seed the database with students first.")
        return

    # Get an active session
    session = db.query(models.AcademicSession).first()
    if not session:
        print("No session found.")
        return

    # Get a classroom
    classroom = student.classroom
    if not classroom:
        classroom = db.query(models.ClassRoom).first()
        if not classroom:
            print("No classroom found.")
            return
        
    print(f"Seeding for student profile ID: {student.id}")

    # 1. Create Subject
    subject = db.query(models.Subject).filter_by(name="Mathematics Phase 4").first()
    if not subject:
        subject = models.Subject(name="Mathematics Phase 4", class_id=classroom.id)
        db.add(subject)
        db.commit()
        db.refresh(subject)
        print(f"Created Subject: {subject.name}")

    # 2. Create Exam
    exam = db.query(models.Exam).filter_by(name="Mid Term Phase 4").first()
    if not exam:
        exam = models.Exam(name="Mid Term Phase 4", session_id=session.id)
        db.add(exam)
        db.commit()
        db.refresh(exam)
        print(f"Created Exam: {exam.name}")

    # 3. Create Mark
    mark = db.query(models.Mark).filter_by(student_profile_id=student.id, exam_id=exam.id, subject_id=subject.id).first()
    if not mark:
        mark = models.Mark(
            student_profile_id=student.id,
            exam_id=exam.id,
            subject_id=subject.id,
            marks_obtained=85,
            max_marks=100
        )
        db.add(mark)
        db.commit()
        db.refresh(mark)
        print("Created Mark.")

    # 4. Create FeeRecord
    fee_record = db.query(models.FeeRecord).filter_by(student_profile_id=student.id, title="Phase 4 Tuition Fee").first()
    if not fee_record:
        fee_record = models.FeeRecord(
            student_profile_id=student.id,
            session_id=session.id,
            title="Phase 4 Tuition Fee",
            amount_due=5000,
            due_date="2024-12-31"
        )
        db.add(fee_record)
        db.commit()
        db.refresh(fee_record)
        print("Created FeeRecord.")

    # 5. Create FeePayment
    fee_payment = db.query(models.FeePayment).filter_by(fee_record_id=fee_record.id).first()
    if not fee_payment:
        fee_payment = models.FeePayment(
            fee_record_id=fee_record.id,
            amount_paid=2500,
            payment_date="2024-05-01",
            payment_method="Bank Transfer"
        )
        db.add(fee_payment)
        db.commit()
        db.refresh(fee_payment)
        print("Created FeePayment.")

    # 6. Create AttendanceRecord
    attendance = db.query(models.AttendanceRecord).filter_by(student_profile_id=student.id, date="2024-05-01").first()
    if not attendance:
        attendance = models.AttendanceRecord(
            student_profile_id=student.id,
            date="2024-05-01",
            status="Present",
            remarks="On time"
        )
        db.add(attendance)
        db.commit()
        db.refresh(attendance)
        print("Created AttendanceRecord.")

    print("Phase 4 Seeding Complete.")

if __name__ == "__main__":
    seed()
