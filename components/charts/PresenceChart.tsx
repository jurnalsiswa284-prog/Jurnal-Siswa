
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const data = [
  { name: 'Minggu 1', Hadir: 4, Terlambat: 1, Absen: 0 },
  { name: 'Minggu 2', Hadir: 5, Terlambat: 0, Absen: 0 },
  { name: 'Minggu 3', Hadir: 3, Terlambat: 1, Absen: 1 },
  { name: 'Minggu 4', Hadir: 5, Terlambat: 0, Absen: 0 },
];

const PresenceChart: React.FC = () => {
  return (
    <div className="w-full h-64">
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="Hadir" fill="#4ade80" />
          <Bar dataKey="Terlambat" fill="#facc15" />
          <Bar dataKey="Absen" fill="#f87171" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PresenceChart;
