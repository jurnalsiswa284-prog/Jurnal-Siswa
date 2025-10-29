import React, { useState } from 'react';
import { Role } from '../types';
import type { User } from '../types';

interface LoginPanelProps {
  onLogin: (user: User) => void;
  allUsers: User[];
}

const RoleButton: React.FC<{ role: Role; icon: string; color: string; isActive: boolean; onClick: (role: Role) => void; }> = ({ role, icon, color, isActive, onClick }) => (
    <button
        onClick={() => onClick(role)}
        className={`transform transition duration-300 hover:scale-105 p-8 rounded-2xl shadow-lg w-full md:w-52 flex flex-col items-center gap-4 ${color} ${isActive ? 'ring-4 ring-offset-2 ring-blue-500' : ''}`}
    >
        <span className="text-5xl">{icon}</span>
        <span className="text-2xl font-bold text-white">{role}</span>
    </button>
);


const LoginPanel: React.FC<LoginPanelProps> = ({ onLogin, allUsers }) => {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const user = allUsers.find(u => u.id.toLowerCase() === username.toLowerCase() && u.password === password);

    if (user && user.role === selectedRole) {
      onLogin(user);
    } else {
      setError('ID Pengguna atau Password salah untuk peran ini.');
    }
  };

  const getLoginPlaceholder = () => {
    switch (selectedRole) {
        case Role.Siswa: return "Masukkan ID Siswa";
        case Role.Guru: return "Masukkan ID Guru";
        case Role.Admin: return "Masukkan ID Admin";
        default: return "ID Pengguna";
    }
  }

  if (!selectedRole) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center bg-gray-50 p-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800">Masuk Sebagai Siapa?</h1>
        </div>
        <div className="flex flex-col md:flex-row gap-8">
          <RoleButton role={Role.Siswa} icon="👩‍🎓" color="bg-blue-400" isActive={selectedRole === Role.Siswa} onClick={setSelectedRole} />
          <RoleButton role={Role.Guru} icon="👨‍🏫" color="bg-green-400" isActive={selectedRole === Role.Guru} onClick={setSelectedRole} />
          <RoleButton role={Role.Admin} icon="🧑‍💻" color="bg-orange-400" isActive={selectedRole === Role.Admin} onClick={setSelectedRole} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-50 p-4">
       <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl">
            <h2 className="text-3xl font-bold text-center text-gray-800 mb-2">Login sebagai {selectedRole}</h2>
            <form onSubmit={handleLogin} className="space-y-4">
                <div>
                    <label className="text-sm font-bold text-gray-600 block">ID Pengguna</label>
                    <input 
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={getLoginPlaceholder()}
                      className="w-full p-3 mt-2 text-gray-700 bg-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400" 
                    />
                </div>
                <div>
                    <label className="text-sm font-bold text-gray-600 block">Password</label>
                    <div className="relative mt-2">
                        <input 
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Masukkan password..."
                          className="w-full p-3 pr-10 text-gray-700 bg-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400" 
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-500 hover:text-blue-500"
                            title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                        >
                            {showPassword ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" /><path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A10.025 10.025 0 00.458 10c1.274 4.057 5.022 7 9.542 7 1.126 0 2.206-.24 3.232-.697l-1.552-1.552z" /></svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" /></svg>
                            )}
                        </button>
                    </div>
                </div>
                {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                <div>
                    <button type="submit" className="w-full bg-blue-500 text-white font-bold py-3 rounded-lg hover:bg-blue-600 transition">
                        Masuk
                    </button>
                </div>
            </form>
            <div className="mt-6">
                <button 
                    onClick={() => setSelectedRole(null)} 
                    className="w-full bg-gray-100 text-gray-700 font-bold py-3 rounded-lg hover:bg-gray-200 transition"
                >
                    Ganti Peran
                </button>
            </div>
       </div>
    </div>
  );
};

export default LoginPanel;