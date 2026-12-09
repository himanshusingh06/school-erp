from sqlalchemy.orm import Session
from sqlalchemy import func, or_, inspect, text
from sqlalchemy.exc import IntegrityError
from datetime import datetime
from fastapi import HTTPException
from . import models, schemas
from .auth import get_password_hash
from typing import List, Optional
import random
import copy
import json
import os
from .website_defaults import DEFAULT_SITE_SETTINGS, DEFAULT_WEBSITE_POSTS, DEFAULT_WEBSITE_CARDS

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
    if not db_user:
        return None
    try:
        db.query(models.ClassRoom).filter(models.ClassRoom.class_teacher_id == user_id).update(
            {"class_teacher_id": None}, synchronize_session=False
        )
        db.query(models.TeacherClassSubject).filter(models.TeacherClassSubject.teacher_id == user_id).delete(synchronize_session=False)
        db.query(models.TimetableSlot).filter(models.TimetableSlot.teacher_id == user_id).delete(synchronize_session=False)
        db.query(models.Assignment).filter(models.Assignment.teacher_id == user_id).delete(synchronize_session=False)
        db.query(models.TeacherProfile).filter(models.TeacherProfile.user_id == user_id).delete(synchronize_session=False)

        parent_prof = db.query(models.ParentProfile).filter(models.ParentProfile.user_id == user_id).first()
        if parent_prof:
            db.query(models.StudentProfile).filter(models.StudentProfile.parent_id == parent_prof.id).update(
                {"parent_id": None}, synchronize_session=False
            )
            db.delete(parent_prof)

        student_prof = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == user_id).first()
        if student_prof:
            db.query(models.StudentSessionEnrollment).filter(models.StudentSessionEnrollment.student_profile_id == student_prof.id).delete(synchronize_session=False)
            db.query(models.AttendanceRecord).filter(models.AttendanceRecord.student_profile_id == student_prof.id).delete(synchronize_session=False)
            db.query(models.Mark).filter(models.Mark.student_profile_id == student_prof.id).delete(synchronize_session=False)
            for fee_rec in db.query(models.FeeRecord).filter(models.FeeRecord.student_profile_id == student_prof.id).all():
                db.query(models.FeePayment).filter(models.FeePayment.fee_record_id == fee_rec.id).delete(synchronize_session=False)
                db.delete(fee_rec)
            db.delete(student_prof)

        db.delete(db_user)
        db.commit()
        return db_user
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Cannot delete user because existing notices or exam records still reference them. Deactivate the user instead.",
        )

def get_classes(db: Session, session_id: Optional[int] = None, skip: int = 0, limit: int = 100):
    query = db.query(models.ClassRoom)
    if session_id:
        query = query.filter(models.ClassRoom.session_id == session_id)
    return query.offset(skip).limit(limit).all()

def create_class(db: Session, classroom: schemas.ClassRoomCreate, session_id: Optional[int] = None):
    data = classroom.model_dump()
    if not data.get("session_id") and session_id:
        data["session_id"] = session_id
    db_class = models.ClassRoom(**data)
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
    if not db_class:
        return None
    try:
        db.query(models.StudentProfile).filter(models.StudentProfile.class_id == class_id).update(
            {"class_id": None}, synchronize_session=False
        )
        db.query(models.TeacherProfile).filter(models.TeacherProfile.class_id == class_id).update(
            {"class_id": None}, synchronize_session=False
        )
        db.query(models.Subject).filter(models.Subject.class_id == class_id).update(
            {"class_id": None}, synchronize_session=False
        )
        db.query(models.StudentSessionEnrollment).filter(models.StudentSessionEnrollment.class_id == class_id).update(
            {"class_id": None}, synchronize_session=False
        )
        db.query(models.TimetableSlot).filter(models.TimetableSlot.class_id == class_id).delete(synchronize_session=False)
        db.query(models.TeacherClassSubject).filter(models.TeacherClassSubject.class_id == class_id).delete(synchronize_session=False)
        db.query(models.Assignment).filter(models.Assignment.class_id == class_id).delete(synchronize_session=False)
        db.query(models.ExamTimetable).filter(models.ExamTimetable.class_id == class_id).delete(synchronize_session=False)

        for cfg in db.query(models.ClassFeeConfig).filter(models.ClassFeeConfig.class_id == class_id).all():
            delete_class_fee_config(db, cfg.id)

        db.delete(db_class)
        db.commit()
        return db_class
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Cannot delete class while dependent academic records exist.")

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

def get_classmates(db: Session, student_user_id: int, session_id: int):
    student_profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user_id).first()
    if not student_profile:
        return []
    enrollment = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.student_profile_id == student_profile.id,
        models.StudentSessionEnrollment.session_id == session_id
    ).first()
    if not enrollment or not enrollment.class_id:
        return []
    
    classmates_enrollments = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.class_id == enrollment.class_id,
        models.StudentSessionEnrollment.session_id == session_id,
        models.StudentSessionEnrollment.student_profile_id != student_profile.id
    ).all()
    
    res = []
    for e in classmates_enrollments:
        p = e.student_profile
        u = p.user
        res.append({
            "id": u.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "roll_number": e.roll_number,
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

def create_assignment(db: Session, assignment: schemas.AssignmentCreate, teacher_id: int, session_id: int):
    db_assignment = models.Assignment(
        **assignment.model_dump(),
        teacher_id=teacher_id,
        session_id=session_id
    )
    db.add(db_assignment)
    db.commit()
    db.refresh(db_assignment)
    
    teacher = db.query(models.User).filter(models.User.id == teacher_id).first()
    db_assignment.teacher_name = f"{teacher.first_name} {teacher.last_name}" if teacher else ""
    return db_assignment

def get_assignments_by_class(db: Session, class_id: int, session_id: int):
    assignments = db.query(models.Assignment).filter(
        models.Assignment.class_id == class_id,
        models.Assignment.session_id == session_id
    ).all()
    for a in assignments:
        a.teacher_name = f"{a.teacher.first_name} {a.teacher.last_name}" if a.teacher else None
    return assignments

def get_assignments_for_student(db: Session, student_user_id: int, session_id: int):
    profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user_id).first()
    if not profile:
        return []
    enrollment = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.student_profile_id == profile.id,
        models.StudentSessionEnrollment.session_id == session_id
    ).first()
    if not enrollment or not enrollment.class_id:
        return []
    return get_assignments_by_class(db, enrollment.class_id, session_id)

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
        p = e.student_profile
        u = p.user if p else None
        c = e.classroom
        s = e.session
        res.append({
            "id": e.id,
            "student_profile_id": p.id if p else None,
            "student_name": f"{u.first_name} {u.last_name}" if u else "Unknown Student",
            "first_name": u.first_name if u else "",
            "last_name": u.last_name if u else "",
            "email": u.email if u else "",
            "registration_number": p.registration_number if p else "",
            "class_id": e.class_id,
            "class_name": f"{c.grade}-{c.section}" if c else "Unassigned",
            "grade": c.grade if c else "",
            "section": c.section if c else "",
            "session_id": e.session_id,
            "session_name": s.name if s else "",
            "roll_number": e.roll_number or (p.roll_number if p else ""),
            "status": e.status.value if hasattr(e.status, 'value') else str(e.status)
        })
    return res

def promote_students(db: Session, promotion_request: schemas.PromotionRequest):
    source_session_id = promotion_request.source_session_id
    target_session_id = promotion_request.target_session_id

    if source_session_id == target_session_id:
        raise HTTPException(status_code=400, detail="Source and target sessions cannot be identical.")

    # 1. Verify existence of Source and Target Academic Sessions
    source_session = db.query(models.AcademicSession).filter(models.AcademicSession.id == source_session_id).first()
    if not source_session:
        raise HTTPException(status_code=404, detail=f"Source Academic Session (ID: {source_session_id}) not found.")

    target_session = db.query(models.AcademicSession).filter(models.AcademicSession.id == target_session_id).first()
    if not target_session:
        raise HTTPException(status_code=404, detail=f"Target Academic Session (ID: {target_session_id}) not found. Please select a valid destination academic session.")

    # Validate global request-level target class ID if provided
    request_target_class_id = promotion_request.target_class_id
    if request_target_class_id:
        cls_exists = db.query(models.ClassRoom).filter(models.ClassRoom.id == request_target_class_id).first()
        if not cls_exists:
            request_target_class_id = None

    processed_details = []
    try:
        for action in promotion_request.actions:
            profile = db.query(models.StudentProfile).filter(models.StudentProfile.id == action.student_profile_id).first()
            if not profile:
                continue
            
            action_str = (action.action or "promote").lower()
            
            if action_str == "promote":
                source_status = models.EnrollmentStatusEnum.promoted
            elif action_str == "repeat":
                source_status = models.EnrollmentStatusEnum.repeated
            elif action_str == "transfer":
                source_status = models.EnrollmentStatusEnum.transferred
            elif action_str == "discontinue":
                source_status = models.EnrollmentStatusEnum.discontinued
            else:
                source_status = models.EnrollmentStatusEnum.promoted

            # Update source enrollment status
            source_enrollment = db.query(models.StudentSessionEnrollment).filter(
                models.StudentSessionEnrollment.student_profile_id == profile.id,
                models.StudentSessionEnrollment.session_id == source_session_id
            ).first()
            
            if source_enrollment:
                source_enrollment.status = source_status

            if action_str in ["transfer", "discontinue"]:
                processed_details.append({
                    "student_profile_id": profile.id,
                    "action": action_str,
                    "target_session_id": target_session_id,
                    "target_class_id": None,
                    "roll_number": None,
                    "note": "Source status updated, target enrollment omitted."
                })
                continue

            # Determine target class ID safely
            source_class_id = source_enrollment.class_id if source_enrollment else profile.class_id
            raw_target_class_id = action.target_class_id or request_target_class_id or source_class_id

            # Verify classroom existence
            target_class_id = raw_target_class_id
            if target_class_id:
                cls_obj = db.query(models.ClassRoom).filter(models.ClassRoom.id == target_class_id).first()
                if not cls_obj:
                    target_class_id = source_class_id

            target_enrollment = db.query(models.StudentSessionEnrollment).filter(
                models.StudentSessionEnrollment.student_profile_id == profile.id,
                models.StudentSessionEnrollment.session_id == target_session_id
            ).first()

            roll_num = action.roll_number
            if not roll_num:
                if target_enrollment and target_enrollment.roll_number:
                    roll_num = target_enrollment.roll_number
                else:
                    count = db.query(models.StudentSessionEnrollment).filter(
                        models.StudentSessionEnrollment.session_id == target_session_id,
                        models.StudentSessionEnrollment.class_id == target_class_id
                    ).count()
                    roll_num = str(count + 1)

            if target_enrollment:
                target_enrollment.class_id = target_class_id
                target_enrollment.roll_number = roll_num
                target_enrollment.status = models.EnrollmentStatusEnum.active
            else:
                target_enrollment = models.StudentSessionEnrollment(
                    student_profile_id=profile.id,
                    session_id=target_session_id,
                    class_id=target_class_id,
                    roll_number=roll_num,
                    status=models.EnrollmentStatusEnum.active
                )
                db.add(target_enrollment)
                
            processed_details.append({
                "student_profile_id": profile.id,
                "action": action_str,
                "target_session_id": target_session_id,
                "target_class_id": target_class_id,
                "roll_number": roll_num
            })

        db.commit()
        return {
            "detail": "Promotion processed successfully",
            "count": len(processed_details),
            "results": processed_details
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Promotion failed and transaction rolled back: {str(e)}")

def get_children_detail(db: Session, parent_user_id: int, session_id: int):
    parent_profile = db.query(models.ParentProfile).filter(models.ParentProfile.user_id == parent_user_id).first()
    if not parent_profile:
        return []
    children_profiles = db.query(models.StudentProfile).filter(models.StudentProfile.parent_id == parent_profile.id).all()
    res = []
    for p in children_profiles:
        u = p.user
        enrollment = db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.student_profile_id == p.id,
            models.StudentSessionEnrollment.session_id == session_id
        ).first()
        c = enrollment.classroom if enrollment else None
        res.append({
            "id": u.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "class_name": f"{c.grade}-{c.section}" if c else None,
            "roll_number": enrollment.roll_number if enrollment else None,
            "registration_number": p.registration_number
        })
    return res

def get_students_for_teacher(db: Session, teacher_user_id: int, session_id: int):
    teacher_profile = db.query(models.TeacherProfile).filter(models.TeacherProfile.user_id == teacher_user_id).first()
    if not teacher_profile or not teacher_profile.class_id:
        enrollments = db.query(models.StudentSessionEnrollment).filter(models.StudentSessionEnrollment.session_id == session_id).all()
    else:
        enrollments = db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.class_id == teacher_profile.class_id,
            models.StudentSessionEnrollment.session_id == session_id
        ).all()
    
    res = []
    for e in enrollments:
        p = e.student_profile
        u = p.user
        c = e.classroom
        res.append({
            "id": p.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "registration_number": p.registration_number,
            "roll_number": e.roll_number,
            "class_name": f"{c.grade}-{c.section}" if c else None,
            "grade": c.grade if c else p.grade
        })
    return res

def create_attendance(db: Session, attendance: schemas.AttendanceCreate, session_id: int):
    db_att = models.AttendanceRecord(
        student_profile_id=attendance.student_profile_id,
        session_id=session_id,
        date=attendance.date,
        status=attendance.status,
        remarks=attendance.remarks
    )
    db.add(db_att)
    db.commit()
    db.refresh(db_att)
    return db_att

def get_attendance_for_student(db: Session, student_profile_id: int, session_id: Optional[int] = None):
    query = db.query(models.AttendanceRecord).filter(models.AttendanceRecord.student_profile_id == student_profile_id)
    if session_id:
        query = query.filter(models.AttendanceRecord.session_id == session_id)
    return query.all()

def create_fee_record(db: Session, fee: schemas.FeeRecordCreate):
    db_fee = models.FeeRecord(**fee.model_dump())
    db.add(db_fee)
    db.commit()
    db.refresh(db_fee)
    return db_fee

def get_fees_for_student(db: Session, student_profile_id: int, session_id: Optional[int] = None):
    query = db.query(models.FeeRecord).filter(models.FeeRecord.student_profile_id == student_profile_id)
    if session_id:
        query = query.filter(models.FeeRecord.session_id == session_id)
    return query.all()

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

def create_subject(db: Session, subject: schemas.SubjectCreate, session_id: Optional[int] = None):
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

def get_marks_for_student(db: Session, student_profile_id: int, session_id: Optional[int] = None):
    query = db.query(models.Mark).join(models.Exam)
    if session_id:
        query = query.filter(models.Exam.session_id == session_id)
    return query.filter(models.Mark.student_profile_id == student_profile_id).all()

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
    students = db.query(models.StudentProfile).all()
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

def assign_teacher_schedule(db: Session, schedule_data: schemas.TeacherClassSubjectCreate, session_id: int):
    db_schedule = models.TeacherClassSubject(
        **schedule_data.model_dump(),
        session_id=session_id
    )
    db.add(db_schedule)
    db.commit()
    db.refresh(db_schedule)
    return db_schedule

def get_class_schedule(db: Session, class_id: int, session_id: int):
    return db.query(models.TeacherClassSubject).filter(
        models.TeacherClassSubject.class_id == class_id,
        models.TeacherClassSubject.session_id == session_id
    ).all()

def get_historical_students(db: Session, session_id: int):
    return get_students_by_session(db, session_id)

def get_historical_marks(db: Session, session_id: int):
    exams = db.query(models.Exam).filter(models.Exam.session_id == session_id).all()
    exam_ids = [e.id for e in exams]
    if not exam_ids:
        return []
    return db.query(models.Mark).filter(models.Mark.exam_id.in_(exam_ids)).all()

def get_subjects(db: Session, session_id: Optional[int] = None):
    return db.query(models.Subject).all()

def delete_subject(db: Session, subject_id: int):
    sub = db.query(models.Subject).filter(models.Subject.id == subject_id).first()
    if not sub:
        return None
    try:
        db.query(models.TimetableSlot).filter(models.TimetableSlot.subject_id == subject_id).delete(synchronize_session=False)
        db.query(models.TeacherClassSubject).filter(models.TeacherClassSubject.subject_id == subject_id).delete(synchronize_session=False)
        db.query(models.ExamTimetable).filter(models.ExamTimetable.subject_id == subject_id).delete(synchronize_session=False)
        db.query(models.Mark).filter(models.Mark.subject_id == subject_id).delete(synchronize_session=False)
        db.delete(sub)
        db.commit()
        return sub
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Cannot delete subject while dependent exam/marks records exist.")

def create_timetable_slot(db: Session, slot: schemas.TimetableSlotCreate, session_id: int):
    db_slot = models.TimetableSlot(
        **slot.model_dump(),
        session_id=session_id
    )
    db.add(db_slot)
    db.commit()
    db.refresh(db_slot)
    return db_slot

def get_timetable_for_class(db: Session, class_id: int, session_id: int):
    return db.query(models.TimetableSlot).filter(
        models.TimetableSlot.class_id == class_id,
        models.TimetableSlot.session_id == session_id
    ).all()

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

def get_students_in_class(db: Session, class_id: int, session_id: int):
    enrollments = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.class_id == class_id,
        models.StudentSessionEnrollment.session_id == session_id
    ).all()
    
    # Sort enrollments by roll number
    enrollments.sort(key=lambda x: int(x.roll_number) if (x.roll_number and str(x.roll_number).isdigit()) else 999)
    users = []
    for e in enrollments:
        u = e.student_profile.user
        u.student_profile.roll_number = e.roll_number
        u.student_profile.class_id = e.class_id
        users.append(u)
    return users

def get_attendance_by_class_and_date(db: Session, class_id: int, date: str, session_id: int):
    # Join with enrollment for target session
    enrollments = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.class_id == class_id,
        models.StudentSessionEnrollment.session_id == session_id
    ).all()
    
    profile_ids = [e.student_profile_id for e in enrollments]
    if not profile_ids:
        return []
        
    records = db.query(models.AttendanceRecord).filter(
        models.AttendanceRecord.student_profile_id.in_(profile_ids),
        models.AttendanceRecord.date == date,
        models.AttendanceRecord.session_id == session_id
    ).all()
    
    res = []
    for r in records:
        u = r.student_profile.user
        res.append({
            "id": r.id,
            "student_profile_id": r.student_profile_id,
            "student_name": f"{u.first_name} {u.last_name}",
            "session_id": r.session_id,
            "date": r.date,
            "status": r.status,
            "remarks": r.remarks
        })
    return res

def save_bulk_attendance(db: Session, class_id: int, bulk_data: schemas.BulkAttendanceCreate, session_id: int):
    date = bulk_data.date
    for record in bulk_data.records:
        existing = db.query(models.AttendanceRecord).filter(
            models.AttendanceRecord.student_profile_id == record.student_profile_id,
            models.AttendanceRecord.date == date,
            models.AttendanceRecord.session_id == session_id
        ).first()
        if existing:
            existing.status = record.status
            existing.remarks = record.remarks
        else:
            new_record = models.AttendanceRecord(
                student_profile_id=record.student_profile_id,
                session_id=session_id,
                date=date,
                status=record.status,
                remarks=record.remarks
            )
            db.add(new_record)
    db.commit()
    return get_attendance_by_class_and_date(db, class_id, date, session_id)

def get_students_by_grade(db: Session, grade: str, session_id: int):
    enrollments = db.query(models.StudentSessionEnrollment).join(models.ClassRoom).filter(
        models.StudentSessionEnrollment.session_id == session_id,
        models.ClassRoom.grade == grade
    ).all()
    
    res = []
    for e in enrollments:
        p = e.student_profile
        u = p.user
        c = e.classroom
        res.append({
            "id": p.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "registration_number": p.registration_number,
            "roll_number": e.roll_number,
            "class_name": f"{c.grade}-{c.section}" if c else None,
            "grade": c.grade if c else p.grade,
            "session_id": session_id,
            "session_name": e.session.name if e.session else ""
        })
    return res

def assign_students_to_section(db: Session, student_profile_ids: List[int], class_id: int, session_id: int):
    # Unassign students in this class who are not in student_profile_ids for THIS session
    current_enrollments = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.class_id == class_id,
        models.StudentSessionEnrollment.session_id == session_id
    ).all()
    
    for e in current_enrollments:
        if e.student_profile_id not in student_profile_ids:
            e.class_id = None
            e.roll_number = None
            
    # Assign listed students in THIS session
    for sp_id in student_profile_ids:
        enrollment = db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.student_profile_id == sp_id,
            models.StudentSessionEnrollment.session_id == session_id
        ).first()
        if enrollment:
            enrollment.class_id = class_id
        else:
            enrollment = models.StudentSessionEnrollment(
                student_profile_id=sp_id,
                session_id=session_id,
                class_id=class_id,
                roll_number=None,
                status=models.EnrollmentStatusEnum.active
            )
            db.add(enrollment)
    db.commit()

    # Sort all assigned students in this section alphabetically by name and assign roll numbers for THIS session
    class_enrollments = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.class_id == class_id,
        models.StudentSessionEnrollment.session_id == session_id
    ).all()
    
    class_enrollments.sort(key=lambda x: f"{x.student_profile.user.first_name} {x.student_profile.user.last_name}".lower())
    for i, e in enumerate(class_enrollments, start=1):
        e.roll_number = str(i)
    db.commit()
    return True

def get_student_attendance(db: Session, student_user_id: int, session_id: int):
    profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user_id).first()
    if not profile:
        return []
    return db.query(models.AttendanceRecord).filter(
        models.AttendanceRecord.student_profile_id == profile.id,
        models.AttendanceRecord.session_id == session_id
    ).all()

def create_class_fee_config(db: Session, config: schemas.ClassFeeConfigCreate, session_id: int):
    db_config = models.ClassFeeConfig(
        class_id=config.class_id,
        session_id=session_id,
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
    
    # Instantiate fee records for students enrolled in this class for session_id
    enrollments = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.class_id == config.class_id,
        models.StudentSessionEnrollment.session_id == session_id
    ).all()
    
    for e in enrollments:
        db_record = models.FeeRecord(
            student_profile_id=e.student_profile_id,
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

def get_class_fee_configs(db: Session, session_id: int):
    return db.query(models.ClassFeeConfig).filter(models.ClassFeeConfig.session_id == session_id).all()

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
        pending_records = db.query(models.FeeRecord).filter(
            models.FeeRecord.class_fee_config_id == config_id,
            models.FeeRecord.status == "Pending"
        ).all()
        for rec in pending_records:
            db.query(models.FeePayment).filter(models.FeePayment.fee_record_id == rec.id).delete(synchronize_session=False)
            db.delete(rec)
        db.query(models.FeeRecord).filter(
            models.FeeRecord.class_fee_config_id == config_id
        ).update({"class_fee_config_id": None}, synchronize_session=False)
        db.delete(db_config)
        db.commit()
    return db_config

def get_student_fees(db: Session, student_profile_id: int, session_id: Optional[int] = None, is_student_view: bool = False):
    query = db.query(models.FeeRecord).filter(models.FeeRecord.student_profile_id == student_profile_id)
    if session_id:
        query = query.filter(models.FeeRecord.session_id == session_id)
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
        additional_fee_amount=additional_amt if (additional_amt := payment.additional_fee_amount) else 0,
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

def get_student_by_registration_number(db: Session, reg_num: str, session_id: Optional[int] = None):
    profile = db.query(models.StudentProfile).filter(models.StudentProfile.registration_number == reg_num).first()
    if not profile:
        return None
    u = profile.user
    
    enrollment = None
    if session_id:
        enrollment = db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.student_profile_id == profile.id,
            models.StudentSessionEnrollment.session_id == session_id
        ).first()
        
    c = enrollment.classroom if enrollment else profile.classroom
    fees = get_student_fees(db, student_profile_id=profile.id, session_id=session_id, is_student_view=False)
    return {
        "student_profile_id": profile.id,
        "first_name": u.first_name,
        "last_name": u.last_name,
        "registration_number": profile.registration_number,
        "grade": c.grade if c else profile.grade or "",
        "class_name": f"{c.grade}-{c.section}" if c else None,
        "fees": fees
    }

def create_notice(db: Session, notice: schemas.NoticeCreate, author_id: int, session_id: Optional[int] = None):
    db_notice = models.Notice(**notice.model_dump(), created_by=author_id, session_id=session_id)
    db.add(db_notice)
    db.commit()
    db.refresh(db_notice)
    return db_notice

def get_notices(db: Session, target_audience: str = None, session_id: Optional[int] = None, limit_days: int = 30):
    from datetime import datetime, timedelta
    query = db.query(models.Notice)
    if target_audience and target_audience != "admin":
        query = query.filter((models.Notice.target_audience == "all") | (models.Notice.target_audience == target_audience))
    
    if session_id:
        query = query.filter(or_(models.Notice.session_id == session_id, models.Notice.session_id == None))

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

def create_exam_timetable(db: Session, exam_data: schemas.ExamTimetableCreate, author_id: int, session_id: int):
    db_exam = models.ExamTimetable(**exam_data.model_dump(), created_by=author_id, session_id=session_id)
    db.add(db_exam)
    db.commit()
    db.refresh(db_exam)
    return db_exam

def get_exam_timetable_by_class(db: Session, class_id: int, session_id: int):
    exams = db.query(models.ExamTimetable).filter(
        models.ExamTimetable.class_id == class_id,
        models.ExamTimetable.session_id == session_id
    ).order_by(models.ExamTimetable.exam_date.desc(), models.ExamTimetable.start_time.asc()).all()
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

def create_admission_inquiry(db: Session, data: schemas.AdmissionInquiryCreate):
    inquiry = models.AdmissionInquiry(**data.model_dump())
    db.add(inquiry)
    db.commit()
    db.refresh(inquiry)
    return inquiry

def get_admission_inquiries(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.AdmissionInquiry).order_by(models.AdmissionInquiry.id.desc()).offset(skip).limit(limit).all()


# ─── Website CMS CRUD & Arrangement ──────────────────────────────────────

def ensure_website_schema(db_engine) -> None:
    inspector = inspect(db_engine)
    if inspector.has_table("website_posts"):
        cols = {c["name"] for c in inspector.get_columns("website_posts")}
        required_cols = {"media_url", "section", "position", "card_size", "is_published", "show_in_gallery"}
        if not required_cols.issubset(cols):
            models.WebsitePost.__table__.drop(bind=db_engine, checkfirst=True)
            models.WebsitePost.__table__.create(bind=db_engine, checkfirst=True)
            if inspector.has_table("website_config"):
                with db_engine.begin() as conn:
                    conn.execute(text("DELETE FROM website_config WHERE key = 'website_initialized'"))


def _merge_site_settings(stored: Optional[dict]) -> dict:
    merged = copy.deepcopy(DEFAULT_SITE_SETTINGS)
    if not isinstance(stored, dict):
        return merged
    for key, val in stored.items():
        if key == "sections_visible" and isinstance(val, dict):
            merged["sections_visible"].update(val)
        else:
            merged[key] = val
    return merged


def ensure_website_defaults(db: Session) -> None:
    initialized = db.query(models.WebsiteConfig).filter(
        models.WebsiteConfig.key == "website_initialized"
    ).first()
    if initialized:
        return

    settings_row = db.query(models.WebsiteConfig).filter(
        models.WebsiteConfig.key == "site_settings"
    ).first()
    if not settings_row:
        db.add(models.WebsiteConfig(
            key="site_settings",
            value=json.dumps(DEFAULT_SITE_SETTINGS),
        ))

    if db.query(models.WebsitePost).count() == 0:
        for post_data in DEFAULT_WEBSITE_POSTS:
            db.add(models.WebsitePost(**post_data))

    if db.query(models.WebsiteCard).count() == 0:
        for card_data in DEFAULT_WEBSITE_CARDS:
            db.add(models.WebsiteCard(**card_data))

    db.add(models.WebsiteConfig(key="website_initialized", value="true"))
    db.commit()


def reset_website_defaults(db: Session) -> dict:
    db.query(models.WebsitePost).delete()
    db.query(models.WebsiteCard).delete()
    db.query(models.WebsiteConfig).filter(
        models.WebsiteConfig.key.in_(["site_settings", "website_initialized"])
    ).delete(synchronize_session=False)
    db.commit()
    ensure_website_defaults(db)
    return get_website_settings(db)


def get_website_settings(db: Session) -> dict:
    ensure_website_defaults(db)
    row = db.query(models.WebsiteConfig).filter(models.WebsiteConfig.key == "site_settings").first()
    if not row:
        return copy.deepcopy(DEFAULT_SITE_SETTINGS)
    try:
        stored = json.loads(row.value)
    except Exception:
        stored = {}
    return _merge_site_settings(stored)


def update_website_settings(db: Session, updates: dict) -> dict:
    current = get_website_settings(db)
    for key, val in updates.items():
        if key == "sections_visible" and isinstance(val, dict):
            current.setdefault("sections_visible", {})
            current["sections_visible"].update(val)
        else:
            current[key] = val

    row = db.query(models.WebsiteConfig).filter(models.WebsiteConfig.key == "site_settings").first()
    now_iso = datetime.utcnow().isoformat()
    if row:
        row.value = json.dumps(current)
        row.updated_at = now_iso
    else:
        row = models.WebsiteConfig(key="site_settings", value=json.dumps(current), updated_at=now_iso)
        db.add(row)
    db.commit()
    return current


def get_website_posts(db: Session, include_unpublished: bool = False, section: Optional[str] = None):
    ensure_website_defaults(db)
    query = db.query(models.WebsitePost)
    if not include_unpublished:
        query = query.filter(models.WebsitePost.is_published == True)
    if section:
        query = query.filter(models.WebsitePost.section == section)
    return query.order_by(
        models.WebsitePost.display_order.asc(),
        models.WebsitePost.id.asc(),
    ).all()


def create_website_post(db: Session, post: schemas.WebsitePostCreate):
    ensure_website_defaults(db)
    data = post.model_dump()
    # Normalize blank optional text strings to None cleanly
    for field in ("title", "subtitle", "description", "badge", "event_date"):
        if data.get(field) is not None:
            stripped = data[field].strip()
            data[field] = stripped if stripped else None

    if not data.get("display_order"):
        max_order = db.query(func.max(models.WebsitePost.display_order)).filter(
            models.WebsitePost.section == data["section"]
        ).scalar()
        data["display_order"] = (max_order or 0) + 1

    now_iso = datetime.utcnow().isoformat()
    db_post = models.WebsitePost(**data, created_at=now_iso, updated_at=now_iso)
    db.add(db_post)
    db.commit()
    db.refresh(db_post)
    return db_post


def update_website_post(db: Session, post_id: int, post_update: schemas.WebsitePostUpdate):
    db_post = db.query(models.WebsitePost).filter(models.WebsitePost.id == post_id).first()
    if not db_post:
        return None
    updates = post_update.model_dump(exclude_unset=True)
    for field in ("title", "subtitle", "description", "badge", "event_date"):
        if field in updates and updates[field] is not None:
            stripped = updates[field].strip()
            updates[field] = stripped if stripped else None
    for key, val in updates.items():
        setattr(db_post, key, val)
    db_post.updated_at = datetime.utcnow().isoformat()
    db.commit()
    db.refresh(db_post)
    return db_post


def reorder_website_posts(db: Session, items: List[schemas.WebsitePostReorderItem]):
    now_iso = datetime.utcnow().isoformat()
    for item in items:
        db_post = db.query(models.WebsitePost).filter(models.WebsitePost.id == item.id).first()
        if db_post:
            db_post.display_order = item.display_order
            if item.section is not None:
                db_post.section = item.section
            if item.position is not None:
                db_post.position = item.position
            db_post.updated_at = now_iso
    db.commit()
    return get_website_posts(db, include_unpublished=True)


def delete_website_post(db: Session, post_id: int):
    db_post = db.query(models.WebsitePost).filter(models.WebsitePost.id == post_id).first()
    if not db_post:
        return None
    media_url = db_post.media_url
    db.delete(db_post)
    db.commit()
    return media_url


def get_website_cards(db: Session, include_unpublished: bool = False, group: Optional[str] = None):
    ensure_website_defaults(db)
    query = db.query(models.WebsiteCard)
    if not include_unpublished:
        query = query.filter(models.WebsiteCard.is_published == True)
    if group:
        query = query.filter(models.WebsiteCard.group == group)
    return query.order_by(
        models.WebsiteCard.display_order.asc(),
        models.WebsiteCard.id.asc(),
    ).all()


def create_website_card(db: Session, card: schemas.WebsiteCardCreate):
    ensure_website_defaults(db)
    data = card.model_dump()
    if not data.get("display_order"):
        max_order = db.query(func.max(models.WebsiteCard.display_order)).filter(
            models.WebsiteCard.group == data["group"]
        ).scalar()
        data["display_order"] = (max_order or 0) + 1
    db_card = models.WebsiteCard(**data)
    db.add(db_card)
    db.commit()
    db.refresh(db_card)
    return db_card


def update_website_card(db: Session, card_id: int, card_update: schemas.WebsiteCardUpdate):
    db_card = db.query(models.WebsiteCard).filter(models.WebsiteCard.id == card_id).first()
    if not db_card:
        return None
    updates = card_update.model_dump(exclude_unset=True)
    for key, val in updates.items():
        setattr(db_card, key, val)
    db.commit()
    db.refresh(db_card)
    return db_card


def reorder_website_cards(db: Session, items: List[schemas.WebsiteCardReorderItem]):
    for item in items:
        db_card = db.query(models.WebsiteCard).filter(models.WebsiteCard.id == item.id).first()
        if db_card:
            db_card.display_order = item.display_order
    db.commit()
    return get_website_cards(db, include_unpublished=True)


def delete_website_card(db: Session, card_id: int):
    db_card = db.query(models.WebsiteCard).filter(models.WebsiteCard.id == card_id).first()
    if not db_card:
        return None
    db.delete(db_card)
    db.commit()
    return db_card
