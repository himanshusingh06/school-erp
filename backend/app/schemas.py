from pydantic import BaseModel, EmailStr
from typing import Optional, List
from .models import RoleEnum, EnrollmentStatusEnum

class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: RoleEnum = RoleEnum.student

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[RoleEnum] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    id: int
    is_active: bool
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None

    class Config:
        from_attributes = True

class ProfileSelfUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    password: Optional[str] = None

class ClassRoomBase(BaseModel):
    name: str
    grade: str
    section: str

class ClassRoomCreate(ClassRoomBase):
    session_id: Optional[int] = None

class ClassRoomUpdate(BaseModel):
    name: Optional[str] = None
    grade: Optional[str] = None
    section: Optional[str] = None
    session_id: Optional[int] = None
    class_teacher_id: Optional[int] = None

class ClassRoomResponse(ClassRoomBase):
    id: int
    session_id: Optional[int] = None
    class_teacher_id: Optional[int] = None

    class Config:
        from_attributes = True

class ClassEnrollCreate(BaseModel):
    student_ids: List[int]

class ClassTeacherUpdate(BaseModel):
    teacher_id: int

class StudentProfileBase(BaseModel):
    class_id: Optional[int] = None
    parent_id: Optional[int] = None
    roll_number: Optional[str] = None

class StudentProfileResponse(StudentProfileBase):
    id: int
    user_id: int
    registration_number: Optional[str] = None
    grade: Optional[str] = None

    class Config:
        from_attributes = True

class ParentLinkCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    password: str

class ParentInfoResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None

    class Config:
        from_attributes = True

class ParentUpdateData(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None

class UserWithProfileResponse(UserResponse):
    student_profile: Optional[StudentProfileResponse] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

class AcademicSessionBase(BaseModel):
    name: str
    start_date: str
    end_date: str

class AcademicSessionCreate(AcademicSessionBase):
    pass

class AcademicSessionUpdate(BaseModel):
    name: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None

class AcademicSessionResponse(AcademicSessionBase):
    id: int
    is_active: bool

    class Config:
        from_attributes = True

class AssignmentBase(BaseModel):
    title: str
    description: Optional[str] = None
    due_date: Optional[str] = None
    class_id: int

class AssignmentCreate(AssignmentBase):
    pass

class AssignmentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[str] = None

class AssignmentResponse(AssignmentBase):
    id: int
    teacher_id: int
    session_id: Optional[int] = None
    created_at: Optional[str] = None
    teacher_name: Optional[str] = None

    class Config:
        from_attributes = True

class ClassmateResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    roll_number: Optional[str] = None
    registration_number: Optional[str] = None

    class Config:
        from_attributes = True

class ChildDetailResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    class_name: Optional[str] = None
    roll_number: Optional[str] = None
    registration_number: Optional[str] = None

    class Config:
        from_attributes = True

class PromotionAction(BaseModel):
    student_profile_id: int
    action: str  # "promote", "repeat", "transfer", "discontinue"
    target_class_id: Optional[int] = None
    roll_number: Optional[str] = None

class PromotionRequest(BaseModel):
    source_session_id: int
    target_session_id: int
    target_class_id: Optional[int] = None
    actions: List[PromotionAction]

class StudentEnrollmentResponse(BaseModel):
    id: int
    student_profile_id: Optional[int] = None
    student_name: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    registration_number: Optional[str] = None
    class_id: Optional[int] = None
    class_name: str
    grade: Optional[str] = None
    section: Optional[str] = None
    session_id: Optional[int] = None
    session_name: str
    roll_number: Optional[str] = None
    status: str

    class Config:
        from_attributes = True

class AttendanceCreate(BaseModel):
    student_profile_id: int
    date: str
    status: str
    remarks: Optional[str] = None

class AttendanceRecordCreate(BaseModel):
    student_profile_id: int
    status: str
    remarks: Optional[str] = None

class BulkAttendanceCreate(BaseModel):
    date: str
    records: List[AttendanceRecordCreate]

class AttendanceResponse(BaseModel):
    id: int
    student_profile_id: int
    session_id: Optional[int] = None
    date: str
    status: str
    remarks: Optional[str] = None

    class Config:
        from_attributes = True

class FeeConfigItemCreate(BaseModel):
    head_name: str
    amount: int

class FeeConfigItemResponse(BaseModel):
    id: int
    head_name: str
    amount: int

    class Config:
        from_attributes = True

class ClassFeeConfigCreate(BaseModel):
    class_id: int
    title: str
    month: str
    due_date: str
    items: List[FeeConfigItemCreate]

class ClassFeeConfigUpdate(BaseModel):
    title: Optional[str] = None
    month: Optional[str] = None
    due_date: Optional[str] = None
    items: Optional[List[FeeConfigItemCreate]] = None

class ClassFeeConfigResponse(BaseModel):
    id: int
    class_id: int
    session_id: Optional[int] = None
    title: str
    month: str
    due_date: str
    items: List[FeeConfigItemResponse]

    class Config:
        from_attributes = True

class FeeRecordItemResponse(BaseModel):
    id: int
    head_name: str
    amount: int

    class Config:
        from_attributes = True

class FeeRecordCreate(BaseModel):
    student_profile_id: int
    session_id: int
    title: str
    amount_due: int
    due_date: str

class FeeRecordResponse(BaseModel):
    id: int
    student_profile_id: int
    session_id: int
    class_fee_config_id: Optional[int] = None
    title: str
    amount_due: int
    due_date: str
    discount: int
    paid_amount: int
    status: str
    items: List[FeeRecordItemResponse] = []
    payments: List['FeePaymentResponse'] = []

    class Config:
        from_attributes = True

class FeePaymentCreate(BaseModel):
    amount_paid: int
    payment_method: str
    discount: Optional[int] = 0
    additional_fee_head: Optional[str] = None
    additional_fee_amount: Optional[int] = 0
    remarks: Optional[str] = None
    payment_date: Optional[str] = None

class FeePaymentResponse(BaseModel):
    id: int
    fee_record_id: int
    amount_paid: int
    discount: int
    receipt_number: str
    additional_fee_head: Optional[str] = None
    additional_fee_amount: int
    remarks: Optional[str] = None
    payment_date: str
    payment_method: str

    class Config:
        from_attributes = True

class SubjectCreate(BaseModel):
    name: str
    class_id: Optional[int] = None

class SubjectResponse(BaseModel):
    id: int
    name: str
    class_id: Optional[int] = None

    class Config:
        from_attributes = True

class TimetableSlotCreate(BaseModel):
    class_id: int
    subject_id: int
    teacher_id: int
    day_of_week: str
    start_time: str
    end_time: str

class TimetableSlotResponse(BaseModel):
    id: int
    class_id: int
    subject_id: int
    teacher_id: int
    session_id: Optional[int] = None
    day_of_week: str
    start_time: str
    end_time: str
    subject: SubjectResponse
    teacher: UserResponse

    class Config:
        from_attributes = True

class ExamCreate(BaseModel):
    name: str
    session_id: int

class ExamResponse(BaseModel):
    id: int
    name: str
    session_id: int

    class Config:
        from_attributes = True

class MarkCreate(BaseModel):
    student_profile_id: int
    exam_id: int
    subject_id: int
    marks_obtained: int
    max_marks: int

class MarkResponse(BaseModel):
    id: int
    student_profile_id: int
    exam_id: int
    subject_id: int
    marks_obtained: int
    max_marks: int

    class Config:
        from_attributes = True

class TeacherClassSubjectCreate(BaseModel):
    teacher_id: int
    class_id: int
    subject_id: int

class TeacherClassSubjectResponse(BaseModel):
    id: int
    teacher_id: int
    class_id: int
    subject_id: int
    session_id: Optional[int] = None

    class Config:
        from_attributes = True

class AdmissionCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    password: str
    grade: str
    parent_email: Optional[EmailStr] = None

class StudentProfileDetailResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    registration_number: Optional[str] = None
    roll_number: Optional[str] = None
    class_name: Optional[str] = None
    grade: Optional[str] = None
    session_id: Optional[int] = None
    session_name: Optional[str] = None

    class Config:
        from_attributes = True

class SectionAssignRequest(BaseModel):
    student_profile_ids: List[int]
    class_id: int

class AttendanceWithStudentResponse(BaseModel):
    id: int
    student_profile_id: int
    student_name: str
    session_id: Optional[int] = None
    date: str
    status: str
    remarks: Optional[str] = None

    class Config:
        from_attributes = True

class StudentSearchResponse(BaseModel):
    student_profile_id: int
    first_name: str
    last_name: str
    registration_number: str
    grade: str
    class_name: Optional[str] = None
    fees: List[FeeRecordResponse]

    class Config:
        from_attributes = True

class NoticeBase(BaseModel):
    title: str
    content: str
    target_audience: str = "all"

class NoticeCreate(NoticeBase):
    pass

class NoticeUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    target_audience: Optional[str] = None

class NoticeResponse(NoticeBase):
    id: int
    created_at: Optional[str] = None
    created_by: int
    session_id: Optional[int] = None
    author_name: Optional[str] = None

    class Config:
        from_attributes = True

class ExamTimetableBase(BaseModel):
    title: str
    class_id: int
    subject_id: int
    exam_date: str
    start_time: str
    end_time: str

class ExamTimetableCreate(ExamTimetableBase):
    pass

class ExamTimetableResponse(ExamTimetableBase):
    id: int
    created_by: int
    session_id: Optional[int] = None
    subject_name: Optional[str] = None
    class_name: Optional[str] = None
    author_name: Optional[str] = None

    class Config:
        from_attributes = True

class SessionContextResponse(BaseModel):
    current_active_session_id: Optional[int] = None
    current_active_session_name: Optional[str] = None
    target_session_id: int
    target_session_name: str
    is_active_session: bool

class AdmissionInquiryCreate(BaseModel):
    student_name: str
    parent_name: str
    phone: str
    email: Optional[str] = None
    grade: str
    previous_school: Optional[str] = None
    address: Optional[str] = None
    message: Optional[str] = None

class AdmissionInquiryResponse(BaseModel):
    id: int
    student_name: str
    parent_name: str
    phone: str
    email: Optional[str] = None
    grade: str
    previous_school: Optional[str] = None
    address: Optional[str] = None
    message: Optional[str] = None
    status: str
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Website CMS Schemas ───────────────────────────────────────────────
class WebsitePostBase(BaseModel):
    title: Optional[str] = None
    subtitle: Optional[str] = None
    description: Optional[str] = None
    badge: Optional[str] = None
    event_date: Optional[str] = None
    media_url: str
    media_type: str = "image"
    section: str = "gallery"
    position: str = "grid"
    card_size: str = "standard"
    focal_point: str = "center"
    display_order: int = 0
    show_in_gallery: bool = True
    is_published: bool = True


class WebsitePostCreate(WebsitePostBase):
    pass


class WebsitePostUpdate(BaseModel):
    title: Optional[str] = None
    subtitle: Optional[str] = None
    description: Optional[str] = None
    badge: Optional[str] = None
    event_date: Optional[str] = None
    media_url: Optional[str] = None
    media_type: Optional[str] = None
    section: Optional[str] = None
    position: Optional[str] = None
    card_size: Optional[str] = None
    focal_point: Optional[str] = None
    display_order: Optional[int] = None
    show_in_gallery: Optional[bool] = None
    is_published: Optional[bool] = None


class WebsitePostResponse(WebsitePostBase):
    id: int
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

    class Config:
        from_attributes = True


class WebsitePostReorderItem(BaseModel):
    id: int
    display_order: int
    section: Optional[str] = None
    position: Optional[str] = None


class WebsitePostReorderRequest(BaseModel):
    items: List[WebsitePostReorderItem]


class WebsiteRotateRequest(BaseModel):
    direction: str = "cw"  # cw | ccw | 180


class WebsiteCardBase(BaseModel):
    group: str
    title: str
    subtitle: Optional[str] = None
    description: Optional[str] = None
    badge: Optional[str] = None
    meta: Optional[str] = None
    icon_name: Optional[str] = None
    image_url: Optional[str] = None
    focal_point: str = "center"
    display_order: int = 0
    is_published: bool = True


class WebsiteCardCreate(WebsiteCardBase):
    pass


class WebsiteCardUpdate(BaseModel):
    group: Optional[str] = None
    title: Optional[str] = None
    subtitle: Optional[str] = None
    description: Optional[str] = None
    badge: Optional[str] = None
    meta: Optional[str] = None
    icon_name: Optional[str] = None
    image_url: Optional[str] = None
    focal_point: Optional[str] = None
    display_order: Optional[int] = None
    is_published: Optional[bool] = None


class WebsiteCardResponse(WebsiteCardBase):
    id: int
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


class WebsiteCardReorderItem(BaseModel):
    id: int
    display_order: int


class WebsiteCardReorderRequest(BaseModel):
    items: List[WebsiteCardReorderItem]


class MediaUploadResponse(BaseModel):
    media_url: str
    media_type: str
    filename: str
    size_bytes: int


class MediaLibraryFile(BaseModel):
    filename: str
    relative_path: str
    media_url: str
    media_type: str
    size_bytes: int
    source: str


class WebsitePayloadResponse(BaseModel):
    settings: dict
    posts: List[WebsitePostResponse]
    cards: List[WebsiteCardResponse]


class WebsiteAdminOverviewResponse(BaseModel):
    settings: dict
    posts: List[WebsitePostResponse]
    cards: List[WebsiteCardResponse]
    media_library: List[MediaLibraryFile]
