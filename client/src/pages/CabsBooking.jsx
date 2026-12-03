import React, { useState, useEffect } from 'react';
import API from '../api';
import { CarTaxiFront, Phone, MapPin, UserCheck, PlusCircle } from 'lucide-react';

function CabsBooking() {
  const [drivers, setDrivers] = useState([]);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '', phone: '', vehicleType: 'Auto', vehicleNumber: '',
    operatingDistrict: 'Uttara Kannada', currentLocationName: 'Kumta Stand', lat: 14.42, lng: 74.41, ratePerKm: 15
  });

  useEffect(() => {
    API.get('/services/drivers')
      .then((res) => setDrivers(res.data || []))
      .catch((err) => console.error(err));
  }, []);

  const handleRegisterDriver = async (e) => {
    e.preventDefault();
    try {
      await API.post('/services/drivers/register', formData);
      alert('Driver Registered Successfully!');
      setShowRegisterModal(false);
      const res = await API.get('/services/drivers');
      setDrivers(res.data);
    } catch (err) {
      alert('Failed to register driver');
    }
  };

  return (
    <div className="min-h-[calc(100vh-61px)] bg-slate-950 text-white p-6 md:p-10 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <CarTaxiFront className="w-8 h-8 text-indigo-400" />
              <span>Local Cabs & Auto Network</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1">Book registered drivers or register your own vehicle in Karnataka.</p>
          </div>

          <button
            onClick={() => setShowRegisterModal(true)}
            className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Register as Driver</span>
          </button>
        </div>

        {/* Registered Drivers Feed */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {drivers.map((driver) => (
            <div key={driver._id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-white text-base">{driver.name}</h3>
                  <p className="text-xs text-slate-400">{driver.vehicleNumber}</p>
                </div>
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold px-2.5 py-1 rounded-md">
                  {driver.vehicleType}
                </span>
              </div>

              <div className="space-y-1 text-xs text-slate-300">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>{driver.currentLocationName} ({driver.operatingDistrict})</span>
                </p>
                <p className="text-slate-400 font-medium">Rate: ₹{driver.ratePerKm}/km</p>
              </div>

              <a
                href={`tel:${driver.phone}`}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center space-x-2 transition mt-2"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call & Book ({driver.phone})</span>
              </a>
            </div>
          ))}
        </div>

        {/* Registration Modal */}
        {showRegisterModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-md w-full space-y-4">
              <h2 className="text-lg font-bold text-white">Register as Driver</h2>
              <form onSubmit={handleRegisterDriver} className="space-y-3 text-xs">
                <input type="text" placeholder="Full Name" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white" />
                <input type="text" placeholder="Phone Number" required value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white" />
                <select value={formData.vehicleType} onChange={(e) => setFormData({...formData, vehicleType: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white">
                  <option value="Auto">Auto Rickshaw</option>
                  <option value="Cab / Taxi">Cab / Sedan Taxi</option>
                  <option value="Outstation SUV">Outstation SUV / Jeep</option>
                </select>
                <input type="text" placeholder="Vehicle Number (e.g. KA-47-M-1234)" required value={formData.vehicleNumber} onChange={(e) => setFormData({...formData, vehicleNumber: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white" />
                <input type="text" placeholder="Location Name (e.g. Kumta Circle)" required value={formData.currentLocationName} onChange={(e) => setFormData({...formData, currentLocationName: e.target.value})} className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-lg text-white" />
                
                <div className="flex space-x-3 pt-2">
                  <button type="submit" className="flex-1 bg-indigo-600 text-white font-bold py-2 rounded-lg">Submit</button>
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

export default CabsBooking;