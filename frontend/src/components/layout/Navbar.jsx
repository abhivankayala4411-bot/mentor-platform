import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { LogOut, User, Bell, Menu, X, Mail, Phone } from 'lucide-react';

export default function Navbar({ user }) {
  const { logout, isStudent, isMentor } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const authLinks = (
    <>
      <Link to="/login" className="btn-outline">Log in</Link>
      <Link to="/register" className="btn-primary">Get started</Link>
    </>
  );

  const userLinks = (
    <>
      <div className="flex items-center gap-4">
        {isStudent && (
          <Link to="/dashboard" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
            Dashboard
          </Link>
        )}
        {isStudent && (
          <Link to="/mentors" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
            Find Mentors
          </Link>
        )}
        {isMentor && (
          <Link to="/dashboard" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
            Dashboard
          </Link>
        )}
        {isMentor && (
          <Link to="/sessions" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
            Sessions
          </Link>
        )}
        <Link to="/profile" className="text-sm font-medium text-gray-600 hover:text-brand-600 transition-colors">
          Profile
        </Link>
        <div className="flex items-center gap-2 pl-4 border-l border-gray-300">
          <div className="flex items-center gap-2 text-sm">
            <User className="w-4 h-4 text-gray-400" />
            <span className="font-medium text-gray-700 capitalize">{user?.name || 'User'}</span>
          </div>
          <button onClick={handleLogout} className="text-sm font-medium text-red-600 hover:text-red-700 transition-colors">
            Log out
          </button>
        </div>
      </div>
    </>
  );

  return (
    <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white font-bold">
              M
            </div>
            <Link to="/" className="font-bold text-xl text-gray-900 tracking-tight">Mentor<span className="text-brand-600">Platform</span></Link>
          </div>

          <div className="hidden md:flex items-center gap-6">
            {!user ? (
              <div className="flex items-center gap-3">{authLinks}</div>
            ) : (
              <div className="flex items-center gap-6">{userLinks}</div>
            )}
          </div>

          <div className="md:hidden flex items-center gap-3">
            {!user ? (
              <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-brand-600">Log in</Link>
            ) : (
              <>
                <button onClick={handleLogout} className="text-sm font-medium text-red-600 hover:text-red-700">Log out</button>
                <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-gray-600 hover:text-gray-900">
                  <Menu className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {user && mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-gray-200">
          <div className="px-4 py-3 space-y-3">
            {isStudent && <Link to="/dashboard" className="block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md">Dashboard</Link>}
            {isStudent && <Link to="/mentors" className="block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md">Find Mentors</Link>}
            {isMentor && <Link to="/dashboard" className="block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md">Dashboard</Link>}
            {isMentor && <Link to="/sessions" className="block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md">Sessions</Link>}
            <Link to="/profile" className="block px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md">Profile</Link>
            <button onClick={handleLogout} className="block w-full text-left px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md">Log out</button>
          </div>
        </div>
      )}
    </nav>
  );
}
