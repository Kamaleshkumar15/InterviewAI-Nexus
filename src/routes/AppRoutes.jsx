import { Route, Routes } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';
import LandingPage from '../pages/Landing/LandingPage';
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import ForgotPassword from '../pages/Auth/ForgotPassword';
import Dashboard from '../pages/Dashboard/Dashboard';
import InterviewSetup from '../pages/InterviewSetup/InterviewSetup';
import LiveInterview from '../pages/LiveInterview/LiveInterview';
import VoiceInterview from '../pages/VoiceInterview/VoiceInterview';
import InterviewResults from '../pages/InterviewResults/InterviewResults';
import InterviewHistory from '../pages/InterviewHistory/InterviewHistory';
import Analytics from '../pages/Analytics/Analytics';
import Profile from '../pages/Profile/Profile';
import Settings from '../pages/Settings/Settings';
import NotFound from '../pages/NotFound';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/interview/setup" element={<InterviewSetup />} />
          <Route path="/interview/results/:id" element={<InterviewResults />} />
          <Route path="/interviews" element={<InterviewHistory />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="/interview/live" element={<LiveInterview />} />
        <Route path="/interview/live/:id" element={<LiveInterview />} />
        <Route path="/interview/voice" element={<VoiceInterview />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
