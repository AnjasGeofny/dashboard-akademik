import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FilterProvider } from './context/FilterContext';
import MainLayout from './components/layout/MainLayout';
import Login from './pages/Login';
import Overview from './pages/Overview';
import AcademicPerformance from './pages/AcademicPerformance';
import Attendance from './pages/Attendance';
import ClassPerformance from './pages/ClassPerformance';
import ClassDetail from './pages/ClassDetail';
import StudentMonitoring from './pages/StudentMonitoring';
import StudentDetail from './pages/StudentDetail';
import ParentDashboard from './pages/ParentDashboard';
import Documents from './pages/Documents';
import Achievements from './pages/Achievements';
import DataManagement from './pages/DataManagement';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'student' ? '/my-dashboard' : '/'} replace />;
  }

  return children;
}

function AppRoutes() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to={user.role === 'student' ? '/my-dashboard' : '/'} replace /> : <Login />}
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <FilterProvider>
              <MainLayout />
            </FilterProvider>
          </ProtectedRoute>
        }
      >
        <Route path="documents" element={<ProtectedRoute allowedRoles={['management', 'teacher', 'student']}><Documents /></ProtectedRoute>} />
        <Route path="achievements" element={<ProtectedRoute allowedRoles={['management', 'teacher', 'student']}><Achievements /></ProtectedRoute>} />
        {/* Route view: pengelola & guru; guru hanya lihat (gating kelola di tiap halaman) */}
        <Route index element={<ProtectedRoute allowedRoles={['management', 'teacher']}><Overview /></ProtectedRoute>} />
        <Route path="academic" element={<ProtectedRoute allowedRoles={['management', 'teacher']}><AcademicPerformance /></ProtectedRoute>} />
        <Route path="attendance" element={<ProtectedRoute allowedRoles={['management', 'teacher']}><Attendance /></ProtectedRoute>} />
        <Route path="class" element={<ProtectedRoute allowedRoles={['management', 'teacher']}><ClassPerformance /></ProtectedRoute>} />
        <Route path="class/:classId" element={<ProtectedRoute allowedRoles={['management', 'teacher']}><ClassDetail /></ProtectedRoute>} />
        <Route path="students" element={<ProtectedRoute allowedRoles={['management', 'teacher']}><StudentMonitoring /></ProtectedRoute>} />
        <Route path="students/:studentId" element={<ProtectedRoute allowedRoles={['management', 'teacher']}><StudentDetail /></ProtectedRoute>} />
        {/* Impor data hanya pengelola */}
        <Route path="data-management" element={<ProtectedRoute allowedRoles={['management']}><DataManagement /></ProtectedRoute>} />

        {/* Route siswa (akun siswa: diakses oleh siswa & orang tua) */}
        <Route path="my-dashboard" element={<ProtectedRoute allowedRoles={['student']}><ParentDashboard /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
