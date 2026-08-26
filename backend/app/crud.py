from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from . import models, schemas
from .auth import get_password_hash
from typing import List
import random

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def get_users(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.User).offset(skip).limit(limit).all()

def create_user(db: Session, user: schemas.UserCreate):
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        hashed_password=hashed_password,
        first_name=user.first_name,
        last_name=user.last_name,
        role=user.role
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def update_user(db: Session, user_id: int, user_update: schemas.UserUpdate):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if db_user:
        update_data = user_update.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_user, key, value)
        db.commit()
        db.refresh(db_user)
    return db_user

def delete_user(db: Session, user_id: int):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if db_user:
        db.delete(db_user)
        db.commit()
    return db_user

def get_classes(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.ClassRoom).offset(skip).limit(limit).all()

def create_class(db: Session, classroom: schemas.ClassRoomCreate):
    db_class = models.ClassRoom(**classroom.model_dump())
    db.add(db_class)
    db.commit()
    db.refresh(db_class)
    return db_class

def update_class(db: Session, class_id: int, class_update: schemas.ClassRoomUpdate):
    db_class = db.query(models.ClassRoom).filter(models.ClassRoom.id == class_id).first()
    if db_class:
        update_data = class_update.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_class, key, value)
        db.commit()
        db.refresh(db_class)
    return db_class

def delete_class(db: Session, class_id: int):
    db_class = db.query(models.ClassRoom).filter(models.ClassRoom.id == class_id).first()
    if db_class:
        db.delete(db_class)
        db.commit()
    return db_class

def link_parent_to_student(db: Session, student_id: int, parent_data: schemas.ParentLinkCreate):
    parent_user = db.query(models.User).filter(models.User.email == parent_data.email).first()
    if not parent_user:
        parent_user = models.User(
            email=parent_data.email,
            hashed_password=get_password_hash(parent_data.password),
            first_name=parent_data.first_name,
            last_name=parent_data.last_name,
            role=models.RoleEnum.parent
        )
        db.add(parent_user)
        db.commit()
        db.refresh(parent_user)
    
    parent_profile = db.query(models.ParentProfile).filter(models.ParentProfile.user_id == parent_user.id).first()
    if not parent_profile:
        parent_profile = models.ParentProfile(user_id=parent_user.id)
        db.add(parent_profile)
        db.commit()
        db.refresh(parent_profile)
        
    student_profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_id).first()
    if not student_profile:
        student_profile = models.StudentProfile(user_id=student_id)
        db.add(student_profile)
    
    student_profile.parent_id = parent_profile.id
    db.commit()
    db.refresh(student_profile)
    
    return parent_user

def get_parent_children(db: Session, parent_user_id: int):
    parent_profile = db.query(models.ParentProfile).filter(models.ParentProfile.user_id == parent_user_id).first()
    if not parent_profile:
        return []
    children_profiles = db.query(models.StudentProfile).filter(models.StudentProfile.parent_id == parent_profile.id).all()
    user_ids = [p.user_id for p in children_profiles]
    if not user_ids: return []
    return db.query(models.User).filter(models.User.id.in_(user_ids)).all()

def get_student_parent_info(db: Session, student_user_id: int):
    student_profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user_id).first()
    if not student_profile or not student_profile.parent_id:
        return None
    parent_profile = db.query(models.ParentProfile).filter(models.ParentProfile.id == student_profile.parent_id).first()
    if not parent_profile:
        return None
    user = parent_profile.user
    return {
        "id": user.id,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "phone": user.phone
    }

def update_student_parent(db: Session, student_user_id: int, parent_data: schemas.ParentUpdateData):
    student_profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user_id).first()
    if not student_profile or not student_profile.parent_id:
        return None
    parent_profile = db.query(models.ParentProfile).filter(models.ParentProfile.id == student_profile.parent_id).first()
    if not parent_profile:
        return None
    user = parent_profile.user
    update_dict = parent_data.model_dump(exclude_unset=True)
    for k, v in update_dict.items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return {
        "id": user.id,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "phone": user.phone
    }

def update_own_profile(db: Session, user_id: int, profile_data: schemas.ProfileSelfUpdate):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        return None
    update_dict = profile_data.model_dump(exclude_unset=True)
    if "password" in update_dict:
        user.hashed_password = get_password_hash(update_dict.pop("password"))
    for k, v in update_dict.items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user

def get_classmates(db: Session, student_user_id: int):
    student_profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user_id).first()
    if not student_profile or not student_profile.class_id:
        return []
    classmates_profiles = db.query(models.StudentProfile).filter(
        models.StudentProfile.class_id == student_profile.class_id,
        models.StudentProfile.user_id != student_user_id
    ).all()
    res = []
    for p in classmates_profiles:
        u = p.user
        res.append({
            "id": u.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "roll_number": p.roll_number,
            "registration_number": p.registration_number
        })
    return res

def create_session(db: Session, session: schemas.AcademicSessionCreate):
    db_sess = models.AcademicSession(**session.model_dump())
    db.add(db_sess)
    db.commit()
    db.refresh(db_sess)
    return db_sess

def get_sessions(db: Session):
    return db.query(models.AcademicSession).all()

def get_session(db: Session, session_id: int):
    return db.query(models.AcademicSession).filter(models.AcademicSession.id == session_id).first()

def update_session(db: Session, session_id: int, session_data: schemas.AcademicSessionUpdate):
    db_sess = db.query(models.AcademicSession).filter(models.AcademicSession.id == session_id).first()
    if db_sess:
        for k, v in session_data.model_dump(exclude_unset=True).items():
            setattr(db_sess, k, v)
        db.commit()
        db.refresh(db_sess)
    return db_sess

def activate_session(db: Session, session_id: int):
    db.query(models.AcademicSession).update({"is_active": False})
    db_sess = db.query(models.AcademicSession).filter(models.AcademicSession.id == session_id).first()
    if db_sess:
        db_sess.is_active = True
        db.commit()
        db.refresh(db_sess)
    return db_sess

def create_assignment(db: Session, assignment: schemas.AssignmentCreate, teacher_id: int):
    active_session = db.query(models.AcademicSession).filter(models.AcademicSession.is_active == True).first()
    session_id = active_session.id if active_session else None

    db_assignment = models.Assignment(
        **assignment.model_dump(),
        teacher_id=teacher_id,
        session_id=session_id
    )
    db.add(db_assignment)
    db.commit()
    db.refresh(db_assignment)
    
    teacher = db.query(models.User).filter(models.User.id == teacher_id).first()
    db_assignment.teacher_name = f"{teacher.first_name} {teacher.last_name}"
    return db_assignment

def get_assignments_by_class(db: Session, class_id: int):
    assignments = db.query(models.Assignment).filter(models.Assignment.class_id == class_id).all()
    for a in assignments:
        a.teacher_name = f"{a.teacher.first_name} {a.teacher.last_name}" if a.teacher else None
    return assignments

def get_assignments_for_student(db: Session, student_user_id: int):
    profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user_id).first()
    if not profile or not profile.class_id:
        return []
    return get_assignments_by_class(db, profile.class_id)

def update_assignment(db: Session, assignment_id: int, assignment_data: schemas.AssignmentUpdate):
    a = db.query(models.Assignment).filter(models.Assignment.id == assignment_id).first()
    if a:
        for k, v in assignment_data.model_dump(exclude_unset=True).items():
            setattr(a, k, v)
        db.commit()
        db.refresh(a)
        a.teacher_name = f"{a.teacher.first_name} {a.teacher.last_name}" if a.teacher else None
    return a

def delete_assignment(db: Session, assignment_id: int):
    a = db.query(models.Assignment).filter(models.Assignment.id == assignment_id).first()
    if a:
        db.delete(a)
        db.commit()
    return a

def get_students_by_session(db: Session, session_id: int):
    enrollments = db.query(models.StudentSessionEnrollment).filter(models.StudentSessionEnrollment.session_id == session_id).all()
    res = []
    for e in enrollments:
        u = e.student_profile.user
        c = e.classroom
        s = e.session
        res.append({
            "id": e.id,
            "student_name": f"{u.first_name} {u.last_name}",
            "class_name": f"{c.grade}-{c.section}" if c else "",
            "session_name": s.name if s else "",
            "roll_number": e.roll_number,
            "status": e.status
        })
    return res

def promote_students(db: Session, promotion_request: schemas.PromotionRequest):
    for action in promotion_request.actions:
        profile = db.query(models.StudentProfile).filter(models.StudentProfile.id == action.student_profile_id).first()
        if not profile:
            continue
        
        status = models.EnrollmentStatusEnum.promoted if action.action == "promote" else models.EnrollmentStatusEnum.repeated
        
        if action.action == "promote" and promotion_request.target_class_id:
            profile.class_id = promotion_request.target_class_id
            target_cls = promotion_request.target_class_id
        else:
            target_cls = profile.class_id

        enrollment = models.StudentSessionEnrollment(
            student_profile_id=profile.id,
            session_id=promotion_request.target_session_id,
            class_id=target_cls,
            roll_number=profile.roll_number,
            status=status
        )
        db.add(enrollment)
    db.commit()
    return {"detail": "Promotion processed"}

def get_children_detail(db: Session, parent_user_id: int):
    parent_profile = db.query(models.ParentProfile).filter(models.ParentProfile.user_id == parent_user_id).first()
    if not parent_profile:
        return []
    children_profiles = db.query(models.StudentProfile).filter(models.StudentProfile.parent_id == parent_profile.id).all()
    res = []
    for p in children_profiles:
        u = p.user
        c = p.classroom
        res.append({
            "id": u.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "class_name": f"{c.grade}-{c.section}" if c else None,
            "roll_number": p.roll_number,
            "registration_number": p.registration_number
        })
    return res

def get_students_for_teacher(db: Session, teacher_user_id: int):
    teacher_profile = db.query(models.TeacherProfile).filter(models.TeacherProfile.user_id == teacher_user_id).first()
    if not teacher_profile or not teacher_profile.class_id:
        students = db.query(models.StudentProfile).all()
    else:
        students = db.query(models.StudentProfile).filter(models.StudentProfile.class_id == teacher_profile.class_id).all()
    
    res = []
    for p in students:
        u = p.user
        c = p.classroom
        res.append({
            "id": p.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "registration_number": p.registration_number,
            "roll_number": p.roll_number,
            "class_name": f"{c.grade}-{c.section}" if c else None,
            "grade": p.grade
        })
    return res

def create_attendance(db: Session, attendance: schemas.AttendanceCreate):
    db_att = models.AttendanceRecord(**attendance.model_dump())
    db.add(db_att)
    db.commit()
    db.refresh(db_att)
    return db_att

def get_attendance_for_student(db: Session, student_profile_id: int):
    return db.query(models.AttendanceRecord).filter(models.AttendanceRecord.student_profile_id == student_profile_id).all()

def create_fee_record(db: Session, fee: schemas.FeeRecordCreate):
    db_fee = models.FeeRecord(**fee.model_dump())
    db.add(db_fee)
    db.commit()
    db.refresh(db_fee)
    return db_fee

def get_fees_for_student(db: Session, student_profile_id: int):
    return db.query(models.FeeRecord).filter(models.FeeRecord.student_profile_id == student_profile_id).all()

def record_fee_payment(db: Session, payment: schemas.FeePaymentCreate, fee_record_id: int):
    db_payment = models.FeePayment(**payment.model_dump(), fee_record_id=fee_record_id)
    db.add(db_payment)
    db.commit()
    db.refresh(db_payment)
    
    fee_record = db.query(models.FeeRecord).filter(models.FeeRecord.id == fee_record_id).first()
    if fee_record:
        total_paid = sum(p.amount_paid for p in fee_record.payments)
        if total_paid >= fee_record.amount_due:
            fee_record.status = "Paid"
        db.commit()
        db.refresh(fee_record)
        
    return db_payment

def create_subject(db: Session, subject: schemas.SubjectCreate):
    db_sub = models.Subject(**subject.model_dump())
    db.add(db_sub)
    db.commit()
    db.refresh(db_sub)
    return db_sub

def create_exam(db: Session, exam: schemas.ExamCreate):
    db_exam = models.Exam(**exam.model_dump())
    db.add(db_exam)
    db.commit()
    db.refresh(db_exam)
    return db_exam

def record_marks(db: Session, mark: schemas.MarkCreate):
    db_mark = models.Mark(**mark.model_dump())
    db.add(db_mark)
    db.commit()
    db.refresh(db_mark)
    return db_mark

def get_marks_for_student(db: Session, student_profile_id: int):
    return db.query(models.Mark).filter(models.Mark.student_profile_id == student_profile_id).all()

def admit_student(db: Session, admission_data: schemas.AdmissionCreate, active_session_id: int):
    hashed_password = get_password_hash(admission_data.password)
    student_user = models.User(
        email=admission_data.email,
        hashed_password=hashed_password,
        first_name=admission_data.first_name,
        last_name=admission_data.last_name,
        role=models.RoleEnum.student
    )
    db.add(student_user)
    db.commit()
    db.refresh(student_user)
    
    parent_id = None
    if admission_data.parent_email:
        parent_user = db.query(models.User).filter(models.User.email == admission_data.parent_email).first()
        if parent_user:
            parent_profile = db.query(models.ParentProfile).filter(models.ParentProfile.user_id == parent_user.id).first()
            if not parent_profile:
                parent_profile = models.ParentProfile(user_id=parent_user.id)
                db.add(parent_profile)
                db.commit()
                db.refresh(parent_profile)
            parent_id = parent_profile.id

    year = datetime.now().year
    prefix = f"REG-{year}-"
    max_reg = db.query(func.max(models.StudentProfile.registration_number)).filter(models.StudentProfile.registration_number.like(f"{prefix}%")).scalar()
    if max_reg:
        seq = int(max_reg.split("-")[-1]) + 1
    else:
        seq = 1
    reg_num = f"{prefix}{seq:04d}"

    student_profile = models.StudentProfile(
        user_id=student_user.id,
        class_id=None,
        roll_number=None,
        registration_number=reg_num,
        grade=admission_data.grade,
        parent_id=parent_id
    )
    db.add(student_profile)
    db.commit()
    db.refresh(student_profile)
    
    if active_session_id:
        enrollment = models.StudentSessionEnrollment(
            student_profile_id=student_profile.id,
            session_id=active_session_id,
            class_id=None,
            roll_number=None,
            status=models.EnrollmentStatusEnum.active
        )
        db.add(enrollment)
        db.commit()
        
    return student_user

def bulk_enroll_students(db: Session, session_id: int):
    students = db.query(models.StudentProfile).filter(models.StudentProfile.class_id.isnot(None)).all()
    count = 0
    for student in students:
        existing = db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.student_profile_id == student.id,
            models.StudentSessionEnrollment.session_id == session_id
        ).first()
        if not existing:
            enrollment = models.StudentSessionEnrollment(
                student_profile_id=student.id,
                session_id=session_id,
                class_id=student.class_id,
                roll_number=student.roll_number,
                status=models.EnrollmentStatusEnum.active
            )
            db.add(enrollment)
            count += 1
    db.commit()
    return count

def assign_teacher_schedule(db: Session, schedule_data: schemas.TeacherClassSubjectCreate):
    db_schedule = models.TeacherClassSubject(**schedule_data.model_dump())
    db.add(db_schedule)
    db.commit()
    db.refresh(db_schedule)
    return db_schedule

def get_class_schedule(db: Session, class_id: int):
    return db.query(models.TeacherClassSubject).filter(models.TeacherClassSubject.class_id == class_id).all()

def get_historical_students(db: Session, session_id: int):
    return get_students_by_session(db, session_id)

def get_historical_marks(db: Session, session_id: int):
    exams = db.query(models.Exam).filter(models.Exam.session_id == session_id).all()
    exam_ids = [e.id for e in exams]
    if not exam_ids:
        return []
    return db.query(models.Mark).filter(models.Mark.exam_id.in_(exam_ids)).all()

def get_subjects(db: Session):
    return db.query(models.Subject).all()

def delete_subject(db: Session, subject_id: int):
    sub = db.query(models.Subject).filter(models.Subject.id == subject_id).first()
    if sub:
        db.delete(sub)
        db.commit()
    return sub

def create_timetable_slot(db: Session, slot: schemas.TimetableSlotCreate):
    db_slot = models.TimetableSlot(**slot.model_dump())
    db.add(db_slot)
    db.commit()
    db.refresh(db_slot)
    return db_slot

def get_timetable_for_class(db: Session, class_id: int):
    return db.query(models.TimetableSlot).filter(models.TimetableSlot.class_id == class_id).all()

def delete_timetable_slot(db: Session, slot_id: int):
    slot = db.query(models.TimetableSlot).filter(models.TimetableSlot.id == slot_id).first()
    if slot:
        db.delete(slot)
        db.commit()
    return slot

def update_class_teacher(db: Session, class_id: int, teacher_id: int):
    classroom = db.query(models.ClassRoom).filter(models.ClassRoom.id == class_id).first()
    if classroom:
        classroom.class_teacher_id = teacher_id
        db.commit()
        db.refresh(classroom)
    return classroom

def enroll_students_in_class(db: Session, class_id: int, student_ids: List[int]):
    students = db.query(models.StudentProfile).filter(models.StudentProfile.user_id.in_(student_ids)).all()
    for student in students:
        student.class_id = class_id
    db.commit()
    return get_students_in_class(db, class_id)

def get_students_in_class(db: Session, class_id: int):
    profiles = db.query(models.StudentProfile).filter(models.StudentProfile.class_id == class_id).all()
    profiles.sort(key=lambda x: int(x.roll_number) if (x.roll_number and x.roll_number.isdigit()) else 999)
    return [p.user for p in profiles]

def get_attendance_by_class_and_date(db: Session, class_id: int, date: str):
    records = db.query(models.AttendanceRecord).join(models.StudentProfile).filter(
        models.StudentProfile.class_id == class_id,
        models.AttendanceRecord.date == date
    ).all()
    res = []
    for r in records:
        u = r.student_profile.user
        res.append({
            "id": r.id,
            "student_profile_id": r.student_profile_id,
            "student_name": f"{u.first_name} {u.last_name}",
            "date": r.date,
            "status": r.status,
            "remarks": r.remarks
        })
    return res

def save_bulk_attendance(db: Session, class_id: int, bulk_data: schemas.BulkAttendanceCreate):
    date = bulk_data.date
    for record in bulk_data.records:
        existing = db.query(models.AttendanceRecord).filter(
            models.AttendanceRecord.student_profile_id == record.student_profile_id,
            models.AttendanceRecord.date == date
        ).first()
        if existing:
            existing.status = record.status
            existing.remarks = record.remarks
        else:
            new_record = models.AttendanceRecord(
                student_profile_id=record.student_profile_id,
                date=date,
                status=record.status,
                remarks=record.remarks
            )
            db.add(new_record)
    db.commit()
    return get_attendance_by_class_and_date(db, class_id, date)

def get_students_by_grade(db: Session, grade: str):
    profiles = db.query(models.StudentProfile).outerjoin(models.ClassRoom).filter(
        (models.StudentProfile.grade == grade) | (models.ClassRoom.grade == grade)
    ).all()
    res = []
    for p in profiles:
        u = p.user
        c = p.classroom
        res.append({
            "id": p.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "registration_number": p.registration_number,
            "roll_number": p.roll_number,
            "class_name": f"{c.grade}-{c.section}" if c else None,
            "grade": p.grade
        })
    return res

def assign_students_to_section(db: Session, student_profile_ids: List[int], class_id: int):
    active_session = db.query(models.AcademicSession).filter(models.AcademicSession.is_active == True).first()
    
    # Get all current students in this class section
    current_students = db.query(models.StudentProfile).filter(models.StudentProfile.class_id == class_id).all()
    
    # For any students not in student_profile_ids, set their class_id = None and roll_number = None
    for p in current_students:
        if p.id not in student_profile_ids:
            p.class_id = None
            p.roll_number = None
            if active_session:
                enrollment = db.query(models.StudentSessionEnrollment).filter(
                    models.StudentSessionEnrollment.student_profile_id == p.id,
                    models.StudentSessionEnrollment.session_id == active_session.id
                ).first()
                if enrollment:
                    enrollment.class_id = None
                    enrollment.roll_number = None
                    
    # For students in the list, set class_id to this class_id
    for student_id in student_profile_ids:
        p = db.query(models.StudentProfile).filter(models.StudentProfile.id == student_id).first()
        if p:
            p.class_id = class_id
            if active_session:
                enrollment = db.query(models.StudentSessionEnrollment).filter(
                    models.StudentSessionEnrollment.student_profile_id == p.id,
                    models.StudentSessionEnrollment.session_id == active_session.id
                ).first()
                if enrollment:
                    enrollment.class_id = class_id
                else:
                    enrollment = models.StudentSessionEnrollment(
                        student_profile_id=p.id,
                        session_id=active_session.id,
                        class_id=class_id,
                        roll_number=None,
                        status=models.EnrollmentStatusEnum.active
                    )
                    db.add(enrollment)
    db.commit()
    
    # Sort all students assigned to this class_id alphabetically by their name (first_name + last_name)
    class_students = db.query(models.StudentProfile).filter(models.StudentProfile.class_id == class_id).all()
    class_students.sort(key=lambda x: f"{x.user.first_name} {x.user.last_name}".lower())
    
    for i, p in enumerate(class_students, start=1):
        p.roll_number = str(i)
        if active_session:
            enrollment = db.query(models.StudentSessionEnrollment).filter(
                models.StudentSessionEnrollment.student_profile_id == p.id,
                models.StudentSessionEnrollment.session_id == active_session.id
            ).first()
            if enrollment:
                enrollment.roll_number = str(i)
    db.commit()
    return True

def get_student_attendance(db: Session, student_user_id: int):
    profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user_id).first()
    if not profile:
        return []
    return db.query(models.AttendanceRecord).filter(models.AttendanceRecord.student_profile_id == profile.id).all()

# --- Phase 10 Implementation ---

def create_class_fee_config(db: Session, config: schemas.ClassFeeConfigCreate, session_id: int):
    db_config = models.ClassFeeConfig(
        class_id=config.class_id,
        title=config.title,
        month=config.month,
        due_date=config.due_date
    )
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    
    total_amount = 0
    for item in config.items:
        db_item = models.FeeConfigItem(
            class_fee_config_id=db_config.id,
            head_name=item.head_name,
            amount=item.amount
        )
        db.add(db_item)
        total_amount += item.amount
    db.commit()
    db.refresh(db_config)
    
    students = db.query(models.StudentProfile).filter(models.StudentProfile.class_id == config.class_id).all()
    for student in students:
        db_record = models.FeeRecord(
            student_profile_id=student.id,
            session_id=session_id,
            class_fee_config_id=db_config.id,
            title=config.title,
            amount_due=total_amount,
            due_date=config.due_date,
            discount=0,
            paid_amount=0,
            status="Pending"
        )
        db.add(db_record)
        db.commit()
        db.refresh(db_record)
        
        for item in config.items:
            db_record_item = models.FeeRecordItem(
                fee_record_id=db_record.id,
                head_name=item.head_name,
                amount=item.amount
            )
            db.add(db_record_item)
        db.commit()
        
    return db_config

def get_class_fee_configs(db: Session):
    return db.query(models.ClassFeeConfig).all()

def update_class_fee_config(db: Session, config_id: int, config_data: schemas.ClassFeeConfigUpdate):
    db_config = db.query(models.ClassFeeConfig).filter(models.ClassFeeConfig.id == config_id).first()
    if not db_config:
        return None
    if config_data.title is not None:
        db_config.title = config_data.title
    if config_data.month is not None:
        db_config.month = config_data.month
    if config_data.due_date is not None:
        db_config.due_date = config_data.due_date
        
    if config_data.items is not None:
        db.query(models.FeeConfigItem).filter(models.FeeConfigItem.class_fee_config_id == config_id).delete()
        total_amount = 0
        for item in config_data.items:
            db_item = models.FeeConfigItem(
                class_fee_config_id=db_config.id,
                head_name=item.head_name,
                amount=item.amount
            )
            db.add(db_item)
            total_amount += item.amount
            
        # Update associated pending fee records
        pending_records = db.query(models.FeeRecord).filter(
            models.FeeRecord.class_fee_config_id == config_id,
            models.FeeRecord.status == "Pending"
        ).all()
        for record in pending_records:
            record.amount_due = total_amount
            if config_data.title: record.title = config_data.title
            if config_data.due_date: record.due_date = config_data.due_date
            
            db.query(models.FeeRecordItem).filter(models.FeeRecordItem.fee_record_id == record.id).delete()
            for item in config_data.items:
                db_record_item = models.FeeRecordItem(
                    fee_record_id=record.id,
                    head_name=item.head_name,
                    amount=item.amount
                )
                db.add(db_record_item)
    else:
        # Just update title/due_date on pending records if items didn't change
        pending_records = db.query(models.FeeRecord).filter(
            models.FeeRecord.class_fee_config_id == config_id,
            models.FeeRecord.status == "Pending"
        ).all()
        for record in pending_records:
            if config_data.title: record.title = config_data.title
            if config_data.due_date: record.due_date = config_data.due_date

    db.commit()
    db.refresh(db_config)
    return db_config

def delete_class_fee_config(db: Session, config_id: int):
    db_config = db.query(models.ClassFeeConfig).filter(models.ClassFeeConfig.id == config_id).first()
    if db_config:
        # Delete pending records associated with this config
        db.query(models.FeeRecord).filter(
            models.FeeRecord.class_fee_config_id == config_id,
            models.FeeRecord.status == "Pending"
        ).delete()
        db.delete(db_config)
        db.commit()
    return db_config

def get_student_fees(db: Session, student_profile_id: int, is_student_view: bool = False):
    query = db.query(models.FeeRecord).filter(models.FeeRecord.student_profile_id == student_profile_id)
    if is_student_view:
        today_str = datetime.now().strftime("%Y-%m-%d")
        query = query.filter(models.FeeRecord.due_date <= today_str)
    records = query.all()
    return records

def pay_fee_record(db: Session, fee_id: int, payment: schemas.FeePaymentCreate):
    fee_record = db.query(models.FeeRecord).filter(models.FeeRecord.id == fee_id).first()
    if not fee_record:
        return None
        
    total_due = fee_record.amount_due - (fee_record.discount or 0) - (fee_record.paid_amount or 0)
    
    discount_applied = max(0, min(payment.discount or 0, total_due))
    
    additional_fee_amt = payment.additional_fee_amount or 0
    effective_payment_to_dues = max(0, payment.amount_paid - additional_fee_amt)
    
    fee_record.discount = (fee_record.discount or 0) + discount_applied
    fee_record.paid_amount = (fee_record.paid_amount or 0) + effective_payment_to_dues
    
    year = datetime.now().year
    while True:
        rand_num = random.randint(10000, 99999)
        receipt_num = f"REC-FEE-{year}-{rand_num}"
        exists = db.query(models.FeePayment).filter(models.FeePayment.receipt_number == receipt_num).first()
        if not exists:
            break
            
    db_payment = models.FeePayment(
        fee_record_id=fee_id,
        amount_paid=payment.amount_paid,
        discount=discount_applied,
        receipt_number=receipt_num,
        additional_fee_head=payment.additional_fee_head,
        additional_fee_amount=additional_fee_amt,
        remarks=payment.remarks,
        payment_date=payment.payment_date or datetime.now().strftime("%Y-%m-%d"),
        payment_method=payment.payment_method
    )
    db.add(db_payment)
    db.commit()
    db.refresh(db_payment)
    
    remaining = fee_record.amount_due - fee_record.discount - fee_record.paid_amount
    if remaining <= 0:
        fee_record.status = "Paid"
    else:
        fee_record.status = "Partially Paid"
        
    db.commit()
    db.refresh(fee_record)
    
    return db_payment

def get_student_by_registration_number(db: Session, reg_num: str):
    profile = db.query(models.StudentProfile).filter(models.StudentProfile.registration_number == reg_num).first()
    if not profile:
        return None
    u = profile.user
    c = profile.classroom
    fees = get_student_fees(db, student_profile_id=profile.id, is_student_view=False)
    return {
        "student_profile_id": profile.id,
        "first_name": u.first_name,
        "last_name": u.last_name,
        "registration_number": profile.registration_number,
        "grade": profile.grade or "",
        "class_name": c.name if c else None,
        "fees": fees
    }

def create_notice(db: Session, notice: schemas.NoticeCreate, author_id: int):
    db_notice = models.Notice(**notice.model_dump(), created_by=author_id)
    db.add(db_notice)
    db.commit()
    db.refresh(db_notice)
    return db_notice

def get_notices(db: Session, target_audience: str = None, limit_days: int = 30):
    from datetime import datetime, timedelta
    query = db.query(models.Notice)
    if target_audience and target_audience != "admin":
        query = query.filter((models.Notice.target_audience == "all") | (models.Notice.target_audience == target_audience))
    
    # filter for last 30 days
    if limit_days > 0:
        thirty_days_ago = (datetime.utcnow() - timedelta(days=limit_days)).isoformat()
        query = query.filter(models.Notice.created_at >= thirty_days_ago)

    notices = query.order_by(models.Notice.created_at.desc()).all()
    res = []
    for n in notices:
        n_dict = n.__dict__.copy()
        n_dict["author_name"] = f"{n.author.first_name} {n.author.last_name}" if n.author else "Admin"
        res.append(n_dict)
    return res

def update_notice(db: Session, notice_id: int, notice: schemas.NoticeUpdate):
    db_notice = db.query(models.Notice).filter(models.Notice.id == notice_id).first()
    if db_notice:
        update_data = notice.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_notice, key, value)
        db.commit()
        db.refresh(db_notice)
    return db_notice

def delete_notice(db: Session, notice_id: int):
    db_notice = db.query(models.Notice).filter(models.Notice.id == notice_id).first()
    if db_notice:
        db.delete(db_notice)
        db.commit()
    return db_notice

def create_exam_timetable(db: Session, exam_data: schemas.ExamTimetableCreate, author_id: int):
    db_exam = models.ExamTimetable(**exam_data.model_dump(), created_by=author_id)
    db.add(db_exam)
    db.commit()
    db.refresh(db_exam)
    return db_exam

def get_exam_timetable_by_class(db: Session, class_id: int):
    exams = db.query(models.ExamTimetable).filter(models.ExamTimetable.class_id == class_id).order_by(models.ExamTimetable.exam_date.desc(), models.ExamTimetable.start_time.asc()).all()
    res = []
    for e in exams:
        e_dict = e.__dict__.copy()
        e_dict["subject_name"] = e.subject.name if e.subject else None
        e_dict["class_name"] = f"{e.classroom.grade}-{e.classroom.section}" if e.classroom else None
        e_dict["author_name"] = f"{e.author.first_name} {e.author.last_name}" if e.author else None
        res.append(e_dict)
    return res

def delete_exam_timetable(db: Session, exam_id: int):
    db_exam = db.query(models.ExamTimetable).filter(models.ExamTimetable.id == exam_id).first()
    if db_exam:
        db.delete(db_exam)
        db.commit()
    return db_exam


