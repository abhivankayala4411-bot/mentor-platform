import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/layout/Navbar';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import Landing from '@/pages/Landing';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import StudentDashboard from '@/pages/StudentDashboard';
import MentorDashboard from '@/pages/MentorDashboard';
import MentorDiscovery from '@/pages/MentorDiscovery';
import MentorProfile from '@/pages/MentorProfile';
import SessionBooking from '@/pages/SessionBooking';
import SessionManagement from '@/pages/SessionManagement';
import SessionRoom from '@/pages/SessionRoom';
import Profile from '@/pages/Profile';
import AdminDashboard from '@/pages/AdminDashboard';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {!user && (
        <>
          <Navbar />
          <main>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </>
      )}
      {user && (
        <>
          <Navbar user={user} />
          <main className="pt-20">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={
                <ProtectedRoute allowedRoles={["student", "mentor"]}>
                  {user.role === "mentor" ? <MentorDashboard /> : <StudentDashboard />}
                </ProtectedRoute>
              } />
              <Route path="/mentors" element={<ProtectedRoute allowedRoles={["student"]}><MentorDiscovery /></ProtectedRoute>} />
              <Route path="/mentors/:id" element={<ProtectedRoute allowedRoles={["student"]}><MentorProfile /></ProtectedRoute>} />
              <Route path="/book" element={<ProtectedRoute allowedRoles={["student"]}><SessionBooking /></ProtectedRoute>} />
              <Route path="/sessions" element={<ProtectedRoute allowedRoles={["mentor"]}><SessionManagement /></ProtectedRoute>} />
              <Route path="/session/:roomId" element={<ProtectedRoute allowedRoles={["student", "mentor"]}><SessionRoom /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute allowedRoles={["student", "mentor"]}><Profile /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
        </>
      )}
    </div>
  );
}
