import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';

export default function MainLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  return (
    <div className="min-h-screen bg-bg">
      <a href="#main-content" className="skip-link">Langsung ke isi halaman</a>
      <Sidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />
      <MobileNav />
      <div className={`${sidebarCollapsed ? 'md:ml-[72px]' : 'md:ml-[232px]'} transition-[margin] duration-200 min-h-screen min-w-0 flex flex-col`}>
        <Header />
        <main id="main-content" tabIndex={-1} className="main-content flex-1 min-w-0 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 w-full max-w-[1600px] mx-auto">
          <Outlet />
          <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t border-border pt-4 text-[11px] text-text-muted">
            <span>SMA Patra Dharma Balikpapan</span>
            <span>Data contoh untuk demonstrasi</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
