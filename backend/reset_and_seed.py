import sys
import os
from sqlalchemy.orm import Session
from datetime import datetime, date, timedelta
import random

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, Base, SessionLocal
from app import models, auth, crud, schemas

def seed():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Seed Admin
        admin = models.User(
            email="admin@school.com",
            hashed_password=auth.get_password_hash("admin123"),
            first_name="Super",
            last_name="Admin",
            role=models.RoleEnum.admin
        )
        db.add(admin)
        
        # Seed Accountant
        accountant = models.User(
            email="accountant@school.com",
            hashed_password=auth.get_password_hash("accountant123"),
            first_name="School",
            last_name="Accountant",
            role=models.RoleEnum.accountant
        )
        db.add(accountant)
        db.commit()

        # Seed 2 Academic Sessions
        # Session 1: Past session 2024-2025 (Inactive)
        session_past = models.AcademicSession(
            name="2024-2025",
            start_date="2024-04-01",
            end_date="2025-03-31",
            is_active=False
        )
        db.add(session_past)
        
        # Session 2: Current session 2025-2026 (Active)
        session_active = models.AcademicSession(
            name="2025-2026",
            start_date="2025-04-01",
            end_date="2026-03-31",
            is_active=True
        )
        db.add(session_active)
        db.commit()
        db.refresh(session_past)
        db.refresh(session_active)

        # Seed Teachers
        teachers = []
        departments = ["Mathematics", "Science", "English", "Hindi"]
        for i in range(1, 5):
            teacher_user = models.User(
                email=f"teacher{i}@school.com",
                hashed_password=auth.get_password_hash("teacher123"),
                first_name=f"Teacher{i}",
                last_name="Staff",
                role=models.RoleEnum.teacher
            )
            db.add(teacher_user)
            db.commit()
            db.refresh(teacher_user)

            teacher_profile = models.TeacherProfile(
                user_id=teacher_user.id,
                department=departments[i-1]
            )
            db.add(teacher_profile)
            db.commit()
            teachers.append((teacher_user, teacher_profile))

        # Seed Classrooms for Past Session (2024-2025)
        cls_past_1a = models.ClassRoom(name="Class 1-A", grade="1", section="A", session_id=session_past.id, class_teacher_id=teachers[0][0].id)
        cls_past_2a = models.ClassRoom(name="Class 2-A", grade="2", section="A", session_id=session_past.id, class_teacher_id=teachers[1][0].id)
        db.add(cls_past_1a)
        db.add(cls_past_2a)

        # Seed Classrooms for Active Session (2025-2026)
        cls_active_1a = models.ClassRoom(name="Class 1-A", grade="1", section="A", session_id=session_active.id, class_teacher_id=teachers[0][0].id)
        cls_active_2a = models.ClassRoom(name="Class 2-A", grade="2", section="A", session_id=session_active.id, class_teacher_id=teachers[1][0].id)
        db.add(cls_active_1a)
        db.add(cls_active_2a)
        db.commit()
        db.refresh(cls_past_1a)
        db.refresh(cls_past_2a)
        db.refresh(cls_active_1a)
        db.refresh(cls_active_2a)

        # Update teacher profile class_id for current session
        teachers[0][1].class_id = cls_active_1a.id
        teachers[1][1].class_id = cls_active_2a.id
        db.commit()

        # Seed Subjects for both sessions
        sub_math_past = models.Subject(name="Mathematics", class_id=cls_past_1a.id)
        sub_sci_past = models.Subject(name="Science", class_id=cls_past_1a.id)
        sub_math_act = models.Subject(name="Mathematics", class_id=cls_active_2a.id)
        sub_sci_act = models.Subject(name="Science", class_id=cls_active_2a.id)
        db.add_all([sub_math_past, sub_sci_past, sub_math_act, sub_sci_act])
        db.commit()

        # Seed Parent
        parent_user = models.User(
            email="parent1@school.com",
            hashed_password=auth.get_password_hash("parent123"),
            first_name="Parent1",
            last_name="Family",
            role=models.RoleEnum.parent
        )
        db.add(parent_user)
        db.commit()

        parent_profile = models.ParentProfile(
            user_id=parent_user.id,
            phone="9876543210",
            address="123 School Street"
        )
        db.add(parent_profile)
        db.commit()

        # Seed Students (student1 through student6)
        student_profiles = []
        for i in range(1, 7):
            s_user = models.User(
                email=f"student{i}@school.com",
                hashed_password=auth.get_password_hash("student123"),
                first_name=f"Student{i}",
                last_name="Surname",
                role=models.RoleEnum.student
            )
            db.add(s_user)
            db.commit()

            s_prof = models.StudentProfile(
                user_id=s_user.id,
                registration_number=f"REG-2024-{i:04d}",
                grade="1",
                parent_id=parent_profile.id if i == 1 else None
            )
            db.add(s_prof)
            db.commit()
            student_profiles.append(s_prof)

        # -------------------------------------------------------------
        # SESSION 1 (2024-2025): Past Session Data
        # -------------------------------------------------------------
        # Enrol Student1 & Student2 in Class 1-A for 2024-2025 (Status: Promoted)
        for idx, sp in enumerate(student_profiles[:2], start=1):
            e_past = models.StudentSessionEnrollment(
                student_profile_id=sp.id,
                session_id=session_past.id,
                class_id=cls_past_1a.id,
                roll_number=str(idx),
                status=models.EnrollmentStatusEnum.promoted
            )
            db.add(e_past)
        db.commit()

        # Past Attendance for Student1 & 2
        for d in range(5):
            att_date = (date(2024, 10, 1) + timedelta(days=d)).strftime("%Y-%m-%d")
            for sp in student_profiles[:2]:
                att = models.AttendanceRecord(
                    student_profile_id=sp.id,
                    session_id=session_past.id,
                    date=att_date,
                    status="Present",
                    remarks="2024 Session Attendance"
                )
                db.add(att)
        db.commit()

        # Past Exam & Marks (Midterm 2024)
        exam_2024 = models.Exam(name="Annual Exam 2024", session_id=session_past.id)
        db.add(exam_2024)
        db.commit()
        db.refresh(exam_2024)

        m1 = models.Mark(student_profile_id=student_profiles[0].id, exam_id=exam_2024.id, subject_id=sub_math_past.id, marks_obtained=85, max_marks=100)
        m2 = models.Mark(student_profile_id=student_profiles[0].id, exam_id=exam_2024.id, subject_id=sub_sci_past.id, marks_obtained=90, max_marks=100)
        db.add_all([m1, m2])

        # Past Fees (Paid in 2024)
        fee_config_2024 = models.ClassFeeConfig(
            class_id=cls_past_1a.id,
            session_id=session_past.id,
            title="Term 1 Fee 2024",
            month="2024-04",
            due_date="2024-04-15"
        )
        db.add(fee_config_2024)
        db.commit()

        fee_rec_2024 = models.FeeRecord(
            student_profile_id=student_profiles[0].id,
            session_id=session_past.id,
            class_fee_config_id=fee_config_2024.id,
            title="Term 1 Fee 2024",
            amount_due=1000,
            due_date="2024-04-15",
            discount=0,
            paid_amount=1000,
            status="Paid"
        )
        db.add(fee_rec_2024)
        db.commit()

        # Past Notice
        notice_2024 = models.Notice(
            title="Annual Sports Day 2024",
            content="Sports Day held in Dec 2024",
            target_audience="all",
            session_id=session_past.id,
            created_by=admin.id
        )
        db.add(notice_2024)
        db.commit()

        # -------------------------------------------------------------
        # SESSION 2 (2025-2026): Current Active Session Data
        # -------------------------------------------------------------
        # Enrol Student1 & Student2 in Class 2-A for 2025-2026 (Status: Active)
        for idx, sp in enumerate(student_profiles[:2], start=1):
            e_act = models.StudentSessionEnrollment(
                student_profile_id=sp.id,
                session_id=session_active.id,
                class_id=cls_active_2a.id,
                roll_number=str(idx),
                status=models.EnrollmentStatusEnum.active
            )
            db.add(e_act)

        # Enrol Student3 & Student4 in Class 1-A for 2025-2026 (Status: Active)
        for idx, sp in enumerate(student_profiles[2:4], start=1):
            e_act = models.StudentSessionEnrollment(
                student_profile_id=sp.id,
                session_id=session_active.id,
                class_id=cls_active_1a.id,
                roll_number=str(idx),
                status=models.EnrollmentStatusEnum.active
            )
            db.add(e_act)

        db.commit()

        # Active Session Attendance
        today_str = date.today().strftime("%Y-%m-%d")
        for sp in student_profiles[:4]:
            att_act = models.AttendanceRecord(
                student_profile_id=sp.id,
                session_id=session_active.id,
                date=today_str,
                status="Present",
                remarks="Active session regular"
            )
            db.add(att_act)
        db.commit()

        # Active Session Exam & Marks
        exam_2025 = models.Exam(name="Midterm Exam 2025", session_id=session_active.id)
        db.add(exam_2025)
        db.commit()
        db.refresh(exam_2025)

        m3 = models.Mark(student_profile_id=student_profiles[0].id, exam_id=exam_2025.id, subject_id=sub_math_act.id, marks_obtained=92, max_marks=100)
        m4 = models.Mark(student_profile_id=student_profiles[0].id, exam_id=exam_2025.id, subject_id=sub_sci_act.id, marks_obtained=95, max_marks=100)
        db.add_all([m3, m4])

        # Active Session Fee Config & Fee Record
        fee_config_2025 = models.ClassFeeConfig(
            class_id=cls_active_2a.id,
            session_id=session_active.id,
            title="August 2025 Fee",
            month="2025-08",
            due_date="2025-08-15"
        )
        db.add(fee_config_2025)
        db.commit()

        fee_rec_2025 = models.FeeRecord(
            student_profile_id=student_profiles[0].id,
            session_id=session_active.id,
            class_fee_config_id=fee_config_2025.id,
            title="August 2025 Fee",
            amount_due=1500,
            due_date="2025-08-15",
            discount=0,
            paid_amount=500,
            status="Partially Paid"
        )
        db.add(fee_rec_2025)
        db.commit()

        # Active Session Assignment
        assign_2025 = models.Assignment(
            title="Science Project 2025",
            description="Build a solar system model",
            due_date=(date.today() + timedelta(days=7)).strftime("%Y-%m-%d"),
            class_id=cls_active_2a.id,
            teacher_id=teachers[1][0].id,
            session_id=session_active.id
        )
        db.add(assign_2025)

        # Active Session Notice
        notice_2025 = models.Notice(
            title="Welcome to New Academic Session 2025-2026",
            content="Welcome students and parents to the new active session!",
            target_audience="all",
            session_id=session_active.id,
            created_by=admin.id
        )
        db.add(notice_2025)

        # Active Timetable Slot
        slot_2025 = models.TimetableSlot(
            class_id=cls_active_2a.id,
            subject_id=sub_math_act.id,
            teacher_id=teachers[1][0].id,
            session_id=session_active.id,
            day_of_week="Monday",
            start_time="09:00",
            end_time="10:00"
        )
        db.add(slot_2025)
        db.commit()

        print("Database reset and multi-session seeding completed successfully!")

    finally:
        db.close()

if __name__ == "__main__":
    seed()
