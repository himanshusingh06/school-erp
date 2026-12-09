from sqlalchemy import Boolean, Column, Integer, String, Text, LargeBinary, Enum, ForeignKey, Table, UniqueConstraint
from sqlalchemy.orm import relationship
from .database import Base
import enum
from datetime import datetime

class RoleEnum(str, enum.Enum):
    admin = "admin"
    teacher = "teacher"
    student = "student"
    parent = "parent"
    accountant = "accountant"

class EnrollmentStatusEnum(str, enum.Enum):
    active = "active"
    promoted = "promoted"
    repeated = "repeated"
    transferred = "transferred"
    discontinued = "discontinued"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), nullable=False, default=RoleEnum.student)
    is_active = Column(Boolean, default=True)
    phone = Column(String, nullable=True)
    address = Column(String, nullable=True)
    date_of_birth = Column(String, nullable=True)
    student_profile = relationship("StudentProfile", back_populates="user", uselist=False)
    teacher_profile = relationship("TeacherProfile", back_populates="user", uselist=False)
    parent_profile = relationship("ParentProfile", back_populates="user", uselist=False)

class AcademicSession(Base):
    __tablename__ = "academic_sessions"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    start_date = Column(String, nullable=False)
    end_date = Column(String, nullable=False)
    is_active = Column(Boolean, default=False)
    classrooms = relationship("ClassRoom", back_populates="session")
    enrollments = relationship("StudentSessionEnrollment", back_populates="session")
    assignments = relationship("Assignment", back_populates="session")

class ClassRoom(Base):
    __tablename__ = "classrooms"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    grade = Column(String, nullable=False)
    section = Column(String, nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    class_teacher_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    session = relationship("AcademicSession", back_populates="classrooms")
    students = relationship("StudentProfile", back_populates="classroom")
    assignments = relationship("Assignment", back_populates="classroom")
    enrollments = relationship("StudentSessionEnrollment", back_populates="classroom")
    class_teacher = relationship("User", foreign_keys=[class_teacher_id])

class TeacherProfile(Base):
    __tablename__ = "teacher_profiles"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    department = Column(String, nullable=True)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=True)
    user = relationship("User", back_populates="teacher_profile")
    classroom = relationship("ClassRoom")

class ParentProfile(Base):
    __tablename__ = "parent_profiles"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    phone = Column(String, nullable=True)
    address = Column(String, nullable=True)
    user = relationship("User", back_populates="parent_profile")
    children = relationship("StudentProfile", back_populates="parent")

class StudentProfile(Base):
    __tablename__ = "student_profiles"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=True)
    parent_id = Column(Integer, ForeignKey("parent_profiles.id"), nullable=True)
    roll_number = Column(String, nullable=True)
    registration_number = Column(String, unique=True, nullable=True)
    grade = Column(String, nullable=True)
    user = relationship("User", back_populates="student_profile")
    classroom = relationship("ClassRoom", back_populates="students")
    parent = relationship("ParentProfile", back_populates="children")
    enrollments = relationship("StudentSessionEnrollment", back_populates="student_profile")

class StudentSessionEnrollment(Base):
    __tablename__ = "student_session_enrollments"
    __table_args__ = (UniqueConstraint('student_profile_id', 'session_id', name='uq_student_session'),)
    id = Column(Integer, primary_key=True, index=True)
    student_profile_id = Column(Integer, ForeignKey("student_profiles.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=False)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=True)
    roll_number = Column(String, nullable=True)
    status = Column(Enum(EnrollmentStatusEnum), default=EnrollmentStatusEnum.active)
    student_profile = relationship("StudentProfile", back_populates="enrollments")
    session = relationship("AcademicSession", back_populates="enrollments")
    classroom = relationship("ClassRoom", back_populates="enrollments")

class Assignment(Base):
    __tablename__ = "assignments"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    due_date = Column(String, nullable=True)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    created_at = Column(String, nullable=True, default=lambda: datetime.utcnow().isoformat())
    classroom = relationship("ClassRoom", back_populates="assignments")
    teacher = relationship("User")
    session = relationship("AcademicSession", back_populates="assignments")

class AttendanceRecord(Base):
    __tablename__ = "attendance_records"
    id = Column(Integer, primary_key=True, index=True)
    student_profile_id = Column(Integer, ForeignKey("student_profiles.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    date = Column(String, nullable=False)
    status = Column(String, nullable=False)  # Present, Absent
    remarks = Column(String, nullable=True)
    student_profile = relationship("StudentProfile")
    session = relationship("AcademicSession")

class ClassFeeConfig(Base):
    __tablename__ = "class_fee_configs"
    id = Column(Integer, primary_key=True, index=True)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    title = Column(String, nullable=False)
    month = Column(String, nullable=False)  # format "YYYY-MM"
    due_date = Column(String, nullable=False)  # format "YYYY-MM-DD"
    classroom = relationship("ClassRoom")
    session = relationship("AcademicSession")
    items = relationship("FeeConfigItem", back_populates="class_fee_config", cascade="all, delete-orphan")

class FeeConfigItem(Base):
    __tablename__ = "fee_config_items"
    id = Column(Integer, primary_key=True, index=True)
    class_fee_config_id = Column(Integer, ForeignKey("class_fee_configs.id"), nullable=False)
    head_name = Column(String, nullable=False)  # e.g. "tuition fee", "admission fee"
    amount = Column(Integer, nullable=False)
    class_fee_config = relationship("ClassFeeConfig", back_populates="items")

class FeeRecord(Base):
    __tablename__ = "fee_records"
    id = Column(Integer, primary_key=True, index=True)
    student_profile_id = Column(Integer, ForeignKey("student_profiles.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=False)
    class_fee_config_id = Column(Integer, ForeignKey("class_fee_configs.id"), nullable=True)
    title = Column(String, nullable=False)
    amount_due = Column(Integer, nullable=False)
    due_date = Column(String, nullable=False)
    discount = Column(Integer, default=0)
    paid_amount = Column(Integer, default=0)
    status = Column(String, nullable=False, default="Pending")
    
    student_profile = relationship("StudentProfile")
    session = relationship("AcademicSession")
    payments = relationship("FeePayment", back_populates="fee_record")
    items = relationship("FeeRecordItem", back_populates="fee_record", cascade="all, delete-orphan")

class FeeRecordItem(Base):
    __tablename__ = "fee_record_items"
    id = Column(Integer, primary_key=True, index=True)
    fee_record_id = Column(Integer, ForeignKey("fee_records.id"), nullable=False)
    head_name = Column(String, nullable=False)
    amount = Column(Integer, nullable=False)
    fee_record = relationship("FeeRecord", back_populates="items")

class FeePayment(Base):
    __tablename__ = "fee_payments"
    id = Column(Integer, primary_key=True, index=True)
    fee_record_id = Column(Integer, ForeignKey("fee_records.id"), nullable=False)
    amount_paid = Column(Integer, nullable=False)
    discount = Column(Integer, default=0)
    receipt_number = Column(String, unique=True, nullable=False)
    additional_fee_head = Column(String, nullable=True)
    additional_fee_amount = Column(Integer, default=0)
    remarks = Column(String, nullable=True)
    payment_date = Column(String, nullable=False)
    payment_method = Column(String, nullable=False)
    fee_record = relationship("FeeRecord", back_populates="payments")

class Subject(Base):
    __tablename__ = "subjects"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=True)
    classroom = relationship("ClassRoom")

class TeacherClassSubject(Base):
    __tablename__ = "teacher_class_subjects"
    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    teacher = relationship("User")
    classroom = relationship("ClassRoom")
    subject = relationship("Subject")
    session = relationship("AcademicSession")

class Exam(Base):
    __tablename__ = "exams"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=False)
    session = relationship("AcademicSession")

class Mark(Base):
    __tablename__ = "marks"
    id = Column(Integer, primary_key=True, index=True)
    student_profile_id = Column(Integer, ForeignKey("student_profiles.id"), nullable=False)
    exam_id = Column(Integer, ForeignKey("exams.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    marks_obtained = Column(Integer, nullable=False)
    max_marks = Column(Integer, nullable=False)
    student_profile = relationship("StudentProfile")
    exam = relationship("Exam")
    subject = relationship("Subject")

class TimetableSlot(Base):
    __tablename__ = "timetable_slots"
    id = Column(Integer, primary_key=True, index=True)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    day_of_week = Column(String, nullable=False)
    start_time = Column(String, nullable=False)
    end_time = Column(String, nullable=False)
    classroom = relationship("ClassRoom")
    subject = relationship("Subject")
    teacher = relationship("User")
    session = relationship("AcademicSession")

class Notice(Base):
    __tablename__ = "notices"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    content = Column(String, nullable=False)
    target_audience = Column(String, nullable=False, default="all")
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    created_at = Column(String, nullable=True, default=lambda: datetime.utcnow().isoformat())
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    author = relationship("User")
    session = relationship("AcademicSession")

class ExamTimetable(Base):
    __tablename__ = "exam_timetables"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    class_id = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("academic_sessions.id"), nullable=True)
    exam_date = Column(String, nullable=False)
    start_time = Column(String, nullable=False)
    end_time = Column(String, nullable=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    classroom = relationship("ClassRoom")
    subject = relationship("Subject")
    author = relationship("User")
    session = relationship("AcademicSession")

class AdmissionInquiry(Base):
    __tablename__ = "admission_inquiries"
    id = Column(Integer, primary_key=True, index=True)
    student_name = Column(String, nullable=False)
    parent_name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    email = Column(String, nullable=True)
    grade = Column(String, nullable=False)
    previous_school = Column(String, nullable=True)
    address = Column(String, nullable=True)
    message = Column(String, nullable=True)
    status = Column(String, default="pending")
    created_at = Column(String, nullable=True, default=lambda: datetime.utcnow().isoformat())


class WebsitePost(Base):
    __tablename__ = "website_posts"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=True)
    subtitle = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    badge = Column(String, nullable=True)
    event_date = Column(String, nullable=True)
    media_url = Column(String, nullable=False)
    media_type = Column(String, nullable=False, default="image")  # image | video
    section = Column(String, nullable=False, index=True, default="gallery")  # hero | principal | about | academics | culture | staff | beyond | gallery
    position = Column(String, nullable=False, default="grid")  # featured | top | grid | side | carousel | note
    card_size = Column(String, nullable=False, default="standard")  # standard | wide | tall
    focal_point = Column(String, nullable=False, default="center")  # center | top | bottom | left | right
    display_order = Column(Integer, nullable=False, default=0)
    show_in_gallery = Column(Boolean, nullable=False, default=True)
    is_published = Column(Boolean, nullable=False, default=True)
    created_at = Column(String, nullable=True, default=lambda: datetime.utcnow().isoformat())
    updated_at = Column(String, nullable=True, default=lambda: datetime.utcnow().isoformat())


class WebsiteCard(Base):
    __tablename__ = "website_cards"
    id = Column(Integer, primary_key=True, index=True)
    group = Column(String, nullable=False, index=True)  # staff_member | academic_pillar | activity | event | testimonial | alumni | admission_step
    title = Column(String, nullable=False)
    subtitle = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    badge = Column(String, nullable=True)
    meta = Column(String, nullable=True)
    icon_name = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    focal_point = Column(String, nullable=False, default="center")
    display_order = Column(Integer, nullable=False, default=0)
    is_published = Column(Boolean, nullable=False, default=True)
    created_at = Column(String, nullable=True, default=lambda: datetime.utcnow().isoformat())


class WebsiteConfig(Base):
    __tablename__ = "website_config"
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String, unique=True, index=True, nullable=False)
    value = Column(Text, nullable=False)
    updated_at = Column(String, nullable=True, default=lambda: datetime.utcnow().isoformat())


class WebsiteMediaAsset(Base):
    __tablename__ = "website_media_assets"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, unique=True, index=True, nullable=False)
    content_type = Column(String, nullable=False, default="application/octet-stream")
    data = Column(LargeBinary, nullable=False)
    size_bytes = Column(Integer, nullable=False, default=0)
    created_at = Column(String, nullable=True, default=lambda: datetime.utcnow().isoformat())
