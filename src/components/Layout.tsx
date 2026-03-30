import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, BarChart3, Settings, Bell, Search,
  Briefcase, CreditCard, FileText, FileSignature, CheckCircle,
  FileCheck, Calendar, Menu, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Sidebar = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Clients', path: '/clients', icon: Users },
    { name: 'Services / Projects', path: '/services', icon: Briefcase },
    { name: 'Invoices', path: '/invoices', icon: FileCheck },
    { name: 'Payments', path: '/payments', icon: CreditCard },
    { name: 'Quotations', path: '/quotations', icon: FileText },
    { name: 'Contracts', path: '/contracts', icon: FileSignature },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-[60] lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside className={`fixed left-0 top-0 h-screen w-72 bg-white/80 backdrop-blur-2xl border-r border-white/20 z-[70] transition-transform duration-500 ease-in-out lg:translate-x-0 ${isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'} flex flex-col print:hidden`}>
        <div className="p-8 flex items-center justify-between">
          <div className="flex flex-col">
            <div className="flex items-center space-x-3 mb-1">
              <img src="/kpmlogoo.png" alt="KPM Logo" className="h-10 w-auto" />
            </div>
            <p className="text-[10px] text-gray-500 font-black tracking-[0.1em] uppercase ml-1">Management Hub</p>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        <nav className="flex-1 px-5 space-y-1.5 mt-4 overflow-y-auto custom-scrollbar pb-10">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => { if (window.innerWidth < 1024) onClose(); }}
                className={`flex items-center px-5 py-3.5 rounded-2xl text-sm font-bold transition-all duration-300 ${isActive
                  ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/20 translate-x-1'
                  : 'text-gray-500 hover:bg-white hover:text-gray-900 hover:shadow-sm'
                  }`}
              >
                <Icon className={`mr-3.5 h-5 w-5 transition-transform duration-500 ${isActive ? 'scale-110 rotate-3' : 'opacity-60 group-hover:opacity-100'}`} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-5 mt-auto">
          <div className="bg-gray-900 rounded-[2rem] p-5 relative overflow-hidden group cursor-pointer shadow-2xl shadow-gray-200/50">
            <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-colors" />
            <div className="flex items-center relative z-10">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-black text-sm shadow-inner overflow-hidden">
                AU
              </div>
              <div className="ml-3">
                <p className="text-sm font-bold text-white">Admin User</p>
                <p className="text-[10px] text-gray-400 font-medium tracking-tight">System Administrator</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

const Navbar = ({ onMenuClick }: { onMenuClick: () => void }) => {
  return (
    <header className="h-20 flex items-center justify-between px-6 lg:px-10 sticky top-0 z-50 bg-white/40 backdrop-blur-md border-b border-white/20 print:hidden overflow-hidden">
      <div className="flex items-center flex-1 space-x-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-3 bg-white/80 backdrop-blur border border-white/50 rounded-2xl text-gray-600 hover:bg-gray-50 transition-all active:scale-90 shadow-sm"
        >
          <Menu size={20} strokeWidth={2.5} />
        </button>

        <div className="relative w-full max-w-sm group hidden sm:block">
          <span className="absolute inset-y-0 left-4 flex items-center">
            <Search className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
          </span>
          <input
            type="text"
            className="block w-full pl-11 pr-4 py-3 border-none rounded-2xl bg-gray-100/50 hover:bg-gray-100 focus:bg-white focus:ring-2 focus:ring-blue-500/10 sm:text-sm transition-all shadow-inner"
            placeholder="Quick search..."
          />
        </div>
      </div>

      <div className="flex items-center space-x-4 lg:space-x-6">
        <button className="relative p-3 text-gray-500 hover:text-blue-600 rounded-2xl hover:bg-white hover:shadow-sm transition-all active:scale-95 group">
          <span className="absolute top-3 right-3 block h-2 w-2 rounded-full bg-blue-600 ring-4 ring-white shadow-sm group-hover:scale-125 transition-transform" />
          <Bell className="h-5 w-5" />
        </button>
        <div className="h-8 w-px bg-gray-200/60 hidden xs:block" />
        <button className="flex items-center space-x-2 p-1 rounded-2xl hover:bg-white transition-all group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-400 to-rose-500 flex items-center justify-center text-white font-black text-xs shadow-lg group-hover:rotate-12 transition-transform">
            AU
          </div>
        </button>
      </div>
    </header>
  );
};

export const Layout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen mesh-gradient font-sans text-gray-900 selection:bg-blue-100 selection:text-blue-900">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <div className={`flex flex-col min-h-screen transition-all duration-500 ${isSidebarOpen ? 'lg:pl-72' : 'lg:pl-72'}`}>
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-10">
          <div className="max-w-7xl mx-auto pb-20 lg:pb-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
