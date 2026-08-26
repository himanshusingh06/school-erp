import sys
import os
from sqlalchemy.orm import Session
from datetime import datetime, date, timedelta
import random

# Setup path so app modules can be imported
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, Base, SessionLocal
from app import models, auth, crud, schemas

def seed():
    # 1. Drop ALL tables and recreate them
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Seed 1 admin
        admin = models.User(
            email="admin@school.com",
            hashed_password=auth.get_password_hash("admin123"),
            first_name="Super",
            last_name="Admin",
            role=models.RoleEnum.admin
        )
        db.add(admin)
        
        # Seed 1 accountant
        accountant = models.User(
            email="accountant@school.com",
            hashed_password=auth.get_password_hash("accountant123"),
            first_name="School",
            last_name="Accountant",
            role=models.RoleEnum.accountant
        )
        db.add(accountant)
        db.commit()
        db.refresh(admin)
        db.refresh(accountant)

        # Seed 1 Active Academic Session: "2024-2025"
        session_active = models.AcademicSession(
            name="2024-2025",
            start_date="2024-04-01",
            end_date="2025-03-31",
            is_active=True
        )
        db.add(session_active)
        db.commit()
        db.refresh(session_active)

        # Seed 4 Teachers (teacher1@school.com through teacher4@school.com / teacher123) with profiles and departments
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
            db.refresh(teacher_profile)
            teachers.append((teacher_user, teacher_profile))

        # Seed 6 Classroom Sections: Class 1-A, Class 1-B, Class 2-A, Class 2-B, Class 3-A, Class 3-B.
        # Assign teacher1 to 1-A, teacher2 to 1-B, teacher3 to 2-A, teacher4 to 2-B as class teachers.
        classrooms_data = [
            ("Class 1-A", "1", "A", teachers[0][0].id),
            ("Class 1-B", "1", "B", teachers[1][0].id),
            ("Class 2-A", "2", "A", teachers[2][0].id),
            ("Class 2-B", "2", "B", teachers[3][0].id),
            ("Class 3-A", "3", "A", None),
            ("Class 3-B", "3", "B", None),
        ]
        classrooms = {}
        for name, grade, section, teacher_id in classrooms_data:
            classroom = models.ClassRoom(
                name=name,
                grade=grade,
                section=section,
                session_id=session_active.id,
                class_teacher_id=teacher_id
            )
            db.add(classroom)
            db.commit()
            db.refresh(classroom)
            classrooms[name] = classroom
            
            # If teacher is assigned, update their teacher profile class_id too
            if teacher_id:
                t_prof = db.query(models.TeacherProfile).filter(models.TeacherProfile.user_id == teacher_id).first()
                if t_prof:
                    t_prof.class_id = classroom.id
                    db.commit()

        # Seed 4 Subjects: Mathematics, Science, English, Hindi.
        # Link subjects to class rooms where needed, e.g. Class 1-A
        subjects = []
        subject_names = ["Mathematics", "Science", "English", "Hindi"]
        for name in subject_names:
            sub = models.Subject(name=name, class_id=classrooms["Class 1-A"].id)
            db.add(sub)
            db.commit()
            db.refresh(sub)
            subjects.append(sub)

        # Seed 12 Students (student1@school.com through student12@school.com / student123):
        # Generate REG-2024-0001 through REG-2024-0012 for registration numbers.
        student_profiles = []
        for i in range(1, 13):
            student_user = models.User(
                email=f"student{i}@school.com",
                hashed_password=auth.get_password_hash("student123"),
                first_name=f"Student{i}",
                last_name="Surname",
                role=models.RoleEnum.student
            )
            
            db.add(student_user)
            db.commit()
            db.refresh(student_user)

            # Assign registered grade "1" or "2":
            # Students 1-4 and 7-9: grade "1"
            # Students 5-6 and 10-12: grade "2"
            grade = "1" if i in [1, 2, 3, 4, 7, 8, 9] else "2"

            student_profile = models.StudentProfile(
                user_id=student_user.id,
                class_id=None,
                roll_number=None,
                registration_number=f"REG-2024-{i:04d}",
                grade=grade
            )
            db.add(student_profile)
            db.commit()
            db.refresh(student_profile)
            student_profiles.append(student_profile)

            # Add active session enrollment for student profile
            enrollment = models.StudentSessionEnrollment(
                student_profile_id=student_profile.id,
                session_id=session_active.id,
                class_id=None,
                roll_number=None,
                status=models.EnrollmentStatusEnum.active
            )
            db.add(enrollment)
            db.commit()

        # Assign students 1-6 to sections: 1-A (2 students), 1-B (2 students), 2-A (2 students).
        # Calculate roll numbers alphabetically.
        # We can call the CRUD assign_students_to_section function to verify it works!
        # student 1-2 -> Class 1-A
        # student 3-4 -> Class 1-B
        # student 5-6 -> Class 2-A
        crud.assign_students_to_section(db, [student_profiles[0].id, student_profiles[1].id], classrooms["Class 1-A"].id)
        crud.assign_students_to_section(db, [student_profiles[2].id, student_profiles[3].id], classrooms["Class 1-B"].id)
        crud.assign_students_to_section(db, [student_profiles[4].id, student_profiles[5].id], classrooms["Class 2-A"].id)

        # Seed 2 Parents linked to students:
        # Parent 1 -> Student 1
        # Parent 2 -> Student 2
        for j in range(1, 3):
            parent_user = models.User(
                email=f"parent{j}@school.com",
                hashed_password=auth.get_password_hash("parent123"),
                first_name=f"Parent{j}",
                last_name="Family",
                role=models.RoleEnum.parent
            )
            db.add(parent_user)
            db.commit()
            db.refresh(parent_user)

            parent_profile = models.ParentProfile(
                user_id=parent_user.id,
                phone=f"987654321{j}",
                address=f"House No. {j}, School Lane"
            )
            db.add(parent_profile)
            db.commit()
            db.refresh(parent_profile)

            # link to student
            sp = student_profiles[j-1]
            sp.parent_id = parent_profile.id
            db.commit()

        # Seed past 10 days of attendance (Present/Absent only) for assigned students (student_profiles 0 to 5)
        today_date = date.today()
        for d_offset in range(10):
            att_date = (today_date - timedelta(days=d_offset)).strftime("%Y-%m-%d")
            for sp in student_profiles[:6]:
                status = "Present" if (sp.id + d_offset) % 5 != 0 else "Absent"
                att_record = models.AttendanceRecord(
                    student_profile_id=sp.id,
                    date=att_date,
                    status=status,
                    remarks="Regular attendance"
                )
                db.add(att_record)
        db.commit()

        # --- Phase 10 Seeding ---
        
        # Create a Class Fee Config for Grade 1:
        # "August 2026 Tuition and Term Fee", Month: "2026-08", Due Date: "2026-08-10", Late Fine: ₹10 per day.
        # Heads: "Tuition Fee": 1000, "Lab Fee": 200. Total: 1200.
        # All Grade 1 students (assigned or unassigned) get this fee record.
        
        aug_config = models.ClassFeeConfig(
            class_id=classrooms["Class 1-A"].id,
            title="August 2026 Tuition and Term Fee",
            month="2026-08",
            due_date="2026-08-10"
        )
        db.add(aug_config)
        db.commit()
        db.refresh(aug_config)

        aug_heads = [
            ("Tuition Fee", 1000),
            ("Lab Fee", 200)
        ]
        for name, amt in aug_heads:
            db_item = models.FeeConfigItem(
                class_fee_config_id=aug_config.id,
                head_name=name,
                amount=amt
            )
            db.add(db_item)
        db.commit()

        # Instantiate for ALL Grade 1 student profiles (where grade == "1")
        grade1_students = db.query(models.StudentProfile).filter(models.StudentProfile.grade == "1").all()
        for student in grade1_students:
            fee_rec = models.FeeRecord(
                student_profile_id=student.id,
                session_id=session_active.id,
                class_fee_config_id=aug_config.id,
                title=aug_config.title,
                amount_due=1200,
                due_date=aug_config.due_date,
                discount=0,
                paid_amount=0,
                status="Pending"
            )
            db.add(fee_rec)
            db.commit()
            db.refresh(fee_rec)

            for name, amt in aug_heads:
                rec_item = models.FeeRecordItem(
                    fee_record_id=fee_rec.id,
                    head_name=name,
                    amount=amt
                )
                db.add(rec_item)
            db.commit()

        # Add a payment receipt for student1 (partial payment of ₹500 on 2026-08-12)
        s1_profile = db.query(models.StudentProfile).filter(models.StudentProfile.registration_number == "REG-2024-0001").first()
        s1_fee_rec = db.query(models.FeeRecord).filter(
            models.FeeRecord.student_profile_id == s1_profile.id,
            models.FeeRecord.class_fee_config_id == aug_config.id
        ).first()

        s1_pay = models.FeePayment(
            fee_record_id=s1_fee_rec.id,
            amount_paid=500,
            discount=0,
            receipt_number="REC-FEE-2026-00001",
            additional_fee_head="Late Fine",
            additional_fee_amount=20,  # ₹20 late fine applied manually
            remarks="Partial payment",
            payment_date="2026-08-12",
            payment_method="UPI"
        )
        db.add(s1_pay)
        s1_fee_rec.paid_amount = 500
        s1_fee_rec.status = "Partially Paid"
        db.commit()

        # Create a future month Class Fee Config for Grade 1: "October 2026 Fee", Month: "2026-10", Due Date: "2026-10-15". Heads: "Tuition Fee": ₹1000. Total: ₹1000.
        oct_config_in = schemas.ClassFeeConfigCreate(
            class_id=classrooms["Class 1-A"].id,
            title="October 2026 Fee",
            month="2026-10",
            due_date="2026-10-15",
            items=[
                schemas.FeeConfigItemCreate(head_name="Tuition Fee", amount=1000)
            ]
        )
        crud.create_class_fee_config(db, oct_config_in, session_active.id)

        # Seed midterm exam, midterm marks for Class 1-A
        exam_midterm = models.Exam(
            name="Midterm Exam",
            session_id=session_active.id
        )
        db.add(exam_midterm)
        db.commit()
        db.refresh(exam_midterm)

        # Seed marks for student 1 and 2 in all 4 subjects
        for sp in student_profiles[:2]:
            for sub in subjects:
                obtained = random.randint(70, 95)
                mark = models.Mark(
                    student_profile_id=sp.id,
                    exam_id=exam_midterm.id,
                    subject_id=sub.id,
                    marks_obtained=obtained,
                    max_marks=100
                )
                db.add(mark)
        db.commit()

        # Seed assignments for class 1-A
        assign_1 = models.Assignment(
            title="Math Homework 1",
            description="Complete exercises 1 to 5 on page 42.",
            due_date=(today_date + timedelta(days=3)).strftime("%Y-%m-%d"),
            class_id=classrooms["Class 1-A"].id,
            teacher_id=teachers[0][0].id,
            session_id=session_active.id
        )
        assign_2 = models.Assignment(
            title="Science Lab Report",
            description="Submit the lab report on photosynthesis experiment.",
            due_date=(today_date + timedelta(days=5)).strftime("%Y-%m-%d"),
            class_id=classrooms["Class 1-A"].id,
            teacher_id=teachers[0][0].id,
            session_id=session_active.id
        )
        db.add(assign_1)
        db.add(assign_2)
        db.commit()

        # Seed timetable slots for class 1-A
        slots_data = [
            ("Monday", "09:00", "10:00", subjects[0].id, teachers[0][0].id),
            ("Monday", "10:00", "11:00", subjects[1].id, teachers[1][0].id),
            ("Tuesday", "09:00", "10:00", subjects[2].id, teachers[2][0].id),
            ("Tuesday", "10:00", "11:00", subjects[3].id, teachers[3][0].id),
        ]
        for day, start, end, sub_id, teach_id in slots_data:
            slot = models.TimetableSlot(
                class_id=classrooms["Class 1-A"].id,
                subject_id=sub_id,
                teacher_id=teach_id,
                day_of_week=day,
                start_time=start,
                end_time=end
            )
            db.add(slot)
        db.commit()

        print("Database reset and Phase 10 seed completed successfully!")

    finally:
        db.close()

if __name__ == "__main__":
    seed()
