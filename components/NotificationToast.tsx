import React, { useEffect } from 'react';
import type { AppNotification } from '../types';

interface NotificationToastProps {
  notification: AppNotification;
  onClose: (id: number) => void;
}

const NotificationToast: React.FC<NotificationToastProps> = ({ notification, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(notification.id);
    }, 4000); // Auto-dismiss after 4 seconds

    return () => clearTimeout(timer);
  }, [notification.id, onClose]);

  const baseClasses = "relative w-full max-w-sm p-4 rounded-lg shadow-xl text-white transform transition-all duration-500 animate-slide-in";
  
  const typeClasses = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500',
  };

  const icons = {
    success: '✓',
    error: '!',
    info: 'ℹ',
  };

  return (
    <div className={`${baseClasses} ${typeClasses[notification.type]}`}>
      <div className="flex items-center">
        <div className="flex-shrink-0 text-2xl font-bold mr-3">{icons[notification.type]}</div>
        <div className="flex-1">
            <p className="font-semibold">{notification.message}</p>
        </div>
        <button onClick={() => onClose(notification.id)} className="ml-4 p-1 rounded-full hover:bg-black/20">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <style>{`
        @keyframes slide-in {
          from {
            opacity: 0;
            transform: translateX(100%);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        .animate-slide-in {
          animation: slide-in 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) both;
        }
      `}</style>
    </div>
  );
};

export default NotificationToast;
