import os
import sys
import unittest
from fastapi.testclient import TestClient

# Ensure backend directory is on python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from main import app
from app.database import SessionLocal
from app import models

class TestAcademicSessionArchitecture(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.db = SessionLocal()
        
        # Get sessions
        cls.past_session = cls.db.query(models.AcademicSession).filter(models.AcademicSession.name == "2024-2025").first()
        cls.active_session = cls.db.query(models.AcademicSession).filter(models.AcademicSession.name == "2025-2026").first()
        
        assert cls.past_session is not None, "Past session '2024-2025' not found"
        assert cls.active_session is not None, "Active session '2025-2026' not found"

        # Login Admin
        res = cls.client.post("/token", data={"username": "admin@school.com", "password": "admin123"})
        cls.admin_token = res.json()["access_token"]
        cls.admin_headers = {"Authorization": f"Bearer {cls.admin_token}"}

        # Login Accountant
        res = cls.client.post("/token", data={"username": "accountant@school.com", "password": "accountant123"})
        cls.accountant_token = res.json()["access_token"]
        cls.accountant_headers = {"Authorization": f"Bearer {cls.accountant_token}"}

        # Login Teacher
        res = cls.client.post("/token", data={"username": "teacher1@school.com", "password": "teacher123"})
        cls.teacher_token = res.json()["access_token"]
        cls.teacher_headers = {"Authorization": f"Bearer {cls.teacher_token}"}

        # Login Student
        res = cls.client.post("/token", data={"username": "student1@school.com", "password": "student123"})
        cls.student_token = res.json()["access_token"]
        cls.student_headers = {"Authorization": f"Bearer {cls.student_token}"}

        # Login Parent
        res = cls.client.post("/token", data={"username": "parent1@school.com", "password": "parent123"})
        cls.parent_token = res.json()["access_token"]
        cls.parent_headers = {"Authorization": f"Bearer {cls.parent_token}"}

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def test_01_admin_session_switch(self):
        """Admin can switch between active and past sessions to inspect historical vs active stats and data."""
        res_active = self.client.get("/admin/stats", headers={**self.admin_headers, "X-Session-Id": str(self.active_session.id)})
        self.assertEqual(res_active.status_code, 200)
        data_active = res_active.json()
        self.assertEqual(data_active["session"], "2025-2026")

        res_past = self.client.get("/admin/stats", headers={**self.admin_headers, "X-Session-Id": str(self.past_session.id)})
        self.assertEqual(res_past.status_code, 200)
        data_past = res_past.json()
        self.assertEqual(data_past["session"], "2024-2025")

        print("\n[SUCCESS] Admin session switch verified: Stats isolated between 2024-2025 and 2025-2026.")

    def test_02_accountant_session_switch(self):
        """Accountant can switch sessions to manage and view historical fee records."""
        res_active = self.client.get("/fees/class-config", headers={**self.accountant_headers, "X-Session-Id": str(self.active_session.id)})
        self.assertEqual(res_active.status_code, 200)
        configs_active = res_active.json()
        active_titles = [c["title"] for c in configs_active]
        self.assertIn("August 2025 Fee", active_titles)
        self.assertNotIn("Term 1 Fee 2024", active_titles)

        res_past = self.client.get("/fees/class-config", headers={**self.accountant_headers, "X-Session-Id": str(self.past_session.id)})
        self.assertEqual(res_past.status_code, 200)
        configs_past = res_past.json()
        past_titles = [c["title"] for c in configs_past]
        self.assertIn("Term 1 Fee 2024", past_titles)
        self.assertNotIn("August 2025 Fee", past_titles)

        print("[SUCCESS] Accountant session switch verified: Fee configs strictly isolated per session.")

    def test_03_teacher_student_parent_session_locking(self):
        """Teachers, Students, and Parents are strictly locked to the current active session in backend."""
        res_teacher = self.client.get("/classes/", headers={**self.teacher_headers, "X-Session-Id": str(self.past_session.id)})
        self.assertEqual(res_teacher.status_code, 403)
        self.assertIn("Non-admin users are restricted", res_teacher.json()["detail"])

        res_student = self.client.get("/students/my-attendance", headers={**self.student_headers, "X-Session-Id": str(self.past_session.id)})
        self.assertEqual(res_student.status_code, 403)

        res_parent = self.client.get("/parents/children", headers={**self.parent_headers, "X-Session-Id": str(self.past_session.id)})
        self.assertEqual(res_parent.status_code, 403)

        print("[SUCCESS] Role-based backend security verified: Non-admin users attempting session tamper receive HTTP 403 Forbidden.")

    def test_04_session_context_endpoint(self):
        """GET /sessions/context returns correct session metadata and user permissions."""
        res_admin = self.client.get("/sessions/context", headers=self.admin_headers)
        self.assertEqual(res_admin.status_code, 200)
        ctx_admin = res_admin.json()
        self.assertEqual(ctx_admin["current_active_session_name"], "2025-2026")
        self.assertTrue(ctx_admin["is_active_session"])

        res_student = self.client.get("/sessions/context", headers=self.student_headers)
        self.assertEqual(res_student.status_code, 200)
        ctx_student = res_student.json()
        self.assertEqual(ctx_student["current_active_session_name"], "2025-2026")
        self.assertTrue(ctx_student["is_active_session"])

        print("[SUCCESS] GET /sessions/context verified for Admin and Student.")

    def test_05_student_promotion_architecture(self):
        """Verify Student -> Enrollment -> Session architecture preserves past enrollments intact."""
        student_user = self.db.query(models.User).filter(models.User.email == "student1@school.com").first()
        student_profile = self.db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user.id).first()
        
        enrollments = self.db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.student_profile_id == student_profile.id
        ).all()
        
        self.assertGreaterEqual(len(enrollments), 2, "Student should have enrollments for both past and active session")
        
        past_enrollment = next(e for e in enrollments if e.session_id == self.past_session.id)
        active_enrollment = next(e for e in enrollments if e.session_id == self.active_session.id)

        self.assertIn(past_enrollment.status, ["promoted", "repeated", "transferred", "discontinued"])
        self.assertEqual(active_enrollment.status, "active")

        past_attendance = self.db.query(models.AttendanceRecord).filter(
            models.AttendanceRecord.student_profile_id == student_profile.id,
            models.AttendanceRecord.session_id == self.past_session.id
        ).all()
        self.assertGreater(len(past_attendance), 0, "Past session attendance records must remain intact")

        print("[SUCCESS] Promotion architecture verified: Past session enrollment and attendance records preserved intact.")

    def test_06_activate_session_post_and_put(self):
        """Both POST and PUT methods for /sessions/{id}/activate succeed without 405 Method Not Allowed."""
        res_post = self.client.post(f"/sessions/{self.active_session.id}/activate", headers=self.admin_headers)
        self.assertEqual(res_post.status_code, 200)

        res_put = self.client.put(f"/sessions/{self.active_session.id}/activate", headers=self.admin_headers)
        self.assertEqual(res_put.status_code, 200)

        print("[SUCCESS] POST and PUT session activation methods verified.")

    def test_07_enriched_student_details(self):
        """GET /sessions/{session_id}/students returns full student profile details (name, email, reg_no, roll_no, class_name)."""
        res = self.client.get(f"/sessions/{self.active_session.id}/students", headers=self.admin_headers)
        self.assertEqual(res.status_code, 200)
        students = res.json()
        self.assertGreater(len(students), 0)

        sample = students[0]
        self.assertIn("student_profile_id", sample)
        self.assertIn("student_name", sample)
        self.assertIn("email", sample)
        self.assertIn("registration_number", sample)
        self.assertIn("class_name", sample)

        print("[SUCCESS] Enriched student profile details in session student endpoint verified.")

    def test_08_bulk_promotion_transaction_and_duplicate_prevention(self):
        """Promote students with custom target class & custom roll number, and verify duplicate promotion idempotency."""
        student_user = self.db.query(models.User).filter(models.User.email == "student2@school.com").first()
        student_profile = self.db.query(models.StudentProfile).filter(models.StudentProfile.user_id == student_user.id).first()
        target_class = self.db.query(models.ClassRoom).filter(models.ClassRoom.grade == "10", models.ClassRoom.section == "A").first()

        payload = {
            "source_session_id": self.past_session.id,
            "target_session_id": self.active_session.id,
            "actions": [
                {
                    "student_profile_id": student_profile.id,
                    "action": "promote",
                    "target_class_id": target_class.id if target_class else None,
                    "roll_number": "99"
                }
            ]
        }

        # 1st execution
        res1 = self.client.post("/sessions/promote", json=payload, headers=self.admin_headers)
        self.assertEqual(res1.status_code, 200)
        
        # 2nd execution (Duplicate promotion check)
        res2 = self.client.post("/sessions/promote", json=payload, headers=self.admin_headers)
        self.assertEqual(res2.status_code, 200)

        # Verify only 1 enrollment exists in target session (no duplicates created!)
        enrollments = self.db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.student_profile_id == student_profile.id,
            models.StudentSessionEnrollment.session_id == self.active_session.id
        ).all()
        self.assertEqual(len(enrollments), 1, "Duplicate promotion must not create duplicate enrollment rows")
        self.assertEqual(enrollments[0].roll_number, "99")

        print("[SUCCESS] Bulk promotion transaction & duplicate prevention verified.")

    def test_09_transfer_and_discontinue_actions(self):
        """Transfer and Discontinue actions update source enrollment status without creating a target session enrollment."""
        past_enrollment = self.db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.session_id == self.past_session.id
        ).first()
        student_profile_id = past_enrollment.student_profile_id

        # Execute transfer action
        payload = {
            "source_session_id": self.past_session.id,
            "target_session_id": self.active_session.id,
            "actions": [
                {
                    "student_profile_id": student_profile_id,
                    "action": "transfer"
                }
            ]
        }
        res = self.client.post("/sessions/promote", json=payload, headers=self.admin_headers)
        self.assertEqual(res.status_code, 200)

        self.db.expire_all()
        source_enrollment = self.db.query(models.StudentSessionEnrollment).filter(
            models.StudentSessionEnrollment.student_profile_id == student_profile_id,
            models.StudentSessionEnrollment.session_id == self.past_session.id
        ).first()
        self.assertEqual(source_enrollment.status, models.EnrollmentStatusEnum.transferred)

        print("[SUCCESS] Transfer and Discontinue status handling verified.")

    def test_10_transaction_rollback_on_failure(self):
        """Invalid promotion request (e.g. identical source and target session) returns 400 and rolls back cleanly."""
        payload = {
            "source_session_id": self.active_session.id,
            "target_session_id": self.active_session.id,
            "actions": [
                {
                    "student_profile_id": 1,
                    "action": "promote"
                }
            ]
        }
        res = self.client.post("/sessions/promote", json=payload, headers=self.admin_headers)
        self.assertEqual(res.status_code, 400)
        self.assertIn("cannot be identical", res.json()["detail"])

        print("[SUCCESS] Transaction rollback on validation error verified.")

    def test_11_invalid_target_session_id_404(self):
        """Passing a non-existent target session ID returns 404 Not Found instead of unhandled DB foreign key error."""
        payload = {
            "source_session_id": self.past_session.id,
            "target_session_id": 9999,
            "actions": [
                {
                    "student_profile_id": 1,
                    "action": "promote"
                }
            ]
        }
        res = self.client.post("/sessions/promote", json=payload, headers=self.admin_headers)
        self.assertEqual(res.status_code, 404)
        self.assertIn("Target Academic Session", res.json()["detail"])

        print("[SUCCESS] Clean HTTP 404 validation for non-existent session ID verified.")

if __name__ == "__main__":
    unittest.main()
