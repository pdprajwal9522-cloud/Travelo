import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import MapTracker from './pages/MapTracker';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');

  return (
    <Router>
      <Routes>
        {/* Default route redirects to map if logged in, or login if not */}
        <Route
          path="/"
          element={<Navigate to={token ? "/map" : "/login"} replace />}
        />
        <Route
          path="/login"
          element={token ? <Navigate to="/map" replace /> : <Login setToken={setToken} />}
        />
        <Route
          path="/register"
          element={token ? <Navigate to="/map" replace /> : <Register setToken={setToken} />}
        />
        <Route
          path="/map"
          element={<MapTracker token={token} setToken={setToken} />}
        />
      </Routes>
    </Router>
  );
}

export default App;