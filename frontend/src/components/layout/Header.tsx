import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Bell, Check, Trash2, ShieldAlert } from 'lucide-react';
import { notificationService } from '../../services/savingsService';
import type { Notification } from '../../types';
import toast from 'react-hot-toast';

interface HeaderProps {
  onMenuClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const location = useLocation();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Derive page title
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'Dashboard';
      case '/transactions':
        return 'Transactions';
      case '/budgets':
        return 'Monthly Budgets';
      case '/savings':
        return 'Savings Goals';
      case '/analytics':
        return 'Analytics Reports';
      case '/ai':
        return 'AI Advisor';
      case '/achievements':
        return 'Achievements';
      default:
        return 'FinPilot';
    }
  };

  const fetchNotifications = async () => {
    try {
      const data = await notificationService.getAll();
      setNotifications(data);
      const count = await notificationService.getUnreadCount();
      setUnreadCount(count);
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark read', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      toast.success('All notifications marked as read');
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark all read', error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationService.delete(id);
      fetchNotifications();
    } catch (error) {
      console.error('Failed to delete notification', error);
    }
  };

  const getNotifIconColor = (type: string) => {
    switch (type) {
      case 'warning':
        return 'text-accent-amber bg-accent-amber/15';
      case 'success':
        return 'text-accent-cyan bg-accent-cyan/15';
      case 'error':
        return 'text-accent-rose bg-accent-rose/15';
      default:
        return 'text-accent-blue bg-accent-blue/15';
    }
  };

  return (
    <header
      className="h-[70px] sticky top-0 z-30 flex items-center justify-between px-6"
      style={{
        background: '#ffffff',
        borderBottom: '1px solid rgba(0,0,0,0.07)',
        boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
      }}
    >      {/* Title & mobile menu toggler */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors md:hidden"
        >
          <Menu className="w-6 h-6" />
        </button>
        <h1 className="text-xl font-bold tracking-wide" style={{ color: 'var(--text-primary)' }}>{getPageTitle()}</h1>
      </div>

      {/* Action / Notification Bell */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className={`p-2.5 rounded-xl border transition-all relative ${
            showDropdown
              ? 'bg-pink-50 border-pink-200 text-pink-500'
              : 'border-gray-200 text-gray-500 hover:text-pink-500 hover:bg-pink-50'
          }`}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 text-white text-[9px] font-bold rounded-full flex items-center justify-center" style={{ background: 'var(--gradient-pink)' }}>
              {unreadCount}
            </span>
          )}
        </button>

        {/* Notifications Dropdown */}
        {showDropdown && (
          <div className="absolute right-0 mt-3 w-80 max-h-[480px] overflow-hidden flex flex-col z-50 animate-fade-in-up" style={{ background: '#fff', borderRadius: '16px', border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 16px 48px rgba(0,0,0,0.12)' }}>
            {/* Header */}
            <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(0,0,0,0.07)' }}>
              <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Notifications</span>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs font-semibold text-accent-cyan hover:underline flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Mark all read
                </button>
              )}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto" style={{ borderTop: 'none' }}>
              {notifications.length === 0 ? (
                <div className="py-10 px-4 text-center">
                  <ShieldAlert className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--text-muted)' }} />
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No notifications yet</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-4 flex gap-3 transition-colors ${notif.read ? 'opacity-70' : 'bg-pink-50/40'}`}
                    style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}
                  >
                    {/* Icon indicator */}
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${getNotifIconColor(notif.type)}`}>
                      <Bell className="w-4 h-4" />
                    </div>

                    {/* Content */}
                    <div className="flex-grow min-w-0">
                      <div className="flex justify-between items-start gap-1">
                        <span className="text-xs font-bold block leading-tight" style={{ color: 'var(--text-primary)' }}>
                          {notif.title}
                        </span>
                        <div className="flex gap-1">
                          {!notif.read && (
                            <button
                              onClick={() => handleMarkAsRead(notif.id)}
                              className="p-1 rounded-md hover:bg-green-50 transition-colors"
                              style={{ color: 'var(--text-muted)' }}
                              title="Mark read"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(notif.id)}
                            className="p-1 rounded-md hover:bg-red-50 transition-colors"
                            style={{ color: 'var(--text-muted)' }}
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{notif.message}</p>
                      <span className="text-[10px] mt-2 block" style={{ color: 'var(--text-muted)' }}>
                        {new Date(notif.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
export default Header;
// Added fallback import export
export { Header as LayoutHeader };
export type { Notification as HeaderNotification };
