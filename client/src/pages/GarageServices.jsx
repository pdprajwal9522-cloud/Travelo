import React, { useState, useEffect } from 'react';
import API from '../api';
import { Wrench, Phone, MapPin, ShieldAlert, PlusCircle } from 'lucide-react';

function GarageServices() {
  const [garages, setGarages] = useState([]);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '', ownerPhone: '', serviceType: 'Bike & Scooter', address: '', district: 'Uttara Kannada', lat: 14.42, lng: 74.41, isOpen24Hours: false
  });

  useEffect(() => {
    API.get('/services/garages')
      .then((res) => setGarages(res.data || []))
      .catch((err) => console.error(err));
  }, []);

  const handleRegisterGarage = async (e) => {
    e.preventDefault();
    try {
      await API.post('/services/garages/register', formData);
      alert('Garage Registered Successfully!');
      setShowRegisterModal(false);
      const res = await API.get('/services/garages');
      setGarages(res.data);
    } catch (err) {
      alert('Failed to register garage');
    }
  };

  return (
    <div className="min-h-[calc(100vh-61px)] bg-slate-950 text-white p-6 md:p-10 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <Wrench className="w-8 h-8 text-amber-400" />
              <span>Garages & Vehicle Service Near Me</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">Locate bike repair mechanics, car garages, and emergency towing services.</p>
          </div>

          <button
            onClick={() => setShowRegisterModal(true)}
            className="flex items-center space-x-2 bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Register Garage</span>
          </button>
        </div>

        {/* Registered Garages Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {garages.map((garage) => (
            <div key={garage._id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-white text-base">{garage.name}</h3>
                  <p className="text-xs text-amber-400 font-semibold">{garage.serviceType}</p>
                </div>
                {garage.isOpen24Hours && (
                  <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold px-2 py-0.5 rounded">
                    24/7 Open
                  </span>
                )}
              </div>

              <div className="space-y-1 text-xs text-slate-300">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>{garage.address}, {garage.district}</span>
                </p>
              </div>

              <a
                href={`tel:${garage.ownerPhone}`}
                className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center space-x-2 transition mt-2"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Mechanic ({garage.ownerPhone})</span>
              </a>
            </div>
          ))}
        </div>

        {/* Registration Modal */}
        {showRegisterModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-md w-full space-y-4">
              <h2 className="text-lg font-bold text-white">Register Garage / Service Shop</h2>
              <form onSubmit={handleRegisterGarage} className="space-y-3 text-xs">
                <input type="text" placeholder="Garage Name" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white" />
                <input type="text" placeholder="Phone Number" required value={formData.ownerPhone} onChange={(e) => setFormData({...formData, ownerPhone: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white" />
                <select value={formData.serviceType} onChange={(e) => setFormData({...formData, serviceType: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white">
                  <option value="Bike & Scooter">Bike & Scooter Repair</option>
                  <option value="Car & SUV">Car & SUV Garage</option>
                  <option value="Multi-Vehicle / Towing">Multi-Vehicle & Towing</option>
                </select>
                <input type="text" placeholder="Address (e.g. Near Bus Stand, Kumta)" required value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white" />
                
                <div className="flex space-x-3 pt-2">
                  <button type="submit" className="flex-1 bg-amber-600 text-white font-bold py-2 rounded-lg">Register</button>
                  <button type="button" onClick={() => setShowRegisterModal(false)} className="flex-1 bg-slate-800 text-slate-300 py-2 rounded-lg">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default GarageServices;