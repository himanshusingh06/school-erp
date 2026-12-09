from fastapi import FastAPI, Depends, HTTPException, status, Header, UploadFile, File, Form, Body
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from typing import List, Optional
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from fastapi.middleware.cors import CORSMiddleware
import mimetypes
import os
import re
import time
import uuid
from urllib.parse import quote, unquote, urlparse
from PIL import Image, ImageOps

from app import models, schemas, crud, auth
from app.database import engine, get_db

models.Base.metadata.create_all(bind=engine)
crud.ensure_website_schema(engine)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MEDIA_DIR = os.path.join(BASE_DIR, "media")
WEBSITE_MEDIA_DIR = os.path.join(MEDIA_DIR, "website")
WEBSITE_UPLOADS_DIR = os.path.join(WEBSITE_MEDIA_DIR, "uploads")
os.makedirs(WEBSITE_UPLOADS_DIR, exist_ok=True)

ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_VIDEO_EXTS = {".mp4", ".webm", ".mov", ".m4v"}
MAX_UPLOAD_BYTES = 80 * 1024 * 1024  # 80 MB for HD videos & images

app = FastAPI(title="School ERP System", description="Academic Session Architecture Refactor")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def get_current_user_and_role(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = auth.jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        role: str = payload.get("role")
        if email is None or role is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = crud.get_user_by_email(db, email=email)
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user, role
    except auth.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_session_context(
    user_and_role = Depends(get_current_user_and_role),
    db: Session = Depends(get_db),
    x_session_id: Optional[str] = Header(None, alias="X-Session-Id")
):
    user, role = user_and_role
    active_session = db.query(models.AcademicSession).filter(models.AcademicSession.is_active == True).first()
    if not active_session:
        active_session = db.query(models.AcademicSession).order_by(models.AcademicSession.id.desc()).first()
        
    active_session_id = active_session.id if active_session else 1
    
    # Strictly enforce role permissions:
    # Admin and Accountant can switch sessions using X-Session-Id
    if role in ["admin", "accountant"]:
        if x_session_id and x_session_id.isdigit():
            requested_id = int(x_session_id)
            target_sess = db.query(models.AcademicSession).filter(models.AcademicSession.id == requested_id).first()
            if target_sess:
                return target_sess.id, active_session_id, user, role
        return active_session_id, active_session_id, user, role
    else:
        # Teacher, Student, Parent MUST NOT access non-active sessions
        if x_session_id and x_session_id.isdigit() and int(x_session_id) != active_session_id:
            raise HTTPException(status_code=403, detail="Access denied: Non-admin users are restricted to the current active session")
        return active_session_id, active_session_id, user, role

@app.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, form_data.username)
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email, "role": user.role.value}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/sessions/context", response_model=schemas.SessionContextResponse)
def get_current_session_context(ctx = Depends(get_session_context), db: Session = Depends(get_db)):
    target_id, active_id, user, role = ctx
    target_sess = crud.get_session(db, target_id)
    active_sess = crud.get_session(db, active_id) if active_id else None
    return {
        "current_active_session_id": active_id,
        "current_active_session_name": active_sess.name if active_sess else "",
        "target_session_id": target_id,
        "target_session_name": target_sess.name if target_sess else "",
        "is_active_session": target_id == active_id
    }

@app.post("/users/", response_model=schemas.UserWithProfileResponse)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    return crud.create_user(db=db, user=user)

@app.get("/users/", response_model=List[schemas.UserWithProfileResponse])
def read_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_users(db, skip=skip, limit=limit)

@app.put("/users/{user_id}", response_model=schemas.UserWithProfileResponse)
def update_user(user_id: int, user_update: schemas.UserUpdate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    updated_user = crud.update_user(db=db, user_id=user_id, user_update=user_update)
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    return updated_user

@app.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    deleted_user = crud.delete_user(db=db, user_id=user_id)
    if not deleted_user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"detail": "User deleted"}

@app.get("/users/me", response_model=schemas.UserWithProfileResponse)
def read_users_me(user_and_role = Depends(get_current_user_and_role)):
    user, role = user_and_role
    return user

@app.put("/users/me/profile", response_model=schemas.UserResponse)
def update_profile(profile_data: schemas.ProfileSelfUpdate, user_and_role = Depends(get_current_user_and_role), db: Session = Depends(get_db)):
    user, role = user_and_role
    updated = crud.update_own_profile(db, user.id, profile_data)
    return updated

@app.get("/classes/", response_model=List[schemas.ClassRoomResponse])
def read_classes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_classes(db, session_id=target_id, skip=skip, limit=limit)

@app.post("/classes/", response_model=schemas.ClassRoomResponse)
def create_class(classroom: schemas.ClassRoomCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.create_class(db=db, classroom=classroom, session_id=target_id)

@app.put("/classes/{class_id}", response_model=schemas.ClassRoomResponse)
def update_class(class_id: int, class_update: schemas.ClassRoomUpdate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    updated_class = crud.update_class(db=db, class_id=class_id, class_update=class_update)
    if not updated_class:
        raise HTTPException(status_code=404, detail="Class not found")
    return updated_class

@app.delete("/classes/{class_id}")
def delete_class(class_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    deleted_class = crud.delete_class(db=db, class_id=class_id)
    if not deleted_class:
        raise HTTPException(status_code=404, detail="Class not found")
    return {"detail": "Class deleted"}

@app.post("/students/link-parent", response_model=schemas.UserResponse)
def link_parent(parent_data: schemas.ParentLinkCreate, ctx = Depends(get_session_context), db: Session = Depends(get_db)):
    target_id, active_id, user, role = ctx
    if role != "student":
        raise HTTPException(status_code=403, detail="Only students can link parents")
    return crud.link_parent_to_student(db, student_id=user.id, parent_data=parent_data)

@app.get("/students/my-parent", response_model=Optional[schemas.ParentInfoResponse])
def get_my_parent(ctx = Depends(get_session_context), db: Session = Depends(get_db)):
    target_id, active_id, user, role = ctx
    if role != "student":
        raise HTTPException(status_code=403, detail="Only students can view their parents")
    return crud.get_student_parent_info(db, user.id)

@app.put("/students/my-parent", response_model=Optional[schemas.ParentInfoResponse])
def update_my_parent(parent_data: schemas.ParentUpdateData, ctx = Depends(get_session_context), db: Session = Depends(get_db)):
    target_id, active_id, user, role = ctx
    if role != "student":
        raise HTTPException(status_code=403, detail="Only students can update their parents")
    return crud.update_student_parent(db, user.id, parent_data)

@app.get("/students/classmates", response_model=List[schemas.ClassmateResponse])
def get_my_classmates(ctx = Depends(get_session_context), db: Session = Depends(get_db)):
    target_id, active_id, user, role = ctx
    if role != "student":
        raise HTTPException(status_code=403, detail="Only students can view classmates")
    return crud.get_classmates(db, student_user_id=user.id, session_id=target_id)

@app.get("/parents/children", response_model=List[schemas.UserResponse])
def get_children(ctx = Depends(get_session_context), db: Session = Depends(get_db)):
    target_id, active_id, user, role = ctx
    if role != "parent":
        raise HTTPException(status_code=403, detail="Only parents can view children")
    return crud.get_parent_children(db, parent_user_id=user.id)

@app.get("/parents/children-detail", response_model=List[schemas.ChildDetailResponse])
def get_children_detail(ctx = Depends(get_session_context), db: Session = Depends(get_db)):
    target_id, active_id, user, role = ctx
    if role != "parent":
        raise HTTPException(status_code=403, detail="Only parents can view children detail")
    return crud.get_children_detail(db, parent_user_id=user.id, session_id=target_id)

@app.get("/teachers/my-students", response_model=List[schemas.StudentProfileDetailResponse])
def get_my_students(ctx = Depends(get_session_context), db: Session = Depends(get_db)):
    target_id, active_id, user, role = ctx
    if role != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can view their students")
    return crud.get_students_for_teacher(db, teacher_user_id=user.id, session_id=target_id)

@app.post("/sessions/", response_model=schemas.AcademicSessionResponse)
def create_session(session: schemas.AcademicSessionCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create sessions")
    return crud.create_session(db, session)

@app.get("/sessions/", response_model=List[schemas.AcademicSessionResponse])
def list_sessions(db: Session = Depends(get_db)):
    return crud.get_sessions(db)

@app.put("/sessions/{session_id}", response_model=schemas.AcademicSessionResponse)
def update_session(session_id: int, session: schemas.AcademicSessionUpdate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can update sessions")
    return crud.update_session(db, session_id, session)

@app.put("/sessions/{session_id}/activate", response_model=schemas.AcademicSessionResponse)
@app.post("/sessions/{session_id}/activate", response_model=schemas.AcademicSessionResponse)
def activate_session(session_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can activate sessions")
    return crud.activate_session(db, session_id)

@app.post("/sessions/promote")
def promote_students(promotion_request: schemas.PromotionRequest, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can promote students")
    return crud.promote_students(db, promotion_request)

@app.get("/sessions/{session_id}/students", response_model=List[schemas.StudentEnrollmentResponse])
def get_session_students(session_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_students_by_session(db, session_id)

@app.post("/assignments/", response_model=schemas.AssignmentResponse)
def create_assignment(assignment: schemas.AssignmentCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.create_assignment(db, assignment, teacher_id=user.id, session_id=target_id)

@app.get("/assignments/", response_model=List[schemas.AssignmentResponse])
def get_assignments(class_id: Optional[int] = None, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    if class_id:
        return crud.get_assignments_by_class(db, class_id=class_id, session_id=target_id)
    return []

@app.get("/students/my-assignments", response_model=List[schemas.AssignmentResponse])
def get_my_assignments(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "student":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_assignments_for_student(db, student_user_id=user.id, session_id=target_id)

@app.put("/assignments/{assignment_id}", response_model=schemas.AssignmentResponse)
def update_assignment(assignment_id: int, assignment: schemas.AssignmentUpdate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.update_assignment(db, assignment_id, assignment)

@app.delete("/assignments/{assignment_id}")
def delete_assignment(assignment_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    crud.delete_assignment(db, assignment_id)
    return {"detail": "Assignment deleted"}

@app.post("/attendance/", response_model=schemas.AttendanceResponse)
def create_attendance(attendance: schemas.AttendanceCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.create_attendance(db, attendance, session_id=target_id)

@app.get("/attendance/student/{student_id}", response_model=List[schemas.AttendanceResponse])
def get_student_attendance_records(student_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_attendance_for_student(db, student_profile_id=student_id, session_id=target_id)

@app.post("/fees/", response_model=schemas.FeeRecordResponse)
def create_fee_record(fee: schemas.FeeRecordCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage fees")
    return crud.create_fee_record(db, fee)

@app.post("/fees/class-config", response_model=schemas.ClassFeeConfigResponse)
def create_class_fee_config(config: schemas.ClassFeeConfigCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.create_class_fee_config(db, config, session_id=target_id)

@app.get("/fees/class-config", response_model=List[schemas.ClassFeeConfigResponse])
def get_class_fee_configs(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "accountant"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_class_fee_configs(db, session_id=target_id)

@app.put("/fees/class-config/{config_id}", response_model=schemas.ClassFeeConfigResponse)
def update_class_fee_config(config_id: int, config_data: schemas.ClassFeeConfigUpdate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    updated = crud.update_class_fee_config(db, config_id, config_data)
    if not updated:
        raise HTTPException(status_code=404, detail="Config not found")
    return updated

@app.delete("/fees/class-config/{config_id}")
def delete_class_fee_config(config_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    deleted = crud.delete_class_fee_config(db, config_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Config not found")
    return {"detail": "Config deleted"}

@app.get("/students/search", response_model=schemas.StudentSearchResponse)
def search_student(registration_number: str, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["accountant", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    student = crud.get_student_by_registration_number(db, reg_num=registration_number, session_id=target_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@app.get("/fees/student/{student_id}", response_model=List[schemas.FeeRecordResponse])
def get_student_fees(student_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    is_student_view = True if role in ["student", "parent"] else False
    return crud.get_student_fees(db, student_profile_id=student_id, session_id=target_id, is_student_view=is_student_view)

@app.post("/fees/{fee_id}/pay", response_model=schemas.FeePaymentResponse)
def pay_fee(fee_id: int, payment: schemas.FeePaymentCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "accountant"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_payment = crud.pay_fee_record(db, fee_id, payment)
    if not db_payment:
        raise HTTPException(status_code=404, detail="Fee record not found")
    return db_payment

@app.post("/subjects/", response_model=schemas.SubjectResponse)
def create_subject(subject: schemas.SubjectCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage subjects")
    return crud.create_subject(db, subject, session_id=target_id)

@app.post("/exams/", response_model=schemas.ExamResponse)
def create_exam(exam: schemas.ExamCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage exams")
    return crud.create_exam(db, exam)

@app.post("/marks/", response_model=schemas.MarkResponse)
def record_marks(mark: schemas.MarkCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.record_marks(db, mark)

@app.get("/marks/student/{student_id}", response_model=List[schemas.MarkResponse])
def get_student_marks(student_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_marks_for_student(db, student_profile_id=student_id, session_id=target_id)

@app.post("/admissions/", response_model=schemas.UserWithProfileResponse)
def admit_student(admission_data: schemas.AdmissionCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    if crud.get_user_by_email(db, email=admission_data.email):
        raise HTTPException(status_code=400, detail="Email already registered")
        
    return crud.admit_student(db, admission_data, target_id)

@app.post("/sessions/{session_id}/bulk-enroll")
def bulk_enroll_students(session_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    count = crud.bulk_enroll_students(db, session_id)
    return {"detail": f"Successfully enrolled {count} students into session {session_id}"}

@app.post("/schedule/assign", response_model=schemas.TeacherClassSubjectResponse)
def assign_teacher_schedule(schedule_data: schemas.TeacherClassSubjectCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.assign_teacher_schedule(db, schedule_data, session_id=target_id)

@app.get("/schedule/class/{class_id}", response_model=List[schemas.TeacherClassSubjectResponse])
def get_class_schedule(class_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_class_schedule(db, class_id=class_id, session_id=target_id)

@app.get("/history/sessions/{session_id}/students", response_model=List[schemas.StudentEnrollmentResponse])
def get_historical_students(session_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "teacher", "accountant"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_historical_students(db, session_id)

@app.get("/history/sessions/{session_id}/marks", response_model=List[schemas.MarkResponse])
def get_historical_marks(session_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_historical_marks(db, session_id)

@app.get("/subjects/", response_model=List[schemas.SubjectResponse])
def get_subjects(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_subjects(db, session_id=target_id)

@app.delete("/subjects/{subject_id}")
def delete_subject(subject_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete subjects")
    sub = crud.delete_subject(db, subject_id)
    if not sub:
        raise HTTPException(status_code=404, detail="Subject not found")
    return {"detail": "Subject deleted"}

@app.post("/timetable/", response_model=schemas.TimetableSlotResponse)
def create_timetable_slot(slot: schemas.TimetableSlotCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create timetable slots")
    return crud.create_timetable_slot(db, slot, session_id=target_id)

@app.get("/timetable/class/{class_id}", response_model=List[schemas.TimetableSlotResponse])
def get_timetable_for_class(class_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_timetable_for_class(db, class_id=class_id, session_id=target_id)

@app.delete("/timetable/{slot_id}")
def delete_timetable_slot(slot_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete timetable slots")
    slot = crud.delete_timetable_slot(db, slot_id)
    if not slot:
        raise HTTPException(status_code=404, detail="Slot not found")
    return {"detail": "Timetable slot deleted"}

@app.post("/classes/{class_id}/teacher", response_model=schemas.ClassRoomResponse)
def assign_class_teacher(class_id: int, teacher_data: schemas.ClassTeacherUpdate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can assign class teachers")
    classroom = crud.update_class_teacher(db, class_id, teacher_data.teacher_id)
    if not classroom:
        raise HTTPException(status_code=404, detail="Class not found")
    return classroom

@app.post("/classes/{class_id}/enroll", response_model=List[schemas.UserWithProfileResponse])
def enroll_students_in_class(class_id: int, enroll_data: schemas.ClassEnrollCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can enroll students")
    
    profiles = db.query(models.StudentProfile).filter(models.StudentProfile.user_id.in_(enroll_data.student_ids)).all()
    student_profile_ids = [p.id for p in profiles]
    
    crud.assign_students_to_section(db, student_profile_ids, class_id, session_id=target_id)
    return crud.get_students_in_class(db, class_id, session_id=target_id)

@app.get("/classes/{class_id}/students", response_model=List[schemas.UserWithProfileResponse])
def get_students_in_class(class_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_students_in_class(db, class_id=class_id, session_id=target_id)

@app.get("/attendance/class/{class_id}", response_model=List[schemas.AttendanceWithStudentResponse])
def get_class_attendance(class_id: int, date: str, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_attendance_by_class_and_date(db, class_id, date, session_id=target_id)

@app.post("/attendance/class/{class_id}/bulk", response_model=List[schemas.AttendanceWithStudentResponse])
def save_bulk_attendance(class_id: int, bulk_data: schemas.BulkAttendanceCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized to mark attendance")
    return crud.save_bulk_attendance(db, class_id, bulk_data, session_id=target_id)

@app.get("/students/my-attendance", response_model=List[schemas.AttendanceResponse])
def get_my_attendance(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "student":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_student_attendance(db, user.id, session_id=target_id)

@app.get("/students/my-profile", response_model=schemas.StudentProfileDetailResponse)
def get_my_profile(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "student":
        raise HTTPException(status_code=403, detail="Not authorized")
    profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
        
    enrollment = db.query(models.StudentSessionEnrollment).filter(
        models.StudentSessionEnrollment.student_profile_id == profile.id,
        models.StudentSessionEnrollment.session_id == target_id
    ).first()
    
    c = enrollment.classroom if enrollment else profile.classroom
    s = enrollment.session if enrollment else None
    
    return {
        "id": profile.id,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "registration_number": profile.registration_number,
        "roll_number": enrollment.roll_number if enrollment else profile.roll_number,
        "class_name": f"{c.grade}-{c.section}" if c else None,
        "grade": c.grade if c else profile.grade,
        "session_id": target_id,
        "session_name": s.name if s else ""
    }

@app.post("/classes/{class_id}/assign-section")
def assign_section(class_id: int, request: schemas.SectionAssignRequest, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    crud.assign_students_to_section(db, request.student_profile_ids, class_id, session_id=target_id)
    return {"detail": "Students assigned and roll numbers generated"}

@app.get("/classes/grade/{grade}/students", response_model=List[schemas.StudentProfileDetailResponse])
def get_students_by_grade(grade: str, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_students_by_grade(db, grade, session_id=target_id)

@app.get("/admin/stats")
def get_admin_stats(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "accountant"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    users_count = db.query(models.User).count()
    classes_count = db.query(models.ClassRoom).filter(models.ClassRoom.session_id == target_id).count()
    enrollments_count = db.query(models.StudentSessionEnrollment).filter(models.StudentSessionEnrollment.session_id == target_id).count()
    
    sess = crud.get_session(db, target_id)
    
    # Calculate fee total collected in this session
    fee_records = db.query(models.FeeRecord).filter(models.FeeRecord.session_id == target_id).all()
    total_fee_due = sum(f.amount_due for f in fee_records)
    total_fee_collected = sum(f.paid_amount for f in fee_records)
    
    return {
        "users": users_count,
        "classes": classes_count,
        "students": enrollments_count,
        "session": sess.name if sess else "None",
        "session_id": target_id,
        "is_active": target_id == active_id,
        "total_fee_due": total_fee_due,
        "total_fee_collected": total_fee_collected
    }

@app.post("/notices/", response_model=schemas.NoticeResponse)
def create_notice(notice: schemas.NoticeCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create notices")
    return crud.create_notice(db, notice, author_id=user.id, session_id=target_id)

@app.get("/notices/", response_model=List[schemas.NoticeResponse])
def get_notices(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role == "admin":
        return crud.get_notices(db, target_audience="admin", session_id=target_id, limit_days=0)
    else:
        return crud.get_notices(db, target_audience=role, session_id=target_id, limit_days=30)

@app.put("/notices/{notice_id}", response_model=schemas.NoticeResponse)
def update_notice(notice_id: int, notice: schemas.NoticeUpdate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can update notices")
    updated = crud.update_notice(db, notice_id, notice)
    if not updated:
        raise HTTPException(status_code=404, detail="Notice not found")
    return updated

@app.delete("/notices/{notice_id}")
def delete_notice(notice_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete notices")
    deleted = crud.delete_notice(db, notice_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Notice not found")
    return {"detail": "Notice deleted"}

@app.post("/exams/timetable/", response_model=schemas.ExamTimetableResponse)
def create_exam_timetable(exam_data: schemas.ExamTimetableCreate, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.create_exam_timetable(db, exam_data, author_id=user.id, session_id=target_id)

@app.get("/exams/timetable/{class_id}", response_model=List[schemas.ExamTimetableResponse])
def get_exam_timetable(class_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    return crud.get_exam_timetable_by_class(db, class_id=class_id, session_id=target_id)

@app.delete("/exams/timetable/{exam_id}")
def delete_exam_timetable(exam_id: int, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    deleted = crud.delete_exam_timetable(db, exam_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Exam slot not found")
    return {"detail": "Exam slot deleted"}

@app.post("/public/inquiries", response_model=schemas.AdmissionInquiryResponse)
def submit_public_inquiry(inquiry_data: schemas.AdmissionInquiryCreate, db: Session = Depends(get_db)):
    return crud.create_admission_inquiry(db, inquiry_data)

@app.get("/admin/inquiries", response_model=List[schemas.AdmissionInquiryResponse])
def get_all_inquiries(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    target_id, active_id, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_admission_inquiries(db, skip=skip, limit=limit)


# ─── Website CMS Helpers & Routes ──────────────────────────────────────

def _require_admin(ctx):
    _, _, user, role = ctx
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage website content")
    return user


def _resolve_media_path(media_url: str) -> Optional[str]:
    if not media_url:
        return None
    parsed = urlparse(media_url)
    path = unquote(parsed.path or "")
    if not path.startswith("/media/"):
        return None
    rel = path[len("/media/"):].lstrip("/")
    candidate = os.path.realpath(os.path.join(MEDIA_DIR, rel))
    media_root = os.path.realpath(MEDIA_DIR)
    if os.path.commonpath([media_root, candidate]) != media_root:
        return None
    return candidate


def _scan_media_library(db: Optional[Session] = None) -> List[dict]:
    items = []
    # Scan curated website folder and top-level backend/media library
    scan_targets = [
        ("curated", WEBSITE_MEDIA_DIR, "website"),
        ("uploads", WEBSITE_UPLOADS_DIR, "website/uploads"),
        ("library", MEDIA_DIR, ""),
    ]
    seen_urls = set()
    for source_label, folder, url_prefix in scan_targets:
        if not os.path.isdir(folder):
            continue
        for fname in sorted(os.listdir(folder), key=str.lower):
            fpath = os.path.join(folder, fname)
            if not os.path.isfile(fpath):
                continue
            ext = os.path.splitext(fname)[1].lower()
            if ext in ALLOWED_IMAGE_EXTS:
                mtype = "image"
            elif ext in ALLOWED_VIDEO_EXTS:
                mtype = "video"
            else:
                continue
            rel_path = f"{url_prefix}/{fname}" if url_prefix else fname
            media_url = f"/media/{quote(rel_path, safe='/')}"
            if media_url in seen_urls:
                continue
            seen_urls.add(media_url)
            items.append({
                "filename": fname,
                "relative_path": rel_path,
                "media_url": media_url,
                "media_type": mtype,
                "size_bytes": os.path.getsize(fpath),
                "source": source_label,
            })

    if db is not None:
        for asset in db.query(models.WebsiteMediaAsset).order_by(models.WebsiteMediaAsset.id.desc()).all():
            rel_path = f"website/uploads/{asset.filename}"
            media_url = f"/media/{quote(rel_path, safe='/')}"
            if media_url in seen_urls:
                continue
            seen_urls.add(media_url)
            ext = os.path.splitext(asset.filename)[1].lower()
            mtype = "video" if ext in ALLOWED_VIDEO_EXTS else "image"
            items.append({
                "filename": asset.filename,
                "relative_path": rel_path,
                "media_url": media_url,
                "media_type": mtype,
                "size_bytes": asset.size_bytes or 0,
                "source": "uploads",
            })
    return items


def _upsert_media_asset(db: Session, stored_name: str, file_path: str):
    with open(file_path, "rb") as f:
        raw = f.read()
    ctype, _ = mimetypes.guess_type(stored_name)
    ctype = ctype or "application/octet-stream"
    existing = db.query(models.WebsiteMediaAsset).filter(
        models.WebsiteMediaAsset.filename == stored_name
    ).first()
    if existing:
        existing.data = raw
        existing.content_type = ctype
        existing.size_bytes = len(raw)
    else:
        db.add(models.WebsiteMediaAsset(
            filename=stored_name,
            content_type=ctype,
            data=raw,
            size_bytes=len(raw),
            created_at=datetime.utcnow().isoformat(),
        ))
    db.commit()


def _ensure_upload_on_disk(db: Session, filename: str) -> Optional[str]:
    safe_name = os.path.basename(filename)
    if not safe_name or safe_name != filename:
        return None
    fpath = os.path.join(WEBSITE_UPLOADS_DIR, safe_name)
    if os.path.isfile(fpath):
        return fpath
    asset = db.query(models.WebsiteMediaAsset).filter(
        models.WebsiteMediaAsset.filename == safe_name
    ).first()
    if not asset:
        return None
    os.makedirs(WEBSITE_UPLOADS_DIR, exist_ok=True)
    with open(fpath, "wb") as out_f:
        out_f.write(asset.data)
    return fpath


@app.get("/media/website/uploads/{filename}")
def serve_uploaded_website_media(filename: str, db: Session = Depends(get_db)):
    fpath = _ensure_upload_on_disk(db, filename)
    if not fpath:
        raise HTTPException(status_code=404, detail="Media file not found")
    return FileResponse(fpath)


app.mount("/media", StaticFiles(directory=MEDIA_DIR), name="media")


def _save_uploaded_media(db: Session, upload: UploadFile, rotate_deg: int = 0) -> dict:
    orig_name = os.path.basename(upload.filename or "upload")
    stem, ext = os.path.splitext(orig_name)
    ext = ext.lower()
    if ext in ALLOWED_IMAGE_EXTS:
        media_type = "image"
    elif ext in ALLOWED_VIDEO_EXTS:
        media_type = "video"
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Allowed images: jpg, jpeg, png, webp, gif; videos: mp4, webm, mov, m4v.",
        )

    safe_stem = re.sub(r"[^A-Za-z0-9_-]+", "-", stem).strip("-") or "media"
    stored_name = f"{safe_stem[:40]}-{uuid.uuid4().hex[:8]}{ext}"
    dest_path = os.path.join(WEBSITE_UPLOADS_DIR, stored_name)

    content = upload.file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="File exceeds 80 MB upload limit.")

    with open(dest_path, "wb") as out_f:
        out_f.write(content)

    # Normalize EXIF orientation, optional manual rotation, and reasonable web size for non-GIF images
    if media_type == "image" and ext != ".gif":
        try:
            with Image.open(dest_path) as im:
                im = ImageOps.exif_transpose(im)
                norm_deg = rotate_deg % 360
                if norm_deg == 90:
                    im = im.transpose(Image.ROTATE_270)
                elif norm_deg == 180:
                    im = im.transpose(Image.ROTATE_180)
                elif norm_deg == 270:
                    im = im.transpose(Image.ROTATE_90)
                w, h = im.size
                if max(w, h) > 2000:
                    im.thumbnail((2000, 2000), Image.Resampling.LANCZOS)
                if ext in (".jpg", ".jpeg") and im.mode not in ("RGB", "L"):
                    im = im.convert("RGB")
                save_kwargs = {"quality": 92, "optimize": True} if ext in (".jpg", ".jpeg", ".webp") else {}
                im.save(dest_path, **save_kwargs)
        except Exception:
            # If Pillow cannot re-encode (e.g., unusual header), keep raw uploaded bytes
            pass

    _upsert_media_asset(db, stored_name, dest_path)

    return {
        "media_url": f"/media/website/uploads/{stored_name}",
        "media_type": media_type,
        "filename": stored_name,
        "size_bytes": os.path.getsize(dest_path),
    }


def _cleanup_unused_upload(db: Session, media_url: str):
    target_path = _resolve_media_path(media_url)
    if not target_path:
        return
    uploads_root = os.path.realpath(WEBSITE_UPLOADS_DIR)
    if os.path.commonpath([uploads_root, target_path]) != uploads_root:
        return
    base_url = urlparse(media_url).path
    still_used_post = db.query(models.WebsitePost).filter(
        models.WebsitePost.media_url.like(f"{base_url}%")
    ).first()
    still_used_card = db.query(models.WebsiteCard).filter(
        models.WebsiteCard.image_url.like(f"{base_url}%")
    ).first()
    if still_used_post or still_used_card:
        return
    settings = crud.get_website_settings(db)
    for k in ("principal_image_url", "principal_note_url"):
        if (settings.get(k) or "").startswith(base_url):
            return
    if os.path.isfile(target_path):
        try:
            os.remove(target_path)
        except OSError:
            pass
    fname = os.path.basename(base_url)
    db.query(models.WebsiteMediaAsset).filter(models.WebsiteMediaAsset.filename == fname).delete(synchronize_session=False)
    db.commit()


@app.get("/public/website", response_model=schemas.WebsitePayloadResponse)
def get_public_website_content(db: Session = Depends(get_db)):
    return {
        "settings": crud.get_website_settings(db),
        "posts": crud.get_website_posts(db, include_unpublished=False),
        "cards": crud.get_website_cards(db, include_unpublished=False),
    }


@app.get("/admin/website/overview", response_model=schemas.WebsiteAdminOverviewResponse)
def get_admin_website_overview(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    _require_admin(ctx)
    return {
        "settings": crud.get_website_settings(db),
        "posts": crud.get_website_posts(db, include_unpublished=True),
        "cards": crud.get_website_cards(db, include_unpublished=True),
        "media_library": _scan_media_library(db),
    }


@app.get("/admin/website/media-library", response_model=List[schemas.MediaLibraryFile])
def list_media_library(db: Session = Depends(get_db), ctx = Depends(get_session_context)):
    _require_admin(ctx)
    return _scan_media_library(db)


@app.post("/admin/website/upload", response_model=schemas.MediaUploadResponse)
def upload_website_media(
    file: UploadFile = File(...),
    rotate_deg: int = Form(0),
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    return _save_uploaded_media(db, file, rotate_deg=rotate_deg)


@app.post("/admin/website/posts", response_model=schemas.WebsitePostResponse)
def create_website_post(
    post: schemas.WebsitePostCreate,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    return crud.create_website_post(db, post)


@app.put("/admin/website/posts/reorder", response_model=List[schemas.WebsitePostResponse])
def reorder_website_posts(
    payload: schemas.WebsitePostReorderRequest,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    return crud.reorder_website_posts(db, payload.items)


@app.put("/admin/website/posts/{post_id}", response_model=schemas.WebsitePostResponse)
def update_website_post(
    post_id: int,
    post_update: schemas.WebsitePostUpdate,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    existing = db.query(models.WebsitePost).filter(models.WebsitePost.id == post_id).first()
    if not existing:
        raise HTTPException(status_code=404, detail="Website post not found")
    old_url = existing.media_url
    updated = crud.update_website_post(db, post_id, post_update)
    if post_update.media_url and old_url != post_update.media_url:
        _cleanup_unused_upload(db, old_url)
    return updated


@app.post("/admin/website/posts/{post_id}/rotate", response_model=schemas.WebsitePostResponse)
def rotate_website_post_image(
    post_id: int,
    req: schemas.WebsiteRotateRequest,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    post = db.query(models.WebsitePost).filter(models.WebsitePost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Website post not found")
    if post.media_type != "image":
        raise HTTPException(status_code=400, detail="Only images can be rotated")

    fpath = _resolve_media_path(post.media_url)
    base_path = urlparse(post.media_url).path
    if base_path.startswith("/media/website/uploads/"):
        _ensure_upload_on_disk(db, os.path.basename(base_path))

    if not fpath or not os.path.isfile(fpath):
        raise HTTPException(status_code=404, detail="Image file not found on server")

    uploads_root = os.path.realpath(WEBSITE_UPLOADS_DIR)
    is_upload = os.path.commonpath([uploads_root, fpath]) == uploads_root

    if is_upload:
        dest_path = fpath
        stored_name = os.path.basename(fpath)
        next_base_url = base_path
    else:
        stem, ext = os.path.splitext(os.path.basename(fpath))
        safe_stem = re.sub(r"[^A-Za-z0-9_-]+", "-", stem).strip("-") or "rotated"
        stored_name = f"{safe_stem[:40]}-{uuid.uuid4().hex[:8]}{ext.lower()}"
        dest_path = os.path.join(WEBSITE_UPLOADS_DIR, stored_name)
        next_base_url = f"/media/website/uploads/{stored_name}"

    with Image.open(fpath) as im:
        im = ImageOps.exif_transpose(im)
        if req.direction == "ccw":
            im = im.transpose(Image.ROTATE_90)
        elif req.direction == "180":
            im = im.transpose(Image.ROTATE_180)
        else:
            im = im.transpose(Image.ROTATE_270)
        ext = os.path.splitext(dest_path)[1].lower()
        if ext in (".jpg", ".jpeg") and im.mode not in ("RGB", "L"):
            im = im.convert("RGB")
        im.save(dest_path, quality=92, optimize=True)

    _upsert_media_asset(db, stored_name, dest_path)
    new_url = f"{next_base_url}?v={int(time.time() * 1000)}"
    return crud.update_website_post(db, post_id, schemas.WebsitePostUpdate(media_url=new_url))


@app.delete("/admin/website/posts/{post_id}")
def delete_website_post(
    post_id: int,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    deleted_url = crud.delete_website_post(db, post_id)
    if not deleted_url:
        raise HTTPException(status_code=404, detail="Website post not found")
    _cleanup_unused_upload(db, deleted_url)
    return {"detail": "Website post deleted"}


@app.post("/admin/website/cards", response_model=schemas.WebsiteCardResponse)
def create_website_card(
    card: schemas.WebsiteCardCreate,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    return crud.create_website_card(db, card)


@app.put("/admin/website/cards/reorder", response_model=List[schemas.WebsiteCardResponse])
def reorder_website_cards(
    payload: schemas.WebsiteCardReorderRequest,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    return crud.reorder_website_cards(db, payload.items)


@app.put("/admin/website/cards/{card_id}", response_model=schemas.WebsiteCardResponse)
def update_website_card(
    card_id: int,
    card_update: schemas.WebsiteCardUpdate,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    existing = db.query(models.WebsiteCard).filter(models.WebsiteCard.id == card_id).first()
    if not existing:
        raise HTTPException(status_code=404, detail="Website card not found")
    old_url = existing.image_url
    updated = crud.update_website_card(db, card_id, card_update)
    if card_update.image_url and old_url and old_url != card_update.image_url:
        _cleanup_unused_upload(db, old_url)
    return updated


@app.delete("/admin/website/cards/{card_id}")
def delete_website_card(
    card_id: int,
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    existing = db.query(models.WebsiteCard).filter(models.WebsiteCard.id == card_id).first()
    if not existing:
        raise HTTPException(status_code=404, detail="Website card not found")
    old_url = existing.image_url
    crud.delete_website_card(db, card_id)
    if old_url:
        _cleanup_unused_upload(db, old_url)
    return {"detail": "Website card deleted"}


@app.put("/admin/website/settings")
def update_website_settings(
    updates: dict = Body(...),
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    return crud.update_website_settings(db, updates)


@app.post("/admin/website/reset-defaults")
def reset_website_defaults(
    db: Session = Depends(get_db),
    ctx = Depends(get_session_context),
):
    _require_admin(ctx)
    return {
        "settings": crud.reset_website_defaults(db),
        "posts": crud.get_website_posts(db, include_unpublished=True),
        "cards": crud.get_website_cards(db, include_unpublished=True),
    }
