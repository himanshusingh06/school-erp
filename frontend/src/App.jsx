import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import LandingPage from './components/LandingPage';
import DashboardLayout from './components/Dashboard';
import DashboardOverview from './components/DashboardOverview';
import UsersManager from './components/UsersManager';
import ClassesManager from './components/ClassesManager';
import SessionsManager from './components/SessionsManager';
import PromotionWizard from './components/PromotionWizard';
import MyChildren from './components/MyChildren';
import ChildDashboard from './components/ChildDashboard';
import MyClassmates from './components/MyClassmates';
import MyAssignments from './components/MyAssignments';
import MyAttendance from './components/MyAttendance';
import MyStudents from './components/MyStudents';
import Profile from './components/Profile';
import Settings from './components/Settings';
import Admissions from './components/Admissions';
import ScheduleManager from './components/ScheduleManager';
import SessionHistory from './components/SessionHistory';
import SubjectsManager from './components/SubjectsManager';
import Timetable from './components/Timetable';
import TakeAttendance from './components/TakeAttendance';
import Fees from './components/Fees';
import CollectFees from './components/CollectFees';
import AssignmentsManager from './components/AssignmentsManager';
import NoticeManager from './components/NoticeManager';
import NoticeBoardPage from './components/NoticeBoardPage';
import ExamTimetableManager from './components/ExamTimetableManager';
import ExamTimetableView from './components/ExamTimetableView';
import WebsiteManager from './components/WebsiteManager';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-blue-100">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="users" element={<UsersManager />} />
            <Route path="classes" element={<ClassesManager />} />
            <Route path="subjects" element={<SubjectsManager />} />
            <Route path="sessions" element={<SessionsManager />} />
            <Route path="promote" element={<PromotionWizard />} />
            <Route path="children" element={<MyChildren />} />
            <Route path="children/:studentId" element={<ChildDashboard />} />
            <Route path="classmates" element={<MyClassmates />} />
            <Route path="assignments" element={<MyAssignments />} />
            <Route path="my-attendance" element={<MyAttendance />} />
            <Route path="students" element={<MyStudents />} />
            <Route path="take-attendance" element={<TakeAttendance />} />
            <Route path="timetable" element={<Timetable />} />
            <Route path="admissions" element={<Admissions />} />
            <Route path="schedule" element={<ScheduleManager />} />
            <Route path="history" element={<SessionHistory />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="fees" element={<Fees />} />
            <Route path="fees/collect" element={<CollectFees />} />
            <Route path="teacher-assignments" element={<AssignmentsManager />} />
            <Route path="notices" element={<NoticeManager />} />
            <Route path="website" element={<WebsiteManager />} />
            <Route path="noticeboard" element={<NoticeBoardPage />} />
            <Route path="exams-manage" element={<ExamTimetableManager />} />
            <Route path="exams-view" element={<ExamTimetableView />} />
          </Route>
        </Routes>
      </div>
    </Router>
  );
}

export default App;
