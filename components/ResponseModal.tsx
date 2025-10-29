import React, { useState } from 'react';
import type { JournalEntry } from '../types';

// Mendefinisikan tipe data siswa yang lebih spesifik untuk modal ini
interface StudentDataForModal {
  id: string;
  name: string;
  journal?: JournalEntry;
}

interface ResponseModalProps {
  student: StudentDataForModal;
  onClose: () => void;
  onSend: (message: string) => void;
}

const ResponseModal: React.FC<ResponseModalProps> = ({ student, onClose, onSend }) => {
  const [message, setMessage] = useState('');

  const handleSendClick = () => {
    if (message.trim()) {
      onSend(message);
    } else {
      alert('Pesan tidak boleh kosong.');
    }
  };

  // Jangan render apa pun jika siswa tidak memiliki jurnal (sebagai pengaman)
  if (!student.journal) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 transition-opacity duration-300 animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg m-4 transform transition-all duration-300 scale-100 animate-zoom-in">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-800">Beri Respon untuk {student.name}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="mb-4 bg-gray-50 p-3 rounded-lg border border-gray-200">
            <p className="font-semibold text-gray-700">Jurnal Siswa:</p>
            <p className="text-lg my-1">{student.journal.mood}</p>
            <p className="text-gray-600 italic">"{student.journal.reflection}"</p>
        </div>

        <div>
          <label htmlFor="response-message" className="block text-md font-medium text-gray-700">Pesan Anda:</label>
          <textarea
            id="response-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            className="mt-1 block w-full p-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            placeholder={`Tuliskan respon atau masukan untuk ${student.name}...`}
          />
        </div>

        <div className="mt-6 flex justify-end gap-4">
          <button onClick={onClose} className="bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg hover:bg-gray-300 transition">
            Batal
          </button>
          <button onClick={handleSendClick} className="bg-blue-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-blue-600 transition">
            Kirim Pesan
          </button>
        </div>
      </div>
       <style>{`
        @keyframes fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        @keyframes zoom-in {
            from { transform: scale(0.95); }
            to { transform: scale(1); }
        }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        .animate-zoom-in { animation: zoom-in 0.3s ease-out forwards; }
    `}</style>
    </div>
  );
};

export default ResponseModal;
