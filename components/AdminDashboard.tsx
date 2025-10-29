import React, { useState, useEffect, useMemo, useRef } from 'react';
import type { User, Activity } from '../types';
import { Role } from '../types';
import IdentityPanel from './IdentityPanel';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Type definition for adding a new user which may or may not have a profile picture from the uploader
type NewUserData = Omit<User, 'id' | 'profilePicture'> & { id: string, profilePicture?: string };

const ITEMS_PER_PAGE = 3;

const SummaryCard: React.FC<{ icon: React.ReactNode; title: string; value: number | string; color: string }> = ({ icon, title, value, color }) => (
    <div className={`bg-white p-4 rounded-xl shadow-md flex items-center gap-4 border-l-4 ${color}`}>
        <div className="p-3 bg-gray-100 rounded-full">{icon}</div>
        <div>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
            <p className="text-sm font-medium text-gray-500">{title}</p>
        </div>
    </div>
);

interface AdminDashboardProps {
  user: User;
  onLogout: () => void;
  announcement: string;
  onUpdateAnnouncement: (text: string) => void;
  addNotification: (message: string, type: 'success' | 'error' | 'info') => void;
  allUsers: User[];
  onUpdateUser: (user: User) => void;
  onAddUser: (user: User) => void;
  onDeleteUser: (userId: string) => void;
  activities: Activity[];
  onUpdateActivities: (activities: Activity[]) => void;
  settings: { attendanceLimit: string };
  onUpdateSettings: (settings: { attendanceLimit: string }) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = (props) => {
  const {
    user, onLogout, announcement, onUpdateAnnouncement, addNotification,
    allUsers, onUpdateUser, onAddUser, onDeleteUser,
    activities, onUpdateActivities,
    settings, onUpdateSettings
  } = props;

  // --- LOCAL UI STATE ---
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingPasswordFor, setEditingPasswordFor] = useState<User | null>(null);
  const [confirmingDeleteUserId, setConfirmingDeleteUserId] = useState<string | null>(null);
  const [userFilter, setUserFilter] = useState<'Semua' | Role>('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- SETTINGS & ACTIVITIES STATE ---
  const [attendanceLimit, setAttendanceLimit] = useState(settings.attendanceLimit);
  const [notificationMsg, setNotificationMsg] = useState('Halo [Nama Orang Tua], Ananda [Nama Siswa] telah melakukan absensi pada pukul [Waktu].');
  const [localActivities, setLocalActivities] = useState<Activity[]>(activities);
  const [newActivity, setNewActivity] = useState('');
  const [announcementInput, setAnnouncementInput] = useState(announcement);

  useEffect(() => {
    setAnnouncementInput(announcement);
    setLocalActivities(activities);
    setAttendanceLimit(settings.attendanceLimit);
  }, [announcement, activities, settings]);

    // Derived State
    const userCounts = useMemo(() => {
        return allUsers.reduce((acc, u) => {
            acc[u.role] = (acc[u.role] || 0) + 1;
            return acc;
        }, {} as Record<Role, number>);
    }, [allUsers]);

    const filteredUsers = useMemo(() => {
        if (userFilter === 'Semua') return allUsers;
        return allUsers.filter(u => u.role === userFilter);
    }, [allUsers, userFilter]);

    const paginatedUsers = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredUsers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredUsers, currentPage]);

    const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE);

    useEffect(() => {
        setCurrentPage(1);
    }, [userFilter]);

    // --- HANDLERS ---
    const handlePrevPage = () => {
        setCurrentPage(prev => Math.max(prev - 1, 1));
    };
    
    const handleNextPage = () => {
        setCurrentPage(prev => Math.min(prev + 1, totalPages));
    };

    const handleOpenUserModal = (user: User | null = null) => {
        setEditingUser(user);
        setIsUserModalOpen(true);
    };

    const handleCloseUserModal = () => {
        setIsUserModalOpen(false);
        setEditingUser(null);
    };

    const handleSaveSettings = () => {
        onUpdateAnnouncement(announcementInput);
        onUpdateActivities(localActivities);
        onUpdateSettings({ attendanceLimit });
        addNotification('Pengaturan sistem berhasil diperbarui.', 'success');
    };

    const handleAddActivity = () => {
        if (newActivity.trim() && !localActivities.some(a => a.name === newActivity.trim())) {
            const newId = localActivities.length > 0 ? Math.max(...localActivities.map(a => a.id)) + 1 : 1;
            setLocalActivities([...localActivities, { id: newId, name: newActivity.trim() }]);
            setNewActivity('');
        }
    };

    const handleRemoveActivity = (id: number) => {
        setLocalActivities(localActivities.filter(a => a.id !== id));
    };

    const handlePasswordUpdate = (userId: string, newPass: string) => {
        const userToUpdate = allUsers.find(u => u.id === userId);
        if (userToUpdate) {
            onUpdateUser({ ...userToUpdate, password: newPass });
            addNotification(`Password untuk ${userToUpdate.name} berhasil diperbarui.`, 'success');
            setEditingPasswordFor(null);
        }
    };
    
    const handleDownloadPdf = () => {
        if (filteredUsers.length === 0) {
            addNotification('Tidak ada data pengguna untuk diunduh.', 'info');
            return;
        }
        addNotification('Membuat file PDF...', 'info');
        try {
            const doc = new jsPDF();
            doc.setFontSize(18);
            doc.text('Laporan Data Pengguna', 14, 22);
            doc.setFontSize(11);
            doc.setTextColor(100);
            doc.text(`Filter: ${userFilter}`, 14, 30);

            const head = [['ID Pengguna', 'Nama', 'Peran', 'Detail']];
            const body = filteredUsers.map(u => [u.id, u.name, u.role, u.details]);

            autoTable(doc, { startY: 35, head, body, theme: 'grid' });
            doc.save(`laporan_pengguna_${userFilter.toLowerCase()}.pdf`);
            addNotification('File PDF berhasil diunduh.', 'success');
        } catch (error) {
            console.error("Gagal membuat PDF:", error);
            addNotification('Gagal membuat file PDF.', 'error');
        }
    };
    
    const handleDownloadSpreadsheet = () => {
        if (filteredUsers.length === 0) {
            addNotification('Tidak ada data pengguna untuk diekspor.', 'info');
            return;
        }
        const headers = ['ID Pengguna', 'Nama', 'Peran', 'Detail'];
        const csvContent = [
            headers.join(','),
            ...filteredUsers.map(u => 
                [u.id, `"${u.name}"`, u.role, `"${u.details}"`].join(',')
            )
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `laporan_pengguna_${userFilter.toLowerCase()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        addNotification('Laporan Spreadsheet berhasil diunduh.', 'success');
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <IdentityPanel user={user} onLogout={onLogout} />
            <main className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <SummaryCard icon={<span>👩‍🎓</span>} title="Total Siswa" value={userCounts.Siswa || 0} color="border-blue-500" />
                    <SummaryCard icon={<span>👨‍🏫</span>} title="Total Guru" value={userCounts.Guru || 0} color="border-green-500" />
                    <SummaryCard icon={<span>🧑‍💻</span>} title="Total Admin" value={userCounts.Admin || 0} color="border-orange-500" />
                </div>
                
                {/* User Management */}
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="text-xl font-bold text-gray-800">Manajemen Pengguna</h4>
                        <div className="flex items-center gap-2">
                             <button onClick={handleDownloadPdf} title="Unduh PDF" className="p-2 rounded-full text-gray-500 hover:bg-red-100 hover:text-red-600 transition">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm5 1a1 1 0 00-1 1v1a1 1 0 001 1h2a1 1 0 001-1V6a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                            </button>
                             <button onClick={handleDownloadSpreadsheet} title="Unduh Spreadsheet" className="p-2 rounded-full text-gray-500 hover:bg-green-100 hover:text-green-600 transition">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm2 1v2h12V6H4zm0 3v2h2V9H4zm3 0v2h2V9H7zm3 0v2h2V9h-2zm3 0v2h4V9h-4z" /></svg>
                            </button>
                            <button onClick={() => handleOpenUserModal()} className="bg-blue-500 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-600 transition flex items-center gap-2">
                                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
                                Tambah Pengguna
                            </button>
                        </div>
                    </div>
                    {/* Filter */}
                    <div className="mb-4">
                        <select value={userFilter} onChange={e => setUserFilter(e.target.value as any)} className="p-2 border rounded-md bg-gray-50">
                            <option value="Semua">Semua Peran</option>
                            <option value={Role.Siswa}>Siswa</option>
                            <option value={Role.Guru}>Guru</option>
                            <option value={Role.Admin}>Admin</option>
                        </select>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 text-sm text-gray-600 uppercase">
                                <tr>
                                    <th className="p-3">Nama</th>
                                    <th className="p-3">Peran</th>
                                    <th className="p-3">Detail</th>
                                    <th className="p-3 text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {paginatedUsers.map(u => (
                                    <tr key={u.id}>
                                        <td className="p-3 flex items-center gap-3">
                                            <img src={u.profilePicture} alt={u.name} className="w-10 h-10 rounded-full object-cover" />
                                            <div>
                                                <p className="font-semibold">{u.name}</p>
                                                <p className="text-xs text-gray-500">{u.id}</p>
                                            </div>
                                        </td>
                                        <td className="p-3">{u.role}</td>
                                        <td className="p-3">{u.details}</td>
                                        <td className="p-3">
                                            <div className="flex justify-center items-center gap-2">
                                                <button onClick={() => handleOpenUserModal(u)} title="Edit Pengguna" className="p-2 rounded-full text-gray-500 hover:bg-blue-100 hover:text-blue-600">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                                                </button>
                                                <button onClick={() => setEditingPasswordFor(u)} title="Ubah Password" className="p-2 rounded-full text-gray-500 hover:bg-yellow-100 hover:text-yellow-600">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a2 2 0 00-2 2v2H7a2 2 0 00-2 2v8a2 2 0 002 2h6a2 2 0 002-2v-8a2 2 0 00-2-2h-1V4a2 2 0 00-2-2zm-1 4V4a1 1 0 112 0v2H9z" clipRule="evenodd" /></svg>
                                                </button>
                                                <button onClick={() => setConfirmingDeleteUserId(u.id)} title="Hapus Pengguna" className="p-2 rounded-full text-gray-500 hover:bg-red-100 hover:text-red-600">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {/* Pagination */}
                     {totalPages > 1 && (
                        <div className="mt-4 flex justify-between items-center text-sm">
                            <button onClick={handlePrevPage} disabled={currentPage === 1} className="px-4 py-2 bg-gray-200 rounded-md disabled:opacity-50">Sebelumnya</button>
                            <span>Halaman {currentPage} dari {totalPages}</span>
                            <button onClick={handleNextPage} disabled={currentPage === totalPages} className="px-4 py-2 bg-gray-200 rounded-md disabled:opacity-50">Selanjutnya</button>
                        </div>
                    )}
                </div>

                {/* System Settings */}
                <div className="bg-white p-6 rounded-xl shadow-md">
                     <h4 className="text-xl font-bold text-gray-800 mb-4">Pengaturan Sistem</h4>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         {/* Left Column */}
                         <div className="space-y-4">
                             <div>
                                 <label className="block text-sm font-medium text-gray-700">Pesan Pengumuman Siswa</label>
                                 <textarea value={announcementInput} onChange={e => setAnnouncementInput(e.target.value)} rows={4} className="mt-1 w-full p-2 border rounded-md" />
                             </div>
                             <div>
                                 <label className="block text-sm font-medium text-gray-700">Batas Waktu Absensi</label>
                                 <input type="time" value={attendanceLimit} onChange={e => setAttendanceLimit(e.target.value)} className="mt-1 w-full p-2 border rounded-md" />
                             </div>
                             <div>
                                 <label className="block text-sm font-medium text-gray-700">Template Notifikasi WhatsApp</label>
                                 <textarea value={notificationMsg} onChange={e => setNotificationMsg(e.target.value)} rows={3} className="mt-1 w-full p-2 border rounded-md bg-gray-50" />
                                 <p className="text-xs text-gray-500 mt-1">Gunakan [Nama Siswa], [Waktu], [Nama Orang Tua] sebagai variabel.</p>
                             </div>
                         </div>
                         {/* Right Column */}
                         <div>
                             <label className="block text-sm font-medium text-gray-700">Daftar Aktivitas Siswa</label>
                             <div className="mt-1 flex gap-2">
                                 <input type="text" value={newActivity} onChange={e => setNewActivity(e.target.value)} placeholder="Aktivitas baru..." className="flex-grow p-2 border rounded-md" />
                                 <button onClick={handleAddActivity} className="bg-green-500 text-white px-4 rounded-md hover:bg-green-600">Tambah</button>
                             </div>
                             <ul className="mt-2 space-y-1 max-h-48 overflow-y-auto border rounded-md p-2">
                                 {localActivities.map(act => (
                                     <li key={act.id} className="flex justify-between items-center p-1 bg-gray-50 rounded">
                                         <span>{act.name}</span>
                                         <button onClick={() => handleRemoveActivity(act.id)} className="text-red-500 hover:text-red-700">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
                                         </button>
                                     </li>
                                 ))}
                             </ul>
                         </div>
                     </div>
                     <div className="mt-6 flex justify-end">
                         <button onClick={handleSaveSettings} className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700">Simpan Perubahan</button>
                     </div>
                </div>

                {/* Modals */}
                {isUserModalOpen && (
                    <UserModal 
                        user={editingUser} 
                        onClose={handleCloseUserModal} 
                        onSave={(userData) => {
                            if (editingUser) {
                                onUpdateUser({ ...editingUser, ...userData });
                                addNotification('Data pengguna berhasil diperbarui.', 'success');
                            } else {
                                onAddUser({ ...userData, id: userData.id || Date.now().toString(), profilePicture: userData.profilePicture || 'https://picsum.photos/seed/newuser/200' });
                                addNotification('Pengguna baru berhasil ditambahkan.', 'success');
                            }
                            handleCloseUserModal();
                        }}
                        allUsers={allUsers}
                    />
                )}
                {editingPasswordFor && (
                    <PasswordModal 
                        user={editingPasswordFor}
                        onClose={() => setEditingPasswordFor(null)}
                        onSave={handlePasswordUpdate}
                    />
                )}
                 {confirmingDeleteUserId && (
                    <DeleteConfirmationModal
                        userName={allUsers.find(u => u.id === confirmingDeleteUserId)?.name || ''}
                        onConfirm={() => {
                            if (confirmingDeleteUserId) {
                                onDeleteUser(confirmingDeleteUserId);
                                addNotification('Pengguna berhasil dihapus.', 'success');
                                setConfirmingDeleteUserId(null);
                            }
                        }}
                        onCancel={() => setConfirmingDeleteUserId(null)}
                    />
                )}
            </main>
        </div>
    );
};

// --- Sub-components (Modals) ---

// User Add/Edit Modal
interface UserModalProps {
    user: User | null;
    onClose: () => void;
    onSave: (user: NewUserData) => void;
    allUsers: User[];
}

const UserModal: React.FC<UserModalProps> = ({ user, onClose, onSave, allUsers }) => {
    const [formData, setFormData] = useState({
        id: user?.id || '',
        name: user?.name || '',
        role: user?.role || Role.Siswa,
        details: user?.details || '',
        class: user?.class || '',
        password: user?.password || '',
    });
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!formData.id || !formData.name || !formData.password || !formData.details) {
            setError('Semua field wajib diisi (kecuali Kelas untuk non-siswa).');
            return;
        }
        if (!user && allUsers.some(u => u.id.toLowerCase() === formData.id.toLowerCase())) {
            setError('ID Pengguna sudah ada.');
            return;
        }

        const dataToSave: NewUserData = { ...formData };
        if (formData.role !== Role.Siswa) {
            delete dataToSave.class;
        }
        
        onSave(dataToSave);
    };
    
    return (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                <h3 className="text-lg font-bold mb-4">{user ? 'Edit Pengguna' : 'Tambah Pengguna'}</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input name="id" value={formData.id} onChange={handleChange} placeholder="ID Pengguna" className="w-full p-2 border rounded" disabled={!!user} />
                    <input name="name" value={formData.name} onChange={handleChange} placeholder="Nama Lengkap" className="w-full p-2 border rounded" />
                    <input name="password" value={formData.password} onChange={handleChange} placeholder="Password" className="w-full p-2 border rounded" />
                    <select name="role" value={formData.role} onChange={handleChange} className="w-full p-2 border rounded">
                        <option value={Role.Siswa}>Siswa</option>
                        <option value={Role.Guru}>Guru</option>
                        <option value={Role.Admin}>Admin</option>
                    </select>
                     <input name="details" value={formData.details} onChange={handleChange} placeholder="Detail (e.g., Guru Matematika)" className="w-full p-2 border rounded" />
                    {formData.role === Role.Siswa && (
                        <input name="class" value={formData.class} onChange={handleChange} placeholder="Kelas (e.g., 9A)" className="w-full p-2 border rounded" />
                    )}
                    {error && <p className="text-red-500 text-sm">{error}</p>}
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={onClose} className="bg-gray-200 py-2 px-4 rounded-lg">Batal</button>
                        <button type="submit" className="bg-blue-500 text-white py-2 px-4 rounded-lg">Simpan</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Password Modal
interface PasswordModalProps {
    user: User;
    onClose: () => void;
    onSave: (userId: string, newPass: string) => void;
}
const PasswordModal: React.FC<PasswordModalProps> = ({ user, onClose, onSave }) => {
    const [password, setPassword] = useState(user.password || '');
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm">
                <h3 className="text-lg font-bold mb-4">Ubah Password untuk {user.name}</h3>
                <div className="relative">
                    <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full p-2 pr-10 border rounded"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 px-3 text-gray-500 hover:text-gray-700" title={showPassword ? 'Sembunyikan' : 'Tampilkan'}>
                       {showPassword ? (
                           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" /><path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A10.025 10.025 0 00.458 10c1.274 4.057 5.022 7 9.542 7 1.126 0 2.206-.24 3.232-.697l-1.552-1.552z" /></svg>
                       ) : (
                           <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" /></svg>
                       )}
                    </button>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                    <button onClick={onClose} className="bg-gray-200 py-2 px-4 rounded-lg">Batal</button>
                    <button onClick={() => onSave(user.id, password)} className="bg-yellow-500 text-white py-2 px-4 rounded-lg">Simpan</button>
                </div>
            </div>
        </div>
    );
};


// Delete Confirmation Modal
interface DeleteConfirmationModalProps {
    userName: string;
    onConfirm: () => void;
    onCancel: () => void;
}
const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({ userName, onConfirm, onCancel }) => (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm text-center">
            <h3 className="text-lg font-bold mb-2">Konfirmasi Hapus</h3>
            <p>Anda yakin ingin menghapus pengguna <span className="font-semibold">{userName}</span>?</p>
            <div className="flex justify-center gap-4 mt-6">
                <button onClick={onCancel} className="bg-gray-200 py-2 px-6 rounded-lg">Batal</button>
                <button onClick={onConfirm} className="bg-red-600 text-white py-2 px-6 rounded-lg">Hapus</button>
            </div>
        </div>
    </div>
);


export default AdminDashboard;