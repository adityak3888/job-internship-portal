import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import JobsListingPage from './pages/JobsListingPage';
import JobDetailPage from './pages/JobDetailPage';
import CandidateDashboard from './pages/CandidateDashboard';
import CandidateProfilePage from './pages/CandidateProfilePage';
import EmployerDashboard from './pages/EmployerDashboard';
import CompanyProfilePage from './pages/CompanyProfilePage';
import PostEditJobPage from './pages/PostEditJobPage';
import ApplicantsListPage from './pages/ApplicantsListPage';
import AdminDashboard from './pages/AdminDashboard';
import NotFoundPage from './pages/NotFoundPage';

const guard = (role, element) => <ProtectedRoute roles={[role]}>{element}</ProtectedRoute>;

export default function App() {
  const { pathname } = useLocation();
  // Braces matter: some browsers return a Promise from scrollTo, which React would treat as cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/jobs" element={<JobsListingPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/candidate/dashboard" element={guard('candidate', <CandidateDashboard />)} />
          <Route path="/candidate/profile" element={guard('candidate', <CandidateProfilePage />)} />
          <Route path="/employer/dashboard" element={guard('employer', <EmployerDashboard />)} />
          <Route path="/employer/company" element={guard('employer', <CompanyProfilePage />)} />
          <Route path="/employer/jobs/new" element={guard('employer', <PostEditJobPage key="new" />)} />
          <Route path="/employer/jobs/:id/edit" element={guard('employer', <PostEditJobPage key="edit" />)} />
          <Route path="/employer/jobs/:id/applicants" element={guard('employer', <ApplicantsListPage />)} />
          <Route path="/admin" element={guard('admin', <AdminDashboard />)} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}
