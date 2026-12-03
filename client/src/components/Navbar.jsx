import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin,
  Home,
  Users,
  Map,
  Fuel,
  CarTaxiFront,
  Wrench,
  User,
  LogOut,
  Sparkles,
} from 'lucide-react';
import API from '../api';
import AIAssistantModal from './AIAssistantModal';

function Navbar({ token, setToken }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [showAIModal, setShowAIModal] = useState(false);

  // Live Unread Message Notifications
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastMsg, setToastMsg] = useState(null);
  const lastNotifiedIdRef = useRef(null);

  useEffect(() => {
    if (!token) {
      setUnreadCount(0);
      setToastMsg(null);
      return;
    }

    const checkNotifications = async () => {
      try {
        const res = await API.get('/social/unread-messages');
        setUnreadCount(res.data.totalUnread || 0);

        const latest = res.data.latestMessage;
        if (latest && latest._id !== lastNotifiedIdRef.current) {
          lastNotifiedIdRef.current = latest._id;
          // Only show popup toast if user isn't already viewing /explorers
          if (location.pathname !== '/explorers') {
            setToastMsg(latest);
            setTimeout(() => setToastMsg(null), 5000);
          }
        }
      } catch {
        // Ignore silent polling errors
      }
    };

    checkNotifications();
    const interval = setInterval(checkNotifications, 3500);
    return () => clearInterval(interval);
  }, [token, location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <header className="bg-slate-900 border-b border-amber-500/20 text-white px-6 py-3.5 flex justify-between items-center shadow-xl z-50 sticky top-0 font-sans">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center space-x-2">
          <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-2 rounded-xl text-slate-950 font-bold shadow-md">
            <MapPin className="w-5 h-5 text-slate-950" />
          </div>
          <span className="text-2xl font-black tracking-wider bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
            Travelo
          </span>
        </Link>

        {/* Navigation Links */}
        {token && (
          <nav className="hidden md:flex items-center space-x-6">
            <Link
              to="/"
              className={`flex items-center space-x-1.5 text-xs uppercase tracking-wider font-semibold transition ${
                isActive('/') ? 'text-amber-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>

            <Link
              to="/explorers"
              className={`relative flex items-center space-x-1.5 text-xs uppercase tracking-wider font-semibold transition ${
                isActive('/explorers') ? 'text-amber-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Explorers</span>
              {unreadCount > 0 && (
                <span className="bg-rose-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse leading-none">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/map"
              className={`flex items-center space-x-1.5 text-xs uppercase tracking-wider font-semibold transition ${
                isActive('/map') ? 'text-amber-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Karnataka Map</span>
            </Link>

            <Link
              to="/trip"
              className={`flex items-center space-x-1.5 text-xs uppercase tracking-wider font-semibold transition ${
                isActive('/trip') ? 'text-amber-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Fuel className="w-4 h-4" />
              <span>Trip & Fuel</span>
            </Link>

            <Link
              to="/cabs"
              className={`flex items-center space-x-1.5 text-xs uppercase tracking-wider font-semibold transition ${
                isActive('/cabs') ? 'text-amber-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <CarTaxiFront className="w-4 h-4" />
              <span>Cabs & Autos</span>
            </Link>

            <Link
              to="/garages"
              className={`flex items-center space-x-1.5 text-xs uppercase tracking-wider font-semibold transition ${
                isActive('/garages') ? 'text-amber-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>Garages Near Me</span>
            </Link>

            <Link
              to="/profile"
              className={`flex items-center space-x-1.5 text-xs uppercase tracking-wider font-semibold transition ${
                isActive('/profile') ? 'text-amber-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Profile</span>
            </Link>

            {/* AI Assistant Launch Button */}
            <button
              onClick={() => setShowAIModal(true)}
              className="flex items-center space-x-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-md"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Co-Pilot</span>
            </button>
          </nav>
        )}

        {/* Auth Buttons */}
        <div>
          {token ? (
            <button
              onClick={handleLogout}
              className="flex items-center space-x-1.5 bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-lg text-xs font-bold transition shadow-md"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          ) : (
            <div className="flex space-x-3">
              <Link
                to="/login"
                className="text-slate-300 hover:text-white text-xs font-semibold uppercase px-3 py-2"
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-lg text-xs font-bold transition shadow-md"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Floating Incoming Message Toast Notification */}
      {toastMsg && (
        <Link
          to="/explorers"
          onClick={() => setToastMsg(null)}
          className="fixed bottom-5 right-5 z-[1200] bg-slate-900 border border-amber-500/70 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 max-w-xs hover:bg-slate-800 transition"
        >
          {toastMsg.sender?.profilePhoto ? (
            <img
              src={toastMsg.sender.profilePhoto}
              alt={toastMsg.sender.name}
              className="w-9 h-9 rounded-full object-cover border border-amber-400 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 font-black flex items-center justify-center text-sm shrink-0">
              {toastMsg.sender?.name?.charAt(0).toUpperCase() || 'M'}
            </div>
          )}
          <div className="overflow-hidden">
            <p className="text-[11px] font-bold text-amber-400">
              New message from {toastMsg.sender?.name}
            </p>
            <p className="text-xs text-slate-200 truncate">{toastMsg.text}</p>
          </div>
        </Link>
      )}

      {/* AI Assistant Modal */}
      <AIAssistantModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
    </>
  );
}

export default Navbar;