export enum Role {
  Siswa = 'Siswa',
  Guru = 'Guru',
  Admin = 'Admin',
}

export enum Mood {
  Senang = '😀 Senang',
  Tenang = '🙂 Tenang',
  Biasa = '😐 Biasa',
  Sedih = '😔 Sedih',
  Kesal = '😡 Kesal',
}

export interface User {
  id: string;
  name: string;
  role: Role;
  profilePicture: string;
  details: string; // e.g., "Guru Matematika", "Administrator"
  class?: string; // e.g., "9A", only for students
  password?: string;
}

export interface Activity {
  id: number;
  name: string;
}

export interface JournalEntry {
  id: string; // Unique ID, e.g., `${studentId}-${date}`
  studentId: string;
  date: string; // YYYY-MM-DD format
  activity: string;
  time?: string;
  reflection: string;
  mood: Mood;
  photo?: string; // URL to the photo
  attendanceStatus: 'Hadir' | 'Izin' | 'Sakit' | 'Belum Absen';
  attendanceTime?: string;
  attendanceReason?: string;
  teacherNote?: string; // Private note for the teacher
}

export interface TeacherMessage {
  id: string;
  studentId: string;
  teacherName: string;
  text: string;
  timestamp: number;
  isNew?: boolean;
}

export interface AppNotification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}