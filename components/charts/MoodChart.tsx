
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const data = [
  { name: 'Senin', '😀': 4, '🙂': 10, '😐': 5, '😔': 1, '😡': 0 },
  { name: 'Selasa', '😀': 6, '🙂': 8, '😐': 6, '😔': 0, '😡': 0 },
  { name: 'Rabu', '😀': 5, '🙂': 9, '😐': 4, '😔': 2, '😡': 0 },
  { name: 'Kamis', '😀': 8, '🙂': 10, '😐': 2, '😔': 0, '😡': 0 },
  { name: 'Jumat', '😀': 12, '🙂': 7, '😐': 1, '😔': 0, '😡': 0 },
];

const MoodChart: React.FC<{isStudent?: boolean}> = ({ isStudent }) => {
  if (isStudent) {
      const studentData = [
        { name: 'Senin', mood: '🙂' },
        { name: 'Selasa', mood: '😀' },
        { name: 'Rabu', mood: '🙂' },
        { name: 'Kamis', mood: '😀' },
        { name: 'Jumat', mood: '😀' },
      ]
      return (
        <div className="w-full h-64 flex justify-around items-center bg-gray-50 rounded-lg">
          {studentData.map(d => (
            <div key={d.name} className="text-center">
                <p className="text-4xl">{d.mood.split(' ')[0]}</p>
                <p className="font-semibold text-gray-600 mt-2">{d.name}</p>
            </div>
          ))}
        </div>
      )
  }
  return (
    <div className="w-full h-64">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="😀" stroke="#22c55e" activeDot={{ r: 8 }} />
          <Line type="monotone" dataKey="🙂" stroke="#3b82f6" />
          <Line type="monotone" dataKey="😐" stroke="#6b7280" />
          <Line type="monotone" dataKey="😔" stroke="#f97316" />
          <Line type="monotone" dataKey="😡" stroke="#ef4444" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MoodChart;
