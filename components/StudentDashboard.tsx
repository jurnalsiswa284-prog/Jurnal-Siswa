import React, { useState, useEffect, useMemo } from 'react';
import type { User, TeacherMessage, Activity, JournalEntry, Mood } from '../types';
import { Mood as MoodEnum } from '../types';
import IdentityPanel from './IdentityPanel';
import AnimatedText from './AnimatedText';
import TeacherResponsePanel from './TeacherResponsePanel';
import MoodChart from './charts/MoodChart';

interface StudentDashboardProps {
  user: User;
  onLogout: () => void;
  announcement: string;
  messages: TeacherMessage[];
  onDismissMessage: (messageId: string) => void;
  onMarkMessageAsSeen: (messageId: string) => void;
  addNotification: (message: string, type: 'success' | 'error' | 'info') => void;
  activities: Activity[];
  attendanceLimit: string;
  studentJournalEntries: JournalEntry[];
  onSaveJournal: (entry: Omit<JournalEntry, 'id'>) => void;
  onDeleteJournal: (entryId: string) => void;
}

// Koordinat SMPN 4 Balikpapan dan radius yang diizinkan
const SCHOOL_LAT = -1.2588;
const SCHOOL_LON = 116.8488;
const MAX_DISTANCE_METERS = 200; // Radius 200 meter

// Fungsi untuk menghitung jarak antara dua titik geografis
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // meter
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // dalam meter
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  onLogout,
  announcement,
  messages,
  onDismissMessage,
  onMarkMessageAsSeen,
  addNotification,
  activities,
  attendanceLimit,
  studentJournalEntries,
  onSaveJournal,
  onDeleteJournal,
}) => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const journalEntryForSelectedDate = useMemo(() => {
    return studentJournalEntries.find(entry => entry.date === selectedDate);
  }, [studentJournalEntries, selectedDate]);
  
  // Form State
  const [activity, setActivity] = useState('');
  const [time, setTime] = useState('');
  const [reflection, setReflection] = useState('');
  const [mood, setMood] = useState<Mood | null>(null);
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  
  // Attendance State
  const [selectedAttendanceStatus, setSelectedAttendanceStatus] = useState<'Hadir' | 'Izin' | 'Sakit' | null>(null);
  const [attendanceReason, setAttendanceReason] = useState('');
  const [isCheckingLocation, setIsCheckingLocation] = useState(false);


  // Effect to populate form when date changes or journal is updated
  useEffect(() => {
    if (journalEntryForSelectedDate) {
      setActivity(journalEntryForSelectedDate.activity || '');
      setTime(journalEntryForSelectedDate.time || '');
      setReflection(journalEntryForSelectedDate.reflection || '');
      setMood(journalEntryForSelectedDate.mood || null);
      setPhoto(journalEntryForSelectedDate.photo);
    } else {
      // Reset form if no entry for date
      setActivity('');
      setTime(new Date().toTimeString().slice(0, 5));
      setReflection('');
      setMood(null);
      setPhoto(undefined);
    }
  }, [journalEntryForSelectedDate]);

    const handleAttendanceSelection = (status: 'Hadir' | 'Izin' | 'Sakit') => {
        if (status === 'Hadir') {
            if (!navigator.geolocation) {
                addNotification('Browser Anda tidak mendukung geolokasi.', 'error');
                return;
            }
            setIsCheckingLocation(true);
            addNotification('Mengecek lokasi Anda...', 'info');

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    const distance = haversineDistance(latitude, longitude, SCHOOL_LAT, SCHOOL_LON);

                    if (distance <= MAX_DISTANCE_METERS) {
                        addNotification('Lokasi terverifikasi. Anda berada di area sekolah.', 'success');
                        setSelectedAttendanceStatus('Hadir');
                    } else {
                        addNotification(`Anda berada ${Math.round(distance)} meter dari sekolah. Absen hadir hanya bisa dilakukan di area sekolah.`, 'error');
                    }
                    setIsCheckingLocation(false);
                },
                (error) => {
                    let errorMessage = 'Gagal mendapatkan lokasi.';
                    if (error.code === error.PERMISSION_DENIED) {
                        errorMessage = 'Akses lokasi ditolak. Izinkan akses untuk absen hadir.';
                    } else if (error.code === error.POSITION_UNAVAILABLE) {
                        errorMessage = 'Informasi lokasi tidak tersedia.';
                    } else if (error.code === error.TIMEOUT) {
                        errorMessage = 'Waktu permintaan lokasi habis.';
                    }
                    addNotification(errorMessage, 'error');
                    setIsCheckingLocation(false);
                },
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
            );

        } else {
            setSelectedAttendanceStatus(status);
        }
    };

  const handleSubmitAttendance = () => {
    if (!selectedAttendanceStatus) {
      addNotification('Harap pilih status kehadiran Anda.', 'error');
      return;
    }
    if ((selectedAttendanceStatus === 'Izin' || selectedAttendanceStatus === 'Sakit') && !attendanceReason.trim()) {
      addNotification('Harap isi keterangan untuk Izin/Sakit.', 'error');
      return;
    }

    const now = new Date();
    const currentTime = now.toTimeString().slice(0, 5);
    const today = now.toISOString().split('T')[0];

    onSaveJournal({
      studentId: user.id,
      date: today,
      activity: journalEntryForSelectedDate?.activity || '',
      reflection: journalEntryForSelectedDate?.reflection || '',
      mood: journalEntryForSelectedDate?.mood || MoodEnum.Biasa,
      attendanceStatus: selectedAttendanceStatus,
      attendanceTime: currentTime,
      attendanceReason: attendanceReason,
    });

    addNotification(`Absensi sebagai '${selectedAttendanceStatus}' berhasil dikirim.`, 'success');
  };

  const handleSave = () => {
    if (!journalEntryForSelectedDate || journalEntryForSelectedDate.attendanceStatus === 'Belum Absen') {
        addNotification('Harap lakukan absensi terlebih dahulu.', 'error');
        return;
    }
    if (!activity || !reflection || !mood) {
        addNotification('Harap isi semua kolom jurnal (kegiatan, refleksi, dan mood).', 'error');
        return;
    }

    onSaveJournal({
      ...journalEntryForSelectedDate,
      studentId: user.id,
      date: selectedDate,
      activity,
      time,
      reflection,
      mood,
      photo,
    });

    addNotification('Jurnal berhasil disimpan!', 'success');
  };
  
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setPhoto(reader.result as string);
              addNotification('Foto berhasil diunggah. Jangan lupa simpan jurnal.', 'info');
          };
          reader.readAsDataURL(e.target.files[0]);
      }
  };
  
  const handleDelete = (entryId: string) => {
      onDeleteJournal(entryId);
      addNotification('Jurnal berhasil dihapus.', 'success');
      setIsDeleting(null);
  };

  const isToday = selectedDate === new Date().toISOString().split('T')[0];
  
  const AttendanceButton = ({ status, icon, text, color, isLoading = false } : {status: 'Hadir' | 'Izin' | 'Sakit', icon: string, text: string, color: string, isLoading?: boolean}) => {
    const isSelected = selectedAttendanceStatus === status;
    const isCurrentLoading = isLoading && status === 'Hadir';
    const isDisabled = isLoading && !isCurrentLoading;
    return (
       <button 
        onClick={() => handleAttendanceSelection(status)}
        disabled={isCurrentLoading || isDisabled}
        className={`flex-1 flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 transform ${isSelected ? `shadow-lg scale-105 ${color} text-white` : 'bg-gray-50 hover:bg-gray-100'} ${isCurrentLoading || isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
       >
        {isCurrentLoading ? (
            <>
                <svg className="animate-spin h-10 w-10 text-gray-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="font-semibold">Mengecek...</span>
            </>
        ) : (
            <>
                <span className="text-4xl">{icon}</span>
                <span className="font-semibold">{text}</span>
            </>
        )}
       </button>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <IdentityPanel user={user} onLogout={onLogout} />
      <main className="p-4 md:p-8 max-w-4xl mx-auto space-y-8">
        <AnimatedText text={announcement} />
        
        {messages.map(msg => (
          <TeacherResponsePanel 
            key={msg.id} 
            message={msg} 
            onDismiss={onDismissMessage}
            onDisplayed={() => onMarkMessageAsSeen(msg.id)}
          />
        ))}

        {/* --- Main Journal Panel --- */}
        <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
                <h3 className="text-xl font-bold text-gray-800">Jurnal Harian Saya</h3>
                <input 
                    type="date" 
                    value={selectedDate} 
                    onChange={e => setSelectedDate(e.target.value)}
                    className="mt-2 sm:mt-0 p-2 border border-gray-300 rounded-md bg-gray-50 focus:ring-blue-500 focus:border-blue-500" 
                />
            </div>
            
            {/* Attendance Section */}
            {!journalEntryForSelectedDate || journalEntryForSelectedDate.attendanceStatus === 'Belum Absen' ? (
                isToday ? (
                     <div className="text-center p-6 border-2 border-dashed border-blue-300 rounded-lg bg-blue-50 space-y-4">
                        <h4 className="text-lg font-semibold text-blue-800">Lakukan absensi hari ini.</h4>
                        <p className="text-sm text-blue-600">Batas waktu absensi adalah pukul {attendanceLimit}.</p>
                        
                        <div className="flex justify-center gap-2 sm:gap-4">
                            <AttendanceButton status="Hadir" icon="🙋‍♂️" text="Hadir" color="bg-green-500 border-green-600" isLoading={isCheckingLocation} />
                            <AttendanceButton status="Izin" icon="📄" text="Izin" color="bg-yellow-500 border-yellow-600" isLoading={isCheckingLocation} />
                            <AttendanceButton status="Sakit" icon="🤒" text="Sakit" color="bg-orange-500 border-orange-600" isLoading={isCheckingLocation} />
                        </div>
                        
                        <div className={`transition-all duration-300 ease-in-out overflow-hidden ${selectedAttendanceStatus === 'Izin' || selectedAttendanceStatus === 'Sakit' ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}>
                            <div className="mt-4">
                                <label htmlFor="attendanceReason" className="block text-sm font-medium text-gray-700 mb-1">Keterangan</label>
                                <textarea 
                                    id="attendanceReason"
                                    value={attendanceReason}
                                    onChange={(e) => setAttendanceReason(e.target.value)}
                                    rows={2}
                                    placeholder={`Tuliskan alasan ${selectedAttendanceStatus?.toLowerCase()} di sini...`}
                                    className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>
                        </div>
                        
                        {selectedAttendanceStatus && (
                            <button onClick={handleSubmitAttendance} className="w-full sm:w-auto bg-blue-500 text-white font-bold py-2 px-8 rounded-lg hover:bg-blue-600 transition-transform transform hover:scale-105 flex items-center justify-center gap-2 mx-auto">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                                Kirim Absen
                            </button>
                        )}
                    </div>
                ) : (
                     <div className="text-center p-6 border-2 border-dashed border-red-300 rounded-lg bg-red-50">
                        <h4 className="text-lg font-semibold text-red-800">Tidak ada data absensi untuk tanggal ini.</h4>
                    </div>
                )
            ) : (
                 <div className="text-center p-4 rounded-lg bg-green-50 border border-green-300">
                    <p className="font-semibold text-green-800">
                       ✅ Anda sudah absen sebagai <span className="font-bold">{journalEntryForSelectedDate.attendanceStatus}</span> pada pukul <span className="font-bold">{journalEntryForSelectedDate.attendanceTime}</span>
                    </p>
                </div>
            )}
           

            {/* Journal Form */}
            {journalEntryForSelectedDate && journalEntryForSelectedDate.attendanceStatus !== 'Belum Absen' && (
              <div className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Kegiatan Utama Hari Ini</label>
                  <select value={activity} onChange={e => setActivity(e.target.value)} className="mt-1 w-full p-2 border rounded-md bg-white">
                    <option value="" disabled>Pilih Kegiatan...</option>
                    {activities.map(act => <option key={act.id} value={act.name}>{act.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Refleksi Singkat</label>
                  <textarea value={reflection} onChange={e => setReflection(e.target.value)} rows={3} placeholder="Apa yang kamu rasakan atau pelajari hari ini?" className="mt-1 w-full p-2 border rounded-md"></textarea>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Bagaimana Perasaanmu?</label>
                  <div className="flex justify-around items-center flex-wrap gap-2">
                    {Object.values(MoodEnum).map(m => (
                        <button key={m} onClick={() => setMood(m)} className={`p-3 rounded-full text-3xl transition-transform transform hover:scale-125 ${mood === m ? 'bg-blue-100 ring-2 ring-blue-400' : 'bg-gray-100'}`}>
                            {m.split(' ')[0]}
                        </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <label htmlFor="photo-upload" className="cursor-pointer flex items-center gap-2 bg-gray-200 text-sm font-semibold py-2 px-4 rounded-lg hover:bg-gray-300">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>
                    {photo ? 'Ganti Foto' : 'Unggah Foto'}
                  </label>
                  <input id="photo-upload" type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  {photo && <img src={photo} alt="preview" className="w-12 h-12 rounded-md object-cover"/>}
                </div>

                <button onClick={handleSave} className="w-full bg-indigo-600 text-white font-bold py-3 rounded-lg hover:bg-indigo-700 transition">
                  Simpan Jurnal
                </button>
              </div>
            )}
        </div>
        
        {/* --- Mood Statistics --- */}
        <div className="bg-white p-6 rounded-xl shadow-md">
            <h4 className="text-xl font-bold text-gray-800 mb-4">Grafik Mood Kamu (Mingguan)</h4>
            <MoodChart isStudent={true} />
        </div>
        
        {/* --- Journal History --- */}
        <div className="bg-white p-6 rounded-xl shadow-md">
            <h4 className="text-xl font-bold text-gray-800 mb-4">Riwayat Jurnal</h4>
            <ul className="space-y-4 max-h-96 overflow-y-auto pr-2">
                {studentJournalEntries.sort((a,b) => b.date.localeCompare(a.date)).map(entry => (
                    <li key={entry.id} className="border-b pb-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-bold text-gray-700">{new Date(entry.date + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                                <p className="text-lg my-1">{entry.mood}</p>
                                <p className="italic text-gray-600">"{entry.reflection}"</p>
                            </div>
                            {isDeleting === entry.id ? (
                                <div className="flex gap-2">
                                    <button onClick={() => handleDelete(entry.id)} className="text-xs bg-red-600 text-white font-semibold py-1 px-2 rounded">Yakin?</button>
                                    <button onClick={() => setIsDeleting(null)} className="text-xs bg-gray-400 text-white font-semibold py-1 px-2 rounded">Batal</button>
                                </div>
                            ) : (
                                <button onClick={() => setIsDeleting(entry.id)} className="text-red-500 hover:text-red-700" title="Hapus jurnal">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                </button>
                            )}
                        </div>
                    </li>
                ))}
                {studentJournalEntries.length === 0 && <p className="text-center text-gray-500 py-4">Kamu belum punya riwayat jurnal.</p>}
            </ul>
        </div>

      </main>
    </div>
  );
};

export default StudentDashboard;