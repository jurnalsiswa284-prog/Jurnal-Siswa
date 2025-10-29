import React, { useState, useMemo, useEffect } from 'react';
import type { User, JournalEntry } from '../types';
import IdentityPanel from './IdentityPanel';
import MoodChart from './charts/MoodChart';
import ResponseModal from './ResponseModal';
import AnimatedText from './AnimatedText';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';


interface TeacherDashboardProps {
  user: User;
  onLogout: () => void;
  onSendMessage: (studentId: string, text: string, teacherName: string) => void;
  addNotification: (message: string, type: 'success' | 'error' | 'info') => void;
  allStudents: User[];
  allJournalEntries: JournalEntry[];
  onUpdateTeacherNote: (journalEntryId: string, note: string) => void;
}

const ITEMS_PER_PAGE = 3;

const SummaryCard: React.FC<{ icon: React.ReactNode; title: string; value: number | string; color: string }> = ({ icon, title, value, color }) => (
    <div className={`bg-white p-4 rounded-xl shadow-md flex items-center gap-4 border-l-4 ${color}`}>
        <div className="flex-shrink-0">{icon}</div>
        <div>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
            <p className="text-sm font-medium text-gray-500">{title}</p>
        </div>
    </div>
);


const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ user, onLogout, onSendMessage, addNotification, allStudents, allJournalEntries, onUpdateTeacherNote }) => {
    
    const availableClasses = useMemo(() => {
        const classSet = new Set(allStudents.map(s => s.class).filter((c): c is string => !!c));
        return Array.from(classSet).sort();
    }, [allStudents]);

    const [selectedClass, setSelectedClass] = useState(availableClasses[0] || '');
    const [selectedStudent, setSelectedStudent] = useState('semua');
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]); // YYYY-MM-DD
    const [statusFilter, setStatusFilter] = useState<'semua' | 'Hadir' | 'Izin' | 'Sakit' | 'Belum Absen'>('semua');
    const [currentPage, setCurrentPage] = useState(1);
    const [respondingStudent, setRespondingStudent] = useState<User & { journal?: JournalEntry } | null>(null);
    const [viewingPhoto, setViewingPhoto] = useState<{name: string, url: string} | null>(null);
    const [editingNoteFor, setEditingNoteFor] = useState<{ studentName: string; journalId: string; currentNote: string; } | null>(null);
    const [viewingAttendanceDetails, setViewingAttendanceDetails] = useState<{
        name: string;
        status: JournalEntry['attendanceStatus'];
        time?: string;
        reason?: string;
    } | null>(null);
    const [viewingJournalDetails, setViewingJournalDetails] = useState<(User & { journal: JournalEntry }) | null>(null);


    // Effect to handle changes in available classes (e.g., from admin updates)
    useEffect(() => {
        if (availableClasses.length > 0 && !availableClasses.includes(selectedClass)) {
            setSelectedClass(availableClasses[0]);
        } else if (availableClasses.length === 0) {
            setSelectedClass('');
        }
    }, [availableClasses, selectedClass]);


    const studentsInClass = useMemo(() => {
        return allStudents.filter(s => s.class === selectedClass);
    }, [selectedClass, allStudents]);

    // Reset student and status filter when class changes
    useEffect(() => {
        setSelectedStudent('semua');
        setStatusFilter('semua');
        setCurrentPage(1);
    }, [selectedClass]);

     // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedStudent, statusFilter, selectedDate]);

    const classJournalData = useMemo(() => {
        return studentsInClass.map(student => {
            const journalEntry = allJournalEntries.find(
                entry => entry.studentId === student.id && entry.date === selectedDate
            );
            return {
                ...student,
                journal: journalEntry,
            };
        });
    }, [studentsInClass, selectedDate, allJournalEntries]);
    
    const filteredData = useMemo(() => {
        return classJournalData.filter(studentData => {
            // Filter by student name
            const studentMatch = selectedStudent === 'semua' || studentData.id === selectedStudent;
            if (!studentMatch) return false;

            // Filter by attendance status
            if (statusFilter === 'semua') {
                return true; // No status filter applied, show all
            }
            
            const studentStatus = studentData.journal?.attendanceStatus || 'Belum Absen';
            return studentStatus === statusFilter;
        });
    }, [classJournalData, selectedStudent, statusFilter]);
    
    const paginatedData = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        const endIndex = startIndex + ITEMS_PER_PAGE;
        return filteredData.slice(startIndex, endIndex);
    }, [filteredData, currentPage]);
    
    const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);

    const attendanceSummary = useMemo(() => {
        const summary = {
            hadir: 0,
            izin: 0,
            sakit: 0,
            belumAbsen: 0,
            total: classJournalData.length,
        };
        classJournalData.forEach(student => {
            const status = student.journal?.attendanceStatus;
            if (!status || status === 'Belum Absen') {
                summary.belumAbsen++;
            } else if (status === 'Hadir') {
                summary.hadir++;
            } else if (status === 'Izin') {
                summary.izin++;
            } else if (status === 'Sakit') {
                summary.sakit++;
            }
        });
        return summary;
    }, [classJournalData]);

    const handleSendMessage = (message: string) => {
        if (respondingStudent) {
            onSendMessage(respondingStudent.id, message, user.name);
            addNotification(`Pesan untuk ${respondingStudent.name} terkirim!`, 'success');
            setRespondingStudent(null);
        }
    };
    
    const handleDownloadSpreadsheet = () => {
        if (filteredData.length === 0) {
            addNotification('Tidak ada data untuk diekspor.', 'info');
            return;
        }

        const headers = ['Nama Siswa', 'Kelas', 'Status Kehadiran', 'Waktu Absen', 'Alasan Izin/Sakit', 'Mood', 'Refleksi'];
        const csvContent = [
            headers.join(','),
            ...filteredData.map(item => [
                `"${item.name}"`,
                `"${item.class || ''}"`,
                item.journal?.attendanceStatus || 'Belum Absen',
                `"${item.journal?.attendanceTime || '-'}"`,
                `"${(item.journal?.attendanceReason || '-').replace(/"/g, '""')}"`,
                `"${item.journal?.mood || '-'}"`,
                `"${(item.journal?.reflection || '-').replace(/"/g, '""')}"`
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `laporan_jurnal_${selectedClass}_${selectedDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        addNotification('Laporan Spreadsheet berhasil diunduh.', 'success');
    };

    const handleDownloadPdf = () => {
        if (filteredData.length === 0) {
            addNotification('Tidak ada data untuk diunduh.', 'info');
            return;
        }

        addNotification('Membuat file PDF...', 'info');

        try {
            const doc = new jsPDF();
            
            doc.setFontSize(18);
            doc.text(`Laporan Jurnal Siswa - Kelas ${selectedClass}`, 14, 22);
            doc.setFontSize(11);
            doc.setTextColor(100);
            const formattedDate = new Date(selectedDate + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
            doc.text(`Tanggal: ${formattedDate}`, 14, 30);

            const head = [['Nama Siswa', 'Status', 'Waktu', 'Alasan Izin/Sakit', 'Mood', 'Refleksi']];
            const body = filteredData.map(student => [
                student.name,
                student.journal?.attendanceStatus || 'Belum Absen',
                student.journal?.attendanceTime || '-',
                student.journal?.attendanceReason || '-',
                student.journal?.mood?.split(' ')[1] || '-',
                student.journal?.reflection || '-'
            ]);

            autoTable(doc, {
                startY: 35,
                head: head,
                body: body,
                theme: 'grid',
                headStyles: { fillColor: [41, 128, 185], textColor: 255 },
                styles: { font: 'helvetica', fontSize: 10, cellPadding: 3 },
                columnStyles: { 5: { cellWidth: 'auto' } }
            });

            doc.save(`laporan_jurnal_${selectedClass}_${selectedDate}.pdf`);
            addNotification('File PDF berhasil diunduh.', 'success');
        } catch (error) {
            console.error("Gagal membuat PDF:", error);
            addNotification('Gagal membuat file PDF.', 'error');
        }
    };
    
    const getStatusBadge = (status?: JournalEntry['attendanceStatus']) => {
        const baseClasses = "text-xs font-semibold px-2.5 py-1 rounded-full";
        switch (status) {
            case 'Hadir': return <span className={`${baseClasses} bg-green-100 text-green-800`}>Hadir</span>;
            case 'Izin': return <span className={`${baseClasses} bg-blue-100 text-blue-800`}>Izin</span>;
            case 'Sakit': return <span className={`${baseClasses} bg-yellow-100 text-yellow-800`}>Sakit</span>;
            default: return <span className={`${baseClasses} bg-red-100 text-red-800`}>Belum Absen</span>;
        }
    };

    return (
    <div className="min-h-screen bg-gray-100" id="teacher-dashboard">
      <IdentityPanel user={user} onLogout={onLogout} />
      <main className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
        <AnimatedText text={`Selamat datang kembali, ${user.name}! Siap untuk mereview jurnal siswa hari ini?`} />
        
        {/* --- Attendance Summary --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SummaryCard 
                icon={<div className="p-3 bg-green-100 rounded-full"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>}
                title="Siswa Hadir"
                value={`${attendanceSummary.hadir} / ${attendanceSummary.total}`}
                color="border-green-500"
            />
            <SummaryCard 
                icon={<div className="p-3 bg-yellow-100 rounded-full"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></div>}
                title="Izin / Sakit"
                value={attendanceSummary.izin + attendanceSummary.sakit}
                color="border-yellow-500"
            />
            <SummaryCard 
                icon={<div className="p-3 bg-red-100 rounded-full"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>}
                title="Belum Absen"
                value={attendanceSummary.belumAbsen}
                color="border-red-500"
            />
        </div>
        
        {/* Filter and Export Panel */}
        <div className="bg-white p-6 rounded-xl shadow-md" id="control-panel">
            <h4 className="text-xl font-bold text-gray-800 mb-4">Panel Kontrol & Ekspor</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                <div>
                    <label htmlFor="class-filter" className="block text-sm font-medium text-gray-700 mb-1">Kelas</label>
                    <select id="class-filter" value={selectedClass} onChange={e => setSelectedClass(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-gray-50 focus:ring-blue-500 focus:border-blue-500">
                        {availableClasses.length > 0 ? (
                            availableClasses.map(className => (
                                <option key={className} value={className}>{className}</option>
                            ))
                        ) : (
                            <option>Tidak ada kelas</option>
                        )}
                    </select>
                </div>
                <div>
                    <label htmlFor="student-filter" className="block text-sm font-medium text-gray-700 mb-1">Nama Siswa</label>
                    <select id="student-filter" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-gray-50 focus:ring-blue-500 focus:border-blue-500">
                        <option value="semua">Semua Siswa</option>
                        {studentsInClass.map(student => (
                            <option key={student.id} value={student.id}>{student.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select 
                        id="status-filter" 
                        value={statusFilter} 
                        onChange={e => setStatusFilter(e.target.value as any)} 
                        className="w-full p-2 border border-gray-300 rounded-md bg-gray-50 focus:ring-blue-500 focus:border-blue-500"
                    >
                        <option value="semua">Semua Status</option>
                        <option value="Hadir">Hadir</option>
                        <option value="Izin">Izin</option>
                        <option value="Sakit">Sakit</option>
                        <option value="Belum Absen">Belum Absen</option>
                    </select>
                </div>
                <div>
                    <label htmlFor="date-filter" className="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
                    <input type="date" id="date-filter" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-gray-50 focus:ring-blue-500 focus:border-blue-500" />
                </div>
                <div className="flex gap-2 w-full">
                    <button onClick={handleDownloadPdf} className="w-full flex items-center justify-center gap-2 bg-red-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-600 transition">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm5 1a1 1 0 00-1 1v1a1 1 0 001 1h2a1 1 0 001-1V6a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                        <span>PDF</span>
                    </button>
                    <button onClick={handleDownloadSpreadsheet} className="w-full flex items-center justify-center gap-2 bg-green-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-green-600 transition">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm2 1v2h12V6H4zm0 3v2h2V9H4zm3 0v2h2V9H7zm3 0v2h2V9h-2zm3 0v2h4V9h-4z" /></svg>
                        <span>Spreadsheet</span>
                    </button>
                </div>
            </div>
        </div>

        {/* Student Journal Recap */}
        <div className="bg-white p-6 rounded-xl shadow-md">
            <h4 className="text-xl font-bold text-gray-800 mb-4">Laporan Jurnal Siswa - Kelas {selectedClass}</h4>
            <div className="overflow-x-auto">
                <table className="w-full text-left table-auto">
                    <thead className="bg-gray-50 text-sm text-gray-600 uppercase tracking-wider">
                        <tr>
                            <th className="p-3 font-semibold">Nama Siswa</th>
                            <th className="p-3 font-semibold">Status</th>
                            <th className="p-3 font-semibold">Waktu Absen</th>
                            <th className="p-3 font-semibold">Jurnal & Refleksi</th>
                            <th className="p-3 font-semibold text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {paginatedData.map(student => (
                            <tr key={student.id} className="hover:bg-gray-50">
                                <td className="p-3 font-medium text-gray-800 align-top">
                                  <div className="flex items-center gap-3">
                                    <img src={student.profilePicture} alt={student.name} className="w-10 h-10 rounded-full object-cover"/>
                                    <span>{student.name}</span>
                                  </div>
                                </td>
                                <td className="p-3 align-top">
                                    <div 
                                        className={student.journal?.attendanceTime ? 'cursor-pointer' : ''}
                                        onClick={() => student.journal?.attendanceTime && setViewingAttendanceDetails({
                                            name: student.name,
                                            status: student.journal.attendanceStatus,
                                            time: student.journal.attendanceTime,
                                            reason: student.journal.attendanceReason,
                                        })}
                                        title={student.journal?.attendanceTime ? 'Klik untuk detail' : undefined}
                                    >
                                        {getStatusBadge(student.journal?.attendanceStatus)}
                                    </div>
                                </td>
                                <td className="p-3 text-sm text-gray-700 align-top">
                                    {student.journal?.attendanceTime || '-'}
                                </td>
                                <td className="p-3 text-sm text-gray-700 align-top">
                                    {student.journal && (student.journal.reflection || student.journal.attendanceReason) ? (
                                        <div>
                                            {student.journal.mood && <p className="font-semibold">{student.journal.mood}</p>}
                                            {student.journal.reflection && <p className="italic text-gray-600">"{student.journal.reflection}"</p>}
                                            {student.journal.attendanceReason && <p className="mt-1 text-xs text-gray-500 bg-gray-100 p-1 rounded">Alasan: {student.journal.attendanceReason}</p>}
                                            {student.journal.photo && (
                                                <button onClick={() => setViewingPhoto({ name: student.name, url: student.journal!.photo! })} className="mt-2 text-xs flex items-center gap-1 text-blue-600 hover:underline font-semibold">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>
                                                    Lihat Foto
                                                </button>
                                            )}
                                            {student.journal.teacherNote && (
                                                <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-md">
                                                    <p className="text-xs font-semibold text-yellow-800 flex items-center gap-1.5">
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a2 2 0 00-2 2v2H7a2 2 0 00-2 2v8a2 2 0 002 2h6a2 2 0 002-2v-8a2 2 0 00-2-2h-1V4a2 2 0 00-2-2zm-1 4V4a1 1 0 112 0v2H9z" clipRule="evenodd" /></svg>
                                                        Catatan Pribadi Anda:
                                                    </p>
                                                    <p className="text-xs text-yellow-700 italic mt-1 ml-5">"{student.journal.teacherNote}"</p>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-gray-400">Belum mengisi jurnal</p>
                                    )}
                                </td>
                                <td className="p-3 text-center align-top">
                                   {student.journal ? (
                                        <div className="flex flex-col sm:flex-row justify-center items-center gap-2">
                                            {student.journal.reflection && (
                                                <>
                                                    <button onClick={() => setViewingJournalDetails(student as User & { journal: JournalEntry })} className="bg-gray-500 text-white text-xs font-semibold py-1 px-3 rounded-md hover:bg-gray-600 transition w-full sm:w-auto">
                                                        Lihat
                                                    </button>
                                                    <button onClick={() => setRespondingStudent(student)} className="bg-blue-500 text-white text-xs font-semibold py-1 px-3 rounded-md hover:bg-blue-600 transition w-full sm:w-auto">
                                                        Respon
                                                    </button>
                                                </>
                                            )}
                                            <button 
                                                onClick={() => setEditingNoteFor({ studentName: student.name, journalId: student.journal!.id, currentNote: student.journal!.teacherNote || '' })} 
                                                className="bg-yellow-500 text-white text-xs font-semibold py-1 px-3 rounded-md hover:bg-yellow-600 transition w-full sm:w-auto"
                                            >
                                                Catatan
                                            </button>
                                        </div>
                                    ) : (
                                        <span className="text-gray-400">-</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {filteredData.length === 0 && <p className="text-center text-gray-500 py-4">Tidak ada data untuk ditampilkan.</p>}
            </div>
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="mt-4 flex justify-between items-center text-sm">
                    <button 
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition"
                    >
                        Sebelumnya
                    </button>
                    <span className="font-semibold text-gray-600">
                        Halaman {currentPage} dari {totalPages}
                    </span>
                    <button 
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-lg hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition"
                    >
                        Selanjutnya
                    </button>
                </div>
            )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md"><h4 className="text-xl font-bold text-gray-800 mb-4">Statistik Suasana Hati Kelas (Mingguan)</h4><MoodChart /></div>

        {respondingStudent && <ResponseModal student={respondingStudent} onClose={() => setRespondingStudent(null)} onSend={handleSendMessage} />}
        {viewingPhoto && <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50" onClick={() => setViewingPhoto(null)}><div className="bg-white rounded-lg shadow-2xl p-4 w-full max-w-2xl m-4" onClick={(e) => e.stopPropagation()}><div className="flex justify-between items-center mb-2"><h4 className="text-lg font-bold text-gray-800">Lampiran Foto dari {viewingPhoto.name}</h4><button onClick={() => setViewingPhoto(null)} className="text-gray-400 hover:text-gray-600"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button></div><img src={viewingPhoto.url} alt={`Lampiran dari ${viewingPhoto.name}`} className="w-full h-auto max-h-[80vh] object-contain rounded-md" /></div></div>}
        {editingNoteFor && <NoteModal noteData={editingNoteFor} onUpdateNote={onUpdateTeacherNote} onClose={() => setEditingNoteFor(null)} addNotification={addNotification} />}
        {viewingAttendanceDetails && <AttendanceDetailModal details={viewingAttendanceDetails} onClose={() => setViewingAttendanceDetails(null)} />}
        {viewingJournalDetails && <JournalDetailModal studentData={viewingJournalDetails} onClose={() => setViewingJournalDetails(null)} />}
      </main>
    </div>
  );
};

// --- Private Note Modal Component ---
interface NoteModalProps {
    noteData: { studentName: string; journalId: string; currentNote: string; };
    onClose: () => void;
    onUpdateNote: (journalId: string, note: string) => void;
    addNotification: (message: string, type: 'success' | 'error' | 'info') => void;
}
const NoteModal: React.FC<NoteModalProps> = ({ noteData, onClose, onUpdateNote, addNotification }) => {
    const [noteText, setNoteText] = useState(noteData.currentNote);

    const handleSave = () => {
        onUpdateNote(noteData.journalId, noteText);
        addNotification('Catatan pribadi berhasil disimpan.', 'success');
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md m-4">
                <h3 className="text-lg font-bold mb-2 text-gray-800">Catatan Pribadi untuk {noteData.studentName}</h3>
                <p className="text-sm text-gray-500 mb-4">Catatan ini hanya dapat dilihat oleh Anda.</p>
                <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={5}
                    className="w-full p-2 border border-gray-300 rounded-md bg-gray-50 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Tulis catatan Anda di sini..."
                />
                <div className="flex justify-end gap-2 mt-4">
                    <button onClick={onClose} className="bg-gray-200 py-2 px-4 rounded-lg font-semibold text-gray-700 hover:bg-gray-300">Batal</button>
                    <button onClick={handleSave} className="bg-yellow-500 text-white py-2 px-4 rounded-lg font-semibold hover:bg-yellow-600">Simpan Catatan</button>
                </div>
            </div>
        </div>
    );
};

// --- Attendance Detail Modal Component ---
interface AttendanceDetailModalProps {
    details: {
        name: string;
        status: JournalEntry['attendanceStatus'];
        time?: string;
        reason?: string;
    };
    onClose: () => void;
}
const AttendanceDetailModal: React.FC<AttendanceDetailModalProps> = ({ details, onClose }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm m-4" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-gray-800">Detail Absensi</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                <div className="space-y-3 text-sm">
                    <div>
                        <p className="font-semibold text-gray-600">Nama Siswa</p>
                        <p className="text-gray-800">{details.name}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-600">Status</p>
                        <p className="text-gray-800">{details.status}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-600">Waktu Absen</p>
                        <p className="text-gray-800">{details.time || '-'}</p>
                    </div>
                    {(details.status === 'Izin' || details.status === 'Sakit') && details.reason && (
                        <div>
                            <p className="font-semibold text-gray-600">Alasan</p>
                            <p className="text-gray-800 bg-gray-50 p-2 rounded-md">{details.reason}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- Journal Detail Modal Component ---
interface JournalDetailModalProps {
  studentData: User & { journal: JournalEntry };
  onClose: () => void;
}
const JournalDetailModal: React.FC<JournalDetailModalProps> = ({ studentData, onClose }) => {
  const { journal, name } = studentData;
  const formattedDate = new Date(journal.date + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl m-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <h3 className="text-xl font-bold text-gray-800">Detail Jurnal: {name}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="space-y-6">
          {/* General Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div><p className="font-semibold text-gray-500">Tanggal</p><p className="text-gray-800">{formattedDate}</p></div>
            <div><p className="font-semibold text-gray-500">Kegiatan Utama</p><p className="text-gray-800">{journal.activity}</p></div>
          </div>
          
          {/* Mood & Reflection */}
          <div>
            <p className="font-semibold text-gray-500 mb-2 text-sm">Suasana Hati & Refleksi</p>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-3xl mb-2">{journal.mood}</p>
              <p className="text-gray-700 italic leading-relaxed">"{journal.reflection}"</p>
            </div>
          </div>
          
          {/* Photo */}
          <div>
            <p className="font-semibold text-gray-500 mb-2 text-sm">Lampiran Foto</p>
            {journal.photo ? (
              <img src={journal.photo} alt={`Lampiran dari ${name}`} className="w-full h-auto max-h-80 object-contain rounded-lg border" />
            ) : (
              <div className="text-center text-gray-500 p-4 border-2 border-dashed rounded-lg">Tidak ada foto dilampirkan</div>
            )}
          </div>
          
          {/* Teacher Note */}
          {journal.teacherNote && (
            <div>
               <p className="font-semibold text-gray-500 mb-2 text-sm">Catatan Pribadi Anda</p>
               <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <p className="text-sm text-yellow-700 italic">"{journal.teacherNote}"</p>
              </div>
            </div>
          )}
        </div>
        <div className="mt-6 flex justify-end">
          <button onClick={onClose} className="bg-gray-200 text-gray-800 font-bold py-2 px-6 rounded-lg hover:bg-gray-300 transition">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};


export default TeacherDashboard;