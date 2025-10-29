import React, { useState, useEffect } from 'react';
import type { TeacherMessage } from '../types';

interface TeacherResponsePanelProps {
  message: TeacherMessage;
  onDismiss: (id: string) => void;
  onDisplayed: () => void;
}

const TeacherResponsePanel: React.FC<TeacherResponsePanelProps> = ({ message, onDismiss, onDisplayed }) => {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (message.isNew) {
      onDisplayed();
    }
  }, [message.isNew, onDisplayed]);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const sixtyMinutes = 60 * 60 * 1000;
      const expiryTime = message.timestamp + sixtyMinutes;
      const difference = expiryTime - Date.now();

      if (difference > 0) {
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        const seconds = Math.floor((difference / 1000) % 60);
        setTimeLeft(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
      } else {
        setTimeLeft('00:00');
        // The cleanup is handled by the parent component (App.tsx)
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [message.timestamp]);
  
  const panelClasses = `
    bg-fuchsia-100 border-l-4 border-fuchsia-500 text-fuchsia-800 p-4 rounded-xl shadow-md relative animate-fade-in-down
    ${message.isNew ? 'new-message-pulse' : ''}
  `;

  return (
    <div className={panelClasses}>
      <button 
        onClick={() => onDismiss(message.id)} 
        className="absolute top-2 right-2 text-fuchsia-600 hover:text-fuchsia-800"
        title="Tutup pesan"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
      <p className="font-bold mb-1">Pesan dari {message.teacherName}:</p>
      <p className="italic">"{message.text}"</p>
      <p className="text-xs text-fuchsia-600 mt-2 text-right">
        Hilang dalam: {timeLeft}
      </p>
      <style>{`
        @keyframes fade-in-down {
            0% {
                opacity: 0;
                transform: translateY(-10px);
            }
            100% {
                opacity: 1;
                transform: translateY(0);
            }
        }
        .animate-fade-in-down {
            animation: fade-in-down 0.5s ease-out forwards;
        }
        @keyframes pulse-border {
            0%, 100% {
                border-color: #d946ef; /* fuchsia-500 */
                box-shadow: 0 0 0 0 rgba(217, 70, 239, 0.4);
            }
            50% {
                border-color: #a21caf; /* fuchsia-700 */
                box-shadow: 0 0 0 4px rgba(217, 70, 239, 0);
            }
        }
        .new-message-pulse {
            animation: pulse-border 2s ease-out 3;
        }
      `}</style>
    </div>
  );
};

export default TeacherResponsePanel;