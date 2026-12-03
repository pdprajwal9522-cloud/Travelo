import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import MapTracker from './pages/MapTracker';
import Profile from './pages/Profile';
import TripTracker from './pages/TripTracker';
import CabsBooking from './pages/CabsBooking';
import GarageServices from './pages/GarageServices';
import Explorers from './pages/Explorers';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');

  return (
    <Router>
      <div className="bg-slate-950 min-h-screen w-full text-white flex flex-col font-sans overflow-x-hidden overflow-y-auto">
        <Navbar token={token} setToken={setToken} />
        <main className="flex-1 w-full">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route
              path="/explorers"
              element={token ? <Explorers /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/login"
              element={token ? <Navigate to="/map" replace /> : <Login setToken={setToken} />}
            />
            <Route
              path="/register"
              element={token ? <Navigate to="/map" replace /> : <Register setToken={setToken} />}
            />
            <Route path="/map" element={<MapTracker token={token} />} />
            <Route
              path="/trip"
              element={token ? <TripTracker /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/cabs"
              element={token ? <CabsBooking /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/garages"
              element={token ? <GarageServices /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/profile"
              element={token ? <Profile /> : <Navigate to="/login" replace />}
            />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;