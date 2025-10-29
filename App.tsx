import React, { useState, useEffect } from 'react';
import type { User, TeacherMessage, AppNotification, Activity, JournalEntry, Mood } from './types';
import { Role as RoleEnum, Mood as MoodEnum } from './types';
import SplashScreen from './components/SplashScreen';
import LoginPanel from './components/LoginPanel';
import StudentDashboard from './components/StudentDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import AdminDashboard from './components/AdminDashboard';
import NotificationToast from './components/NotificationToast';

type AppState = 'splash' | 'login' | 'dashboard';

// --- INITIAL MOCK DATA (used only if localStorage is empty) ---
const initialUsers: User[] = [
    { id: 'admin', name: 'Admin Sekolah', role: RoleEnum.Admin, profilePicture: 'https://picsum.photos/seed/admin/200', details: 'Administrator', password: 'admin' },
    { id: 'guru', name: 'Budi Santoso', role: RoleEnum.Guru, profilePicture: 'https://picsum.photos/seed/budi/200', details: 'Guru Matematika', password: 'guru' },
    { id: 'guru02', name: 'Ani Yudhoyono', role: RoleEnum.Guru, profilePicture: 'https://picsum.photos/seed/ani/200', details: 'Guru Bahasa Indonesia', password: 'guru' },
    { id: 'riko', name: 'Riko Prasetya', role: RoleEnum.Siswa, profilePicture: 'https://picsum.photos/seed/riko/200', details: 'Siswa Kelas 9A', class: '9A', password: 'siswa' },
    { id: 'siti', name: 'Siti Aminah', role: RoleEnum.Siswa, profilePicture: 'https://picsum.photos/seed/siti/200', details: 'Siswa Kelas 9A', class: '9A', password: 'siswa' },
    { id: 'bambang', name: 'Bambang Pamungkas', role: RoleEnum.Siswa, profilePicture: 'https://picsum.photos/seed/bambang/200', details: 'Siswa Kelas 9A', class: '9A', password: 'siswa' },
    { id: 'dewi', name: 'Dewi Lestari', role: RoleEnum.Siswa, profilePicture: 'https://picsum.photos/seed/dewi/200', details: 'Siswa Kelas 9A', class: '9A', password: 'siswa' },
    { id: 'eko', name: 'Eko Yulianto', role: RoleEnum.Siswa, profilePicture: 'https://picsum.photos/seed/eko/200', details: 'Siswa Kelas 9B', class: '9B', password: 'siswa' },
    { id: 'agus', name: 'Agus Salim', role: RoleEnum.Siswa, profilePicture: 'https://picsum.photos/seed/agus/200', details: 'Siswa Kelas 9B', class: '9B', password: 'siswa' },
    { id: 'fitriani', name: 'Fitriani', role: RoleEnum.Siswa, profilePicture: 'https://picsum.photos/seed/fitriani/200', details: 'Siswa Kelas 9B', class: '9B', password: 'siswa' },
    { id: 'zainudin', name: 'Zainudin', role: RoleEnum.Siswa, profilePicture: 'https://picsum.photos/seed/zainudin/200', details: 'Siswa Kelas 9C', class: '9C', password: 'siswa' },
];

const initialActivities: Activity[] = [
  { id: 1, name: 'Bangun tidur' }, { id: 2, name: 'Doa pagi' }, { id: 3, name: 'Sarapan' },
  { id: 4, name: 'Berangkat sekolah' }, { id: 5, name: 'Belajar di kelas' }, { id: 6, name: 'Istirahat' },
  { id: 7, name: 'Pulang sekolah' }, { id: 8, name: 'Bermain' }, { id: 9, name: 'Makan malam' }, { id: 10, name: 'Tidur' },
];

const initialJournalEntries: JournalEntry[] = [
    { id: 'riko-2025-10-24', studentId: 'riko', date: '2025-10-24', activity: 'Belajar di kelas', time: '10:30', reflection: 'Belajar tentang sejarah kemerdekaan Indonesia. Sangat menarik!', mood: MoodEnum.Senang, attendanceStatus: 'Hadir', attendanceTime: '07:05' },
    { id: 'dewi-2025-10-25', studentId: 'dewi', date: '2025-10-25', activity: 'Berangkat sekolah', time: '06:30', reflection: 'Semangat untuk presentasi hari ini!', mood: MoodEnum.Senang, attendanceStatus: 'Hadir', attendanceTime: '07:00' },
    { id: 'eko-2025-10-25', studentId: 'eko', date: '2025-10-25', activity: 'Istirahat', time: '12:00', reflection: 'Makan bekal dan ngobrol dengan teman-teman.', mood: MoodEnum.Biasa, attendanceStatus: 'Hadir', attendanceTime: '07:08', photo: 'https://picsum.photos/seed/journal5/400/300' },
];

// Helper function to load data from localStorage
// Fix: Changed to a function declaration to resolve TSX parsing ambiguity with generics (<T>).
// This was causing a cascade of parsing errors throughout the file.
function loadFromStorage<T>(key: string, defaultValue: T): T {
    try {
        const storedValue = localStorage.getItem(key);
        return storedValue ? JSON.parse(storedValue) : defaultValue;
    } catch (error) {
        console.error(`Error loading ${key} from localStorage`, error);
        return defaultValue;
    }
}


const App: React.FC = () => {
  // --- STATE MANAGEMENT ---
  const [appState, setAppState] = useState<AppState>('splash');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // State is now initialized from localStorage or initial data
  const [allUsers, setAllUsers] = useState<User[]>(() => loadFromStorage('jurnalSiswa_users', initialUsers));
  const [activities, setActivities] = useState<Activity[]>(() => loadFromStorage('jurnalSiswa_activities', initialActivities));
  const [settings, setSettings] = useState(() => loadFromStorage('jurnalSiswa_settings', { attendanceLimit: '07:15' }));
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => loadFromStorage('jurnalSiswa_journals', initialJournalEntries));
  const [announcement, setAnnouncement] = useState<string>(() => loadFromStorage('jurnalSiswa_announcement', "Selamat datang! Ingatlah untuk selalu semangat dalam belajar dan jangan pernah menyerah pada impianmu."));

  const [teacherMessages, setTeacherMessages] = useState<TeacherMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // --- EFFECTS ---
  // Effect to save data to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('jurnalSiswa_users', JSON.stringify(allUsers));
      localStorage.setItem('jurnalSiswa_activities', JSON.stringify(activities));
      localStorage.setItem('jurnalSiswa_settings', JSON.stringify(settings));
      localStorage.setItem('jurnalSiswa_journals', JSON.stringify(journalEntries));
      localStorage.setItem('jurnalSiswa_announcement', JSON.stringify(announcement));
    } catch (error) {
        console.error("Error saving data to localStorage", error);
    }
  }, [allUsers, activities, settings, journalEntries, announcement]);

  // Effect for auto-expiring teacher messages
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const sixtyMinutes = 60 * 60 * 1000;
      setTeacherMessages(prevMessages => 
        prevMessages.filter(msg => now - msg.timestamp < sixtyMinutes)
      );
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  // --- HANDLERS ---
  const addNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
  };

  const removeNotification = (id: number) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleSplashFinished = () => setAppState('login');

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setAppState('dashboard');
  };
  
  const handleLogout = () => {
    setCurrentUser(null);
    setAppState('login');
  };

  // Journal Handlers
  const handleSaveJournal = (entry: Omit<JournalEntry, 'id'>) => {
    const entryId = `${entry.studentId}-${entry.date}`;
    const existingEntryIndex = journalEntries.findIndex(je => je.id === entryId);
    
    if (existingEntryIndex > -1) {
      // Update existing entry
      setJournalEntries(prev => prev.map(je => je.id === entryId ? { ...je, ...entry, id: entryId } : je));
    } else {
      // Add new entry
      setJournalEntries(prev => [...prev, { ...entry, id: entryId }]);
    }
  };

  const handleDeleteJournal = (entryId: string) => {
    setJournalEntries(prev => prev.filter(je => je.id !== entryId));
  };
  
  const handleUpdateTeacherNote = (journalEntryId: string, note: string) => {
    setJournalEntries(prev => 
      prev.map(je => 
        je.id === journalEntryId ? { ...je, teacherNote: note } : je
      )
    );
  };

  // Admin Handlers
  const handleUpdateUser = (updatedUser: User) => {
    setAllUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    if (currentUser && currentUser.id === updatedUser.id) {
        setCurrentUser(updatedUser);
    }
  };

  const handleAddUser = (newUser: User) => {
      setAllUsers(prev => [...prev, newUser]);
  };

  const handleDeleteUser = (userId: string) => {
    setAllUsers(prev => prev.filter(u => u.id !== userId));
  };
  
  const handleUpdateActivities = (newActivities: Activity[]) => {
      setActivities(newActivities);
  };

  const handleUpdateSettings = (newSettings: typeof settings) => {
      setSettings(newSettings);
  };

  // Teacher Handlers
  const handleSendMessageFromTeacher = (studentId: string, text: string, teacherName: string) => {
    const newMessage: TeacherMessage = {
      id: `msg-${Date.now()}`,
      studentId,
      teacherName,
      text,
      timestamp: Date.now(),
      isNew: true,
    };
    setTeacherMessages(prev => [...prev, newMessage]);
  };
  
  // Student Handlers
  const handleDismissMessage = (messageId: string) => {
    setTeacherMessages(prev => prev.filter(msg => msg.id !== messageId));
  };

  const handleMarkMessageAsSeen = (messageId: string) => {
    setTeacherMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, isNew: false } : msg
    ));
  };

  // --- RENDER LOGIC ---
  const renderDashboard = () => {
    if (!currentUser) return <LoginPanel onLogin={handleLogin} allUsers={allUsers} />;
    
    const messagesForStudent = teacherMessages.filter(msg => msg.studentId === currentUser.id);
    const journalsForStudent = journalEntries.filter(je => je.studentId === currentUser.id);

    switch (currentUser.role) {
      case RoleEnum.Siswa:
        return <StudentDashboard 
                  user={currentUser} 
                  onLogout={handleLogout} 
                  announcement={announcement} 
                  messages={messagesForStudent}
                  onDismissMessage={handleDismissMessage}
                  onMarkMessageAsSeen={handleMarkMessageAsSeen}
                  addNotification={addNotification}
                  activities={activities}
                  attendanceLimit={settings.attendanceLimit}
                  studentJournalEntries={journalsForStudent}
                  onSaveJournal={handleSaveJournal}
                  onDeleteJournal={handleDeleteJournal}
                />;
      case RoleEnum.Guru:
        return <TeacherDashboard 
                  user={currentUser} 
                  onLogout={handleLogout}
                  onSendMessage={handleSendMessageFromTeacher}
                  addNotification={addNotification}
                  allStudents={allUsers.filter(u => u.role === RoleEnum.Siswa)}
                  allJournalEntries={journalEntries}
                  onUpdateTeacherNote={handleUpdateTeacherNote}
                />;
      case RoleEnum.Admin:
        return <AdminDashboard 
                  user={currentUser} 
                  onLogout={handleLogout} 
                  announcement={announcement}
                  onUpdateAnnouncement={setAnnouncement}
                  addNotification={addNotification}
                  allUsers={allUsers}
                  onUpdateUser={handleUpdateUser}
                  onAddUser={handleAddUser}
                  onDeleteUser={handleDeleteUser}
                  activities={activities}
                  onUpdateActivities={handleUpdateActivities}
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
               />;
      default:
        return <LoginPanel onLogin={handleLogin} allUsers={allUsers} />;
    }
  };

  return (
    <div className="antialiased">
       <div className="fixed top-4 right-4 z-[100] space-y-3 w-full max-w-sm">
          {notifications.map(n => (
              <NotificationToast 
                  key={n.id} 
                  notification={n} 
                  onClose={removeNotification} 
              />
          ))}
      </div>
      {appState === 'splash' && <SplashScreen onFinished={handleSplashFinished} />}
      {appState === 'login' && <LoginPanel onLogin={handleLogin} allUsers={allUsers} />}
      {appState === 'dashboard' && renderDashboard()}
    </div>
  );
};

export default App;