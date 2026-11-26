import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FilterProvider } from './context/FilterContext';
import MainLayout from './components/layout/MainLayout';
import Login from './pages/Login';
import Overview from './pages/LiveOverview';
import StudentDetail from './pages/LiveStudent';
import ParentDashboard from './pages/LiveParentDashboard';
import LiveRecords from './pages/LiveRecords';
import LiveDocuments from './pages/LiveDocuments';
import DataManagement from './pages/LiveImports';
import AdministrationHome from './pages/AdministrationHome';
import AccountManagement from './pages/AccountManagement';
import Administration from './pages/Administration';
import Accounts from './pages/Accounts';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <p className="p-6" role="status">Memeriksa sesi…</p>;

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
        <Route path="documents" element={<ProtectedRoute allowedRoles={['management', 'teacher', 'student']}><LiveDocuments /></ProtectedRoute>} />
        <Route path="achievements" element={<ProtectedRoute allowedRoles={['management', 'teacher', 'student']}><LiveRecords /></ProtectedRoute>} />
        <Route path="account" element={<ProtectedRoute allowedRoles={['management', 'teacher', 'student']}><Accounts /></ProtectedRoute>} />
        {/* Route view: pengelola & guru; guru hanya lihat (gating kelola di tiap halaman) */}
        <Route index element={<ProtectedRoute allowedRoles={['management', 'teacher']}><Overview /></ProtectedRoute>} />
        <Route path="students" element={<ProtectedRoute allowedRoles={['management', 'teacher']}><Overview monitoring /></ProtectedRoute>} />
        <Route path="students/:studentId" element={<ProtectedRoute allowedRoles={['management', 'teacher']}><StudentDetail /></ProtectedRoute>} />
        {/* Impor data hanya pengelola */}
        <Route path="administration" element={<ProtectedRoute allowedRoles={['management']}><AdministrationHome /></ProtectedRoute>}>
          <Route index element={<Navigate to="accounts" replace />} />
          <Route path="accounts" element={<AccountManagement />} />
          <Route path="master" element={<Administration />} />
        </Route>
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
