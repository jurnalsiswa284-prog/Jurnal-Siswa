
import { useState, useEffect } from 'react';

interface TimeData {
  time: string;
  date: string;
  icon: string;
}

export const useCurrentTime = (): TimeData => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timerId = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => {
      clearInterval(timerId);
    };
  }, []);

  const getIconForTime = (date: Date): string => {
    const hours = date.getHours();
    if (hours >= 5 && hours < 11) {
      return '🌅'; // Pagi
    }
    if (hours >= 11 && hours < 15) {
      return '🌞'; // Siang
    }
    if (hours >= 15 && hours < 19) {
      return '🌇'; // Sore
    }
    return '🌙'; // Malam
  };
  
  const formatTime = (date: Date): string => {
    return date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return {
    time: formatTime(currentTime),
    date: formatDate(currentTime),
    icon: getIconForTime(currentTime),
  };
};
