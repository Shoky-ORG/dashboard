import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import './Toast.css';

export interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'info', onClose }) => {
  // Success/info toasts dismiss themselves; errors stay until dismissed
  // so staff do not miss a failure message.
  React.useEffect(() => {
    if (type === 'error') return;
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [type, onClose]);
  const icons = {
    success: <CheckCircle2 size={18} className="toast-icon success" />,
    error: <AlertCircle size={18} className="toast-icon error" />,
    info: <Info size={18} className="toast-icon info" />,
  };

  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`shoky-toast toast-${type}`}>
      {icons[type]}
      <span className="toast-msg">{message}</span>
      <button aria-label="Dismiss message" className="toast-close" onClick={onClose}>
        <X size={16} />
      </button>
    </div>
  );
};
