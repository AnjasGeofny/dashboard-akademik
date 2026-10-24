import { createContext, useContext, useState } from 'react';
import { managementUsers, teacherUsers, studentAccounts } from '../data/students';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const login = (username, password) => {
    // Check management users
    const mgmt = managementUsers.find(
      (u) => u.username === username && u.password === password
    );
    if (mgmt) {
      setUser({ ...mgmt, role: 'management' });
      return { success: true };
    }

    // Check teacher accounts (tenaga kependidikan: lihat dashboard saja)
    const teacher = teacherUsers.find(
      (u) => u.username === username && u.password === password
    );
    if (teacher) {
      setUser({ ...teacher, role: 'teacher' });
      return { success: true };
    }

    // Check student accounts (siswa & orang tua menggunakan akun yang sama)
    const student = studentAccounts.find(
      (s) => s.username === username && s.password === password
    );
    if (student) {
      setUser({ ...student, role: 'student' });
      return { success: true };
    }

    return { success: false, message: 'Username atau password salah' };
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
