import React from 'react';

interface AnimatedTextProps {
  text: string;
}

const AnimatedText: React.FC<AnimatedTextProps> = ({ text }) => {
  return (
    <div className="bg-gradient-to-r from-blue-400 to-indigo-500 text-white p-4 rounded-xl shadow-lg flex items-center gap-4">
      <span className="text-2xl">📣</span>
      <p className="font-medium font-inter">
        {text}
      </p>
    </div>
  );
};

export default AnimatedText;
