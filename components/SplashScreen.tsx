
import React, { useState, useEffect } from 'react';

interface SplashScreenProps {
  onFinished: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinished }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Fade in
    setVisible(true);

    const timer = setTimeout(() => {
      // Fade out
      setVisible(false);
      // Allow fade out animation to complete before calling onFinished
      setTimeout(onFinished, 1000);
    }, 3000); // Splash screen duration

    return () => clearTimeout(timer);
  }, [onFinished]);

  return (
    <div
      className={`fixed inset-0 flex flex-col justify-center items-center bg-blue-100 transition-opacity duration-1000 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{backgroundImage: "url('https://picsum.photos/seed/classroom/1200/800')"}}></div>
        <div className="relative text-center p-8 bg-white/80 backdrop-blur-sm rounded-xl shadow-2xl">
            <h1 className="text-5xl font-bold text-blue-600">🏫 Jurnal Siswa</h1>
            <p className="mt-4 text-lg text-gray-700">
            Mencatat, Merefleksi, dan Menjadi Lebih Baik Setiap Hari.
            </p>
        </div>
    </div>
  );
};

export default SplashScreen;
