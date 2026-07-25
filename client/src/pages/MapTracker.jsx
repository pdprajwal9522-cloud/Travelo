import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import API from '../api';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function AddMarkerOnClick({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    },
  });
  return null;
}

function MapTracker({ token, setToken }) {
  const [pins, setPins] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    API.get('/travel/pins')
      .then((res) => setPins(res.data.pins))
      .catch((err) => console.error('Error fetching pins:', err));
  }, [token, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    navigate('/login');
  };

  const handleMapClick = async (latlng) => {
    const placeName = prompt('Enter location name:', 'Gokarna Beach');
    if (!placeName) return;

    try {
      const res = await API.post('/travel/pins', {
        placeName,
        lat: latlng.lat,
        lng: latlng.lng,
      });
      setPins(res.data.pins);
    } catch (err) {
      alert('Failed to save pin to server');
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col font-sans">
      <header className="bg-slate-900 text-white px-6 py-3 flex justify-between items-center shadow-lg z-10">
        <div className="flex items-center space-x-2">
          <span className="text-2xl">📍</span>
          <h1 className="text-xl font-bold tracking-wide text-indigo-400">Travel Tracker</h1>
        </div>

        <div className="flex items-center space-x-4">
          <span className="text-sm text-slate-300 font-medium">
            📌 {pins.length} {pins.length === 1 ? 'Pin Saved' : 'Pins Saved'}
          </span>
          <button
            onClick={handleLogout}
            className="bg-rose-600 hover:bg-rose-500 text-white font-medium px-3.5 py-1.5 rounded-md text-sm transition shadow"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex-1 relative z-0">
        <MapContainer center={[14.5479, 74.3188]} zoom={7} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <AddMarkerOnClick onMapClick={handleMapClick} />

          {pins.map((pin) => (
            <Marker key={pin._id} position={[pin.lat, pin.lng]}>
              <Popup className="rounded-lg shadow-md">
                <div className="p-1">
                  <h3 className="font-bold text-slate-800 text-base">{pin.placeName}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Visited: {new Date(pin.dateVisited).toLocaleDateString()}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export default MapTracker;