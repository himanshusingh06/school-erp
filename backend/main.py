from fastapi import FastAPI, Depends, HTTPException, status
from typing import List, Optional
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
from fastapi.middleware.cors import CORSMiddleware

from app import models, schemas, crud, auth
from app.database import engine, get_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="School ERP System", description="MVP Backend Phase 8")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def get_current_user_email_and_role(token: str = Depends(oauth2_scheme)):
    try:
        payload = auth.jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        role: str = payload.get("role")
        if email is None or role is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return email, role
    except auth.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

@app.post("/users/", response_model=schemas.UserWithProfileResponse)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    return crud.create_user(db=db, user=user)

@app.get("/users/", response_model=List[schemas.UserWithProfileResponse])
def read_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_users(db, skip=skip, limit=limit)

@app.put("/users/{user_id}", response_model=schemas.UserWithProfileResponse)
def update_user(user_id: int, user_update: schemas.UserUpdate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    updated_user = crud.update_user(db=db, user_id=user_id, user_update=user_update)
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    return updated_user

@app.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    deleted_user = crud.delete_user(db=db, user_id=user_id)
    if not deleted_user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"detail": "User deleted"}

@app.get("/classes/", response_model=List[schemas.ClassRoomResponse])
def read_classes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_classes(db, skip=skip, limit=limit)

@app.post("/classes/", response_model=schemas.ClassRoomResponse)
def create_class(classroom: schemas.ClassRoomCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.create_class(db=db, classroom=classroom)

@app.put("/classes/{class_id}", response_model=schemas.ClassRoomResponse)
def update_class(class_id: int, class_update: schemas.ClassRoomUpdate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    updated_class = crud.update_class(db=db, class_id=class_id, class_update=class_update)
    if not updated_class:
        raise HTTPException(status_code=404, detail="Class not found")
    return updated_class

@app.delete("/classes/{class_id}")
def delete_class(class_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    deleted_class = crud.delete_class(db=db, class_id=class_id)
    if not deleted_class:
        raise HTTPException(status_code=404, detail="Class not found")
    return {"detail": "Class deleted"}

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

@app.get("/users/me", response_model=schemas.UserWithProfileResponse)
def read_users_me(current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    user = crud.get_user_by_email(db, email=email)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.put("/users/me/profile", response_model=schemas.UserResponse)
def update_profile(profile_data: schemas.ProfileSelfUpdate, current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    user = crud.get_user_by_email(db, email=email)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    updated = crud.update_own_profile(db, user.id, profile_data)
    return updated

@app.post("/students/link-parent", response_model=schemas.UserResponse)
def link_parent(parent_data: schemas.ParentLinkCreate, current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    if role != "student":
        raise HTTPException(status_code=403, detail="Only students can link parents")
    student_user = crud.get_user_by_email(db, email=email)
    return crud.link_parent_to_student(db, student_id=student_user.id, parent_data=parent_data)

@app.get("/students/my-parent", response_model=Optional[schemas.ParentInfoResponse])
def get_my_parent(current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    if role != "student":
        raise HTTPException(status_code=403, detail="Only students can view their parents")
    student_user = crud.get_user_by_email(db, email=email)
    return crud.get_student_parent_info(db, student_user.id)

@app.put("/students/my-parent", response_model=Optional[schemas.ParentInfoResponse])
def update_my_parent(parent_data: schemas.ParentUpdateData, current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    if role != "student":
        raise HTTPException(status_code=403, detail="Only students can update their parents")
    student_user = crud.get_user_by_email(db, email=email)
    return crud.update_student_parent(db, student_user.id, parent_data)

@app.get("/students/classmates", response_model=List[schemas.ClassmateResponse])
def get_my_classmates(current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    if role != "student":
        raise HTTPException(status_code=403, detail="Only students can view classmates")
    student_user = crud.get_user_by_email(db, email=email)
    return crud.get_classmates(db, student_user.id)

@app.get("/parents/children", response_model=List[schemas.UserResponse])
def get_children(current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    if role != "parent":
        raise HTTPException(status_code=403, detail="Only parents can view children")
    parent_user = crud.get_user_by_email(db, email=email)
    return crud.get_parent_children(db, parent_user_id=parent_user.id)

@app.get("/parents/children-detail", response_model=List[schemas.ChildDetailResponse])
def get_children_detail(current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    if role != "parent":
        raise HTTPException(status_code=403, detail="Only parents can view children detail")
    parent_user = crud.get_user_by_email(db, email=email)
    return crud.get_children_detail(db, parent_user.id)

@app.get("/teachers/my-students", response_model=List[schemas.StudentProfileDetailResponse])
def get_my_students(current=Depends(get_current_user_email_and_role), db: Session = Depends(get_db)):
    email, role = current
    if role != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can view their students")
    teacher_user = crud.get_user_by_email(db, email=email)
    return crud.get_students_for_teacher(db, teacher_user.id)

@app.post("/sessions/", response_model=schemas.AcademicSessionResponse)
def create_session(session: schemas.AcademicSessionCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create sessions")
    return crud.create_session(db, session)

@app.get("/sessions/", response_model=List[schemas.AcademicSessionResponse])
def list_sessions(db: Session = Depends(get_db)):
    return crud.get_sessions(db)

@app.put("/sessions/{session_id}", response_model=schemas.AcademicSessionResponse)
def update_session(session_id: int, session: schemas.AcademicSessionUpdate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can update sessions")
    return crud.update_session(db, session_id, session)

@app.put("/sessions/{session_id}/activate", response_model=schemas.AcademicSessionResponse)
def activate_session(session_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can activate sessions")
    return crud.activate_session(db, session_id)

@app.post("/sessions/promote")
def promote_students(promotion_request: schemas.PromotionRequest, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can promote students")
    return crud.promote_students(db, promotion_request)

@app.get("/sessions/{session_id}/students", response_model=List[schemas.StudentEnrollmentResponse])
def get_session_students(session_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_students_by_session(db, session_id)

@app.post("/assignments/", response_model=schemas.AssignmentResponse)
def create_assignment(assignment: schemas.AssignmentCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    user = crud.get_user_by_email(db, email=email)
    return crud.create_assignment(db, assignment, teacher_id=user.id)

@app.get("/assignments/", response_model=List[schemas.AssignmentResponse])
def get_assignments(class_id: Optional[int] = None, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    if class_id:
        return crud.get_assignments_by_class(db, class_id)
    return []

@app.get("/students/my-assignments", response_model=List[schemas.AssignmentResponse])
def get_my_assignments(db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "student":
        raise HTTPException(status_code=403, detail="Not authorized")
    user = crud.get_user_by_email(db, email=email)
    return crud.get_assignments_for_student(db, user.id)

@app.put("/assignments/{assignment_id}", response_model=schemas.AssignmentResponse)
def update_assignment(assignment_id: int, assignment: schemas.AssignmentUpdate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.update_assignment(db, assignment_id, assignment)

@app.delete("/assignments/{assignment_id}")
def delete_assignment(assignment_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    crud.delete_assignment(db, assignment_id)
    return {"detail": "Assignment deleted"}

@app.post("/attendance/", response_model=schemas.AttendanceResponse)
def create_attendance(attendance: schemas.AttendanceCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.create_attendance(db, attendance)

@app.get("/attendance/student/{student_id}", response_model=List[schemas.AttendanceResponse])
def get_student_attendance_records(student_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    return crud.get_attendance_for_student(db, student_profile_id=student_id)

@app.post("/fees/", response_model=schemas.FeeRecordResponse)
def create_fee_record(fee: schemas.FeeRecordCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage fees")
    return crud.create_fee_record(db, fee)

@app.post("/fees/class-config", response_model=schemas.ClassFeeConfigResponse)
def create_class_fee_config(config: schemas.ClassFeeConfigCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    active_session = db.query(models.AcademicSession).filter(models.AcademicSession.is_active == True).first()
    if not active_session:
        raise HTTPException(status_code=400, detail="No active academic session found")
    return crud.create_class_fee_config(db, config, active_session.id)

@app.get("/fees/class-config", response_model=List[schemas.ClassFeeConfigResponse])
def get_class_fee_configs(db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "accountant"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_class_fee_configs(db)

@app.put("/fees/class-config/{config_id}", response_model=schemas.ClassFeeConfigResponse)
def update_class_fee_config(config_id: int, config_data: schemas.ClassFeeConfigUpdate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    updated = crud.update_class_fee_config(db, config_id, config_data)
    if not updated:
        raise HTTPException(status_code=404, detail="Config not found")
    return updated

@app.delete("/fees/class-config/{config_id}")
def delete_class_fee_config(config_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    deleted = crud.delete_class_fee_config(db, config_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Config not found")
    return {"detail": "Config deleted"}

@app.get("/students/search", response_model=schemas.StudentSearchResponse)
def search_student(registration_number: str, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "accountant":
        raise HTTPException(status_code=403, detail="Not authorized")
    student = crud.get_student_by_registration_number(db, registration_number)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@app.get("/fees/student/{student_id}", response_model=List[schemas.FeeRecordResponse])
def get_student_fees(student_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    is_student_view = True if role in ["student", "parent"] else False
    return crud.get_student_fees(db, student_profile_id=student_id, is_student_view=is_student_view)

@app.post("/fees/{fee_id}/pay", response_model=schemas.FeePaymentResponse)
def pay_fee(fee_id: int, payment: schemas.FeePaymentCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "accountant"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_payment = crud.pay_fee_record(db, fee_id, payment)
    if not db_payment:
        raise HTTPException(status_code=404, detail="Fee record not found")
    return db_payment

@app.post("/subjects/", response_model=schemas.SubjectResponse)
def create_subject(subject: schemas.SubjectCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage subjects")
    return crud.create_subject(db, subject)

@app.post("/exams/", response_model=schemas.ExamResponse)
def create_exam(exam: schemas.ExamCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can manage exams")
    return crud.create_exam(db, exam)

@app.post("/marks/", response_model=schemas.MarkResponse)
def record_marks(mark: schemas.MarkCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.record_marks(db, mark)

@app.get("/marks/student/{student_id}", response_model=List[schemas.MarkResponse])
def get_student_marks(student_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    return crud.get_marks_for_student(db, student_profile_id=student_id)

@app.post("/admissions/", response_model=schemas.UserWithProfileResponse)
def admit_student(admission_data: schemas.AdmissionCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    if crud.get_user_by_email(db, email=admission_data.email):
        raise HTTPException(status_code=400, detail="Email already registered")
        
    active_session = db.query(models.AcademicSession).filter(models.AcademicSession.is_active == True).first()
    active_session_id = active_session.id if active_session else None
    
    return crud.admit_student(db, admission_data, active_session_id)

@app.post("/sessions/{session_id}/bulk-enroll")
def bulk_enroll_students(session_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    count = crud.bulk_enroll_students(db, session_id)
    return {"detail": f"Successfully enrolled {count} students into session {session_id}"}

@app.post("/schedule/assign", response_model=schemas.TeacherClassSubjectResponse)
def assign_teacher_schedule(schedule_data: schemas.TeacherClassSubjectCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.assign_teacher_schedule(db, schedule_data)

@app.get("/schedule/class/{class_id}", response_model=List[schemas.TeacherClassSubjectResponse])
def get_class_schedule(class_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    return crud.get_class_schedule(db, class_id)

@app.get("/history/sessions/{session_id}/students", response_model=List[schemas.StudentEnrollmentResponse])
def get_historical_students(session_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_historical_students(db, session_id)

@app.get("/history/sessions/{session_id}/marks", response_model=List[schemas.MarkResponse])
def get_historical_marks(session_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_historical_marks(db, session_id)

@app.get("/subjects/", response_model=List[schemas.SubjectResponse])
def get_subjects(db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    return crud.get_subjects(db)

@app.delete("/subjects/{subject_id}")
def delete_subject(subject_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete subjects")
    sub = crud.delete_subject(db, subject_id)
    if not sub:
        raise HTTPException(status_code=404, detail="Subject not found")
    return {"detail": "Subject deleted"}

@app.post("/timetable/", response_model=schemas.TimetableSlotResponse)
def create_timetable_slot(slot: schemas.TimetableSlotCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create timetable slots")
    return crud.create_timetable_slot(db, slot)

@app.get("/timetable/class/{class_id}", response_model=List[schemas.TimetableSlotResponse])
def get_timetable_for_class(class_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    return crud.get_timetable_for_class(db, class_id)

@app.delete("/timetable/{slot_id}")
def delete_timetable_slot(slot_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete timetable slots")
    slot = crud.delete_timetable_slot(db, slot_id)
    if not slot:
        raise HTTPException(status_code=404, detail="Slot not found")
    return {"detail": "Timetable slot deleted"}

@app.post("/classes/{class_id}/teacher", response_model=schemas.ClassRoomResponse)
def assign_class_teacher(class_id: int, teacher_data: schemas.ClassTeacherUpdate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can assign class teachers")
    classroom = crud.update_class_teacher(db, class_id, teacher_data.teacher_id)
    if not classroom:
        raise HTTPException(status_code=404, detail="Class not found")
    return classroom

@app.post("/classes/{class_id}/enroll", response_model=List[schemas.UserWithProfileResponse])
def enroll_students_in_class(class_id: int, enroll_data: schemas.ClassEnrollCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can enroll students")
    
    profiles = db.query(models.StudentProfile).filter(models.StudentProfile.user_id.in_(enroll_data.student_ids)).all()
    student_profile_ids = [p.id for p in profiles]
    
    crud.assign_students_to_section(db, student_profile_ids, class_id)
    return crud.get_students_in_class(db, class_id)

@app.get("/classes/{class_id}/students", response_model=List[schemas.UserWithProfileResponse])
def get_students_in_class(class_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    return crud.get_students_in_class(db, class_id)

@app.get("/attendance/class/{class_id}", response_model=List[schemas.AttendanceWithStudentResponse])
def get_class_attendance(class_id: int, date: str, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    return crud.get_attendance_by_class_and_date(db, class_id, date)

@app.post("/attendance/class/{class_id}/bulk", response_model=List[schemas.AttendanceWithStudentResponse])
def save_bulk_attendance(class_id: int, bulk_data: schemas.BulkAttendanceCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized to mark attendance")
    return crud.save_bulk_attendance(db, class_id, bulk_data)

@app.get("/students/my-attendance", response_model=List[schemas.AttendanceResponse])
def get_my_attendance(db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "student":
        raise HTTPException(status_code=403, detail="Not authorized")
    user = crud.get_user_by_email(db, email)
    return crud.get_student_attendance(db, user.id)

@app.get("/students/my-profile", response_model=schemas.StudentProfileDetailResponse)
def get_my_profile(db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "student":
        raise HTTPException(status_code=403, detail="Not authorized")
    user = crud.get_user_by_email(db, email)
    profile = db.query(models.StudentProfile).filter(models.StudentProfile.user_id == user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    c = profile.classroom
    return {
        "id": profile.id,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "email": user.email,
        "registration_number": profile.registration_number,
        "roll_number": profile.roll_number,
        "class_name": f"{c.grade}-{c.section}" if c else None
    }

@app.post("/classes/{class_id}/assign-section")
def assign_section(class_id: int, request: schemas.SectionAssignRequest, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    crud.assign_students_to_section(db, request.student_profile_ids, class_id)
    return {"detail": "Students assigned and roll numbers generated"}

@app.get("/classes/grade/{grade}/students", response_model=List[schemas.StudentProfileDetailResponse])
def get_students_by_grade(grade: str, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    return crud.get_students_by_grade(db, grade)

@app.get("/admin/stats")
def get_admin_stats(db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    users = db.query(models.User).count()
    classes = db.query(models.ClassRoom).count()
    active_session = db.query(models.AcademicSession).filter(models.AcademicSession.is_active == True).first()
    return {
        "users": users,
        "classes": classes,
        "session": active_session.name if active_session else "None"
    }

@app.post("/notices/", response_model=schemas.NoticeResponse)
def create_notice(notice: schemas.NoticeCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create notices")
    user = crud.get_user_by_email(db, email=email)
    return crud.create_notice(db, notice, author_id=user.id)

@app.get("/notices/", response_model=List[schemas.NoticeResponse])
def get_notices(db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    # Admin sees all notices regardless of date and target
    if role == "admin":
        return crud.get_notices(db, target_audience="admin", limit_days=0)
    else:
        return crud.get_notices(db, target_audience=role, limit_days=30)

@app.put("/notices/{notice_id}", response_model=schemas.NoticeResponse)
def update_notice(notice_id: int, notice: schemas.NoticeUpdate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can update notices")
    updated = crud.update_notice(db, notice_id, notice)
    if not updated:
        raise HTTPException(status_code=404, detail="Notice not found")
    return updated

@app.delete("/notices/{notice_id}")
def delete_notice(notice_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete notices")
    deleted = crud.delete_notice(db, notice_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Notice not found")
    return {"detail": "Notice deleted"}

@app.post("/exams/timetable/", response_model=schemas.ExamTimetableResponse)
def create_exam_timetable(exam_data: schemas.ExamTimetableCreate, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    user = crud.get_user_by_email(db, email=email)
    return crud.create_exam_timetable(db, exam_data, author_id=user.id)

@app.get("/exams/timetable/{class_id}", response_model=List[schemas.ExamTimetableResponse])
def get_exam_timetable(class_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    # All authorized users can view the exam timetable for a class
    return crud.get_exam_timetable_by_class(db, class_id)

@app.delete("/exams/timetable/{exam_id}")
def delete_exam_timetable(exam_id: int, db: Session = Depends(get_db), current=Depends(get_current_user_email_and_role)):
    email, role = current
    if role not in ["admin", "teacher"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    deleted = crud.delete_exam_timetable(db, exam_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Exam slot not found")
    return {"detail": "Exam slot deleted"}


