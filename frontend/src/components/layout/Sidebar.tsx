import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  ArrowUpDown,
  PieChart,
  Target,
  BarChart3,
  Bot,
  Trophy,
  LogOut,
  ChevronRight,
  ChevronLeft,
  Activity,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowUpDown },
  { to: '/budgets', label: 'Budgets', icon: PieChart },
  { to: '/savings', label: 'Savings Goals', icon: Target },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/ai', label: 'AI Advisor', icon: Bot },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarWidth = collapsed ? 72 : 240;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{
          width: `${sidebarWidth}px`,
          background: 'linear-gradient(180deg, #ff5f7e 0%, #ff8a65 50%, #ffb347 100%)',
          transition: 'width 350ms cubic-bezier(0.4,0,0.2,1)',
        }}
        className={`fixed inset-y-0 left-0 z-50 flex flex-col overflow-hidden
          shadow-xl shadow-pink-400/20
          md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Brand header */}
        <div
          className="flex items-center h-[70px] px-3 flex-shrink-0"
          style={{ justifyContent: collapsed ? 'center' : 'space-between' }}
        >
          {!collapsed && (
            <div className="flex items-center gap-2 pl-2 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shadow-sm flex-shrink-0">
                <Activity className="w-4 h-4 text-white" />
              </div>
              <span className="text-white font-extrabold text-lg tracking-tight whitespace-nowrap">
                FinPilot
              </span>
            </div>
          )}
          {collapsed && (
            <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
          )}

          {!collapsed && (
            <button
              onClick={onToggleCollapse}
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors flex-shrink-0"
              title="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* User avatar (collapsed = icon only) */}
        <div
          className="flex items-center gap-3 mx-3 mb-4 px-2 py-3 rounded-xl bg-white/10 overflow-hidden flex-shrink-0"
          style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
        >
          <div className="w-9 h-9 rounded-full bg-white/30 flex items-center justify-center text-white font-bold text-sm uppercase border-2 border-white/40 flex-shrink-0">
            {user?.name?.charAt(0) || 'U'}
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-white font-semibold text-sm truncate leading-tight">{user?.name}</p>
              <p className="text-white/60 text-[11px] truncate">{user?.email}</p>
            </div>
          )}
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-2 py-3 rounded-xl transition-all duration-200 group cursor-pointer whitespace-nowrap overflow-hidden
                  ${isActive
                    ? 'bg-white/25 text-white shadow-sm'
                    : 'text-white/70 hover:bg-white/15 hover:text-white'
                  }
                  ${collapsed ? 'justify-center' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-white/75'}`}
                    />
                    {!collapsed && (
                      <span className="text-sm font-medium">{item.label}</span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Expand button when collapsed */}
        {collapsed && (
          <div className="px-3 pb-2">
            <button
              onClick={onToggleCollapse}
              className="w-full h-10 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
              title="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Sign out */}
        <div className="p-3 flex-shrink-0">
          <button
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={`flex items-center gap-3 w-full px-2 py-3 text-sm font-medium text-white/70 hover:text-white hover:bg-white/15 rounded-xl transition-all group
              ${collapsed ? 'justify-center' : ''}`}
          >
            <LogOut className="w-5 h-5 flex-shrink-0 transition-transform group-hover:translate-x-1" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
