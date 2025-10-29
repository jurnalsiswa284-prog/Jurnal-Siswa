import React from 'react';
import type { User } from '../types';
import { useCurrentTime } from '../hooks/useCurrentTime';

interface IdentityPanelProps {
  user: User;
  onLogout: () => void;
}

const IdentityPanel: React.FC<IdentityPanelProps> = ({ user, onLogout }) => {
  const { time, date, icon } = useCurrentTime();

  return (
    <div className="sticky top-0 z-10 bg-white/70 backdrop-blur-md shadow-sm p-4 w-full">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <div className="flex items-center gap-4">
          <img
            src={user.profilePicture}
            alt={user.name}
            className="w-12 h-12 rounded-full border-2 border-blue-400 object-cover"
          />
          <div>
            <h2 className="text-lg font-bold text-gray-800 font-poppins">{user.name}</h2>
            <p className="text-sm text-gray-600 font-inter">{user.details}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
            <div className="text-right flex items-center gap-3">
                <span className="text-3xl animate-pulse">{icon}</span>
                <div>
                  <p className="font-bold text-xl text-gray-800 font-inter">{time}</p>
                  <p className="text-xs text-gray-500 font-inter">{date}</p>
                </div>
            </div>
            <button 
                onClick={onLogout} 
                title="Logout"
                className="p-2 rounded-full text-gray-500 hover:bg-red-100 hover:text-red-600 transition-colors duration-200"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9" />
                </svg>
            </button>
        </div>
      </div>
    </div>
  );
};

export default IdentityPanel;