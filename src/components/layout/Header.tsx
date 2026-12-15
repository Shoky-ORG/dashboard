import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '@/api/notifications';
import React from 'react';
import { useAuth } from '@/auth/AuthContext';
import { DepartmentBadge } from '@/components/ui/Badge';
import { Menu, ShieldCheck } from 'lucide-react';
import './Header.css';

export interface HeaderProps {
  onToggleSidebar: () => void;
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar, title = 'Academic workspace' }) => {
  const { user } = useAuth();

  const latest = useQuery({queryKey:['notifications','latest'],queryFn:({signal})=>notificationsApi.latest(signal)});
  return (
    <header className="shoky-header">
      <div className="header-left">
        <button className="menu-toggle-btn" onClick={onToggleSidebar} aria-label="Toggle menu">
          <Menu size={22} />
        </button>
        <h1 className="header-title">{title}</h1>
      </div>

      <div className="header-right"><Link to="/notifications" aria-label="Notifications" className="inbox-link"><Bell size={19}/>{latest.data?.is_read === false && <span className="unread-indicator" />}</Link>
        {user?.department && (
          <DepartmentBadge department={user.department} size="md" />
        )}

        <div className="user-quick-profile">
          <ShieldCheck size={18} className="shield-icon" />
          <span className="user-role-label">{user?.role?.name?.replace('_', ' ').toUpperCase()}</span>
        </div>
      </div>
    </header>
  );
};
