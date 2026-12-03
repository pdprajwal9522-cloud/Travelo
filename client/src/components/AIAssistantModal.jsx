import React, { useState } from 'react';
import API from '../api';
import { Sparkles, Wrench, Compass, X, Loader2, AlertCircle } from 'lucide-react';

function AIAssistantModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('advisor'); // 'advisor' | 'mechanic'
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Trip Advisor Form
  const [tripForm, setTripForm] = useState({
    startingPoint: 'Kumta',
    destination: 'Gokarna',
    budget: '1500',
    vehicleType: 'Bike',
  });

  // Mechanic Diagnostician Form
  const [mechanicForm, setMechanicForm] = useState({
    vehicleType: 'Bike / Scooter',
    issueDescription: '',
    currentPlace: 'Near Mirjan Fort',
  });

  if (!isOpen) return null;

  const handleTripSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult('');
    setErrorMessage('');

    try {
      const res = await API.post('/ai/suggest-trip', tripForm);
      if (res.data && res.data.advice) {
        setResult(res.data.advice);
      } else {
        setErrorMessage('Received an empty response from the AI service.');
      }
    } catch (err) {
      const serverMsg = err.response?.data?.message || err.message || 'Unable to connect to AI server.';
      setErrorMessage(`Error: ${serverMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleMechanicSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult('');
    setErrorMessage('');

    try {
      const res = await API.post('/ai/diagnose-vehicle', mechanicForm);
      if (res.data && res.data.diagnosis) {
        setResult(res.data.diagnosis);
      } else {
        setErrorMessage('Received an empty diagnosis from the AI service.');
      }
    } catch (err) {
      const serverMsg = err.response?.data?.message || err.message || 'Unable to connect to AI server.';
      setErrorMessage(`Error: ${serverMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/60">
          <div className="flex items-center space-x-2">
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-1.5 rounded-lg text-slate-950">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Travelo AI Co-Pilot</h3>
              <p className="text-[11px] text-slate-400">Smart Route Optimization & Instant Vehicle Diagnosis</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-900/80 p-1.5 gap-2">
          <button
            onClick={() => { setActiveTab('advisor'); setResult(''); setErrorMessage(''); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
              activeTab === 'advisor'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Smart Route & Budget Advisor</span>
          </button>

          <button
            onClick={() => { setActiveTab('mechanic'); setResult(''); setErrorMessage(''); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition ${
              activeTab === 'mechanic'
                ? 'bg-amber-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>AI Vehicle Doctor / Trouble Detector</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {activeTab === 'advisor' ? (
            <form onSubmit={handleTripSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Starting Location</label>
                  <input
                    type="text"
                    required
                    value={tripForm.startingPoint}
                    onChange={(e) => setTripForm({ ...tripForm, startingPoint: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 p-2 rounded-xl text-white focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Destination</label>
                  <input
                    type="text"
                    required
                    value={tripForm.destination}
                    onChange={(e) => setTripForm({ ...tripForm, destination: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 p-2 rounded-xl text-white focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Budget (₹)</label>
                  <input
                    type="number"
                    value={tripForm.budget}
                    onChange={(e) => setTripForm({ ...tripForm, budget: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 p-2 rounded-xl text-white focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Vehicle Type</label>
                  <select
                    value={tripForm.vehicleType}
                    onChange={(e) => setTripForm({ ...tripForm, vehicleType: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 p-2 rounded-xl text-white focus:outline-none focus:border-amber-500 transition"
                  >
                    <option value="Bike">Motorcycle / Scooter</option>
                    <option value="Car">Petrol / Diesel Car</option>
                    <option value="EV">Electric Vehicle (EV)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-xl transition flex items-center justify-center space-x-1.5 shadow disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Consulting Gemini AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Optimize Route & Reduce Cost</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleMechanicSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Vehicle Type</label>
                  <select
                    value={mechanicForm.vehicleType}
                    onChange={(e) => setMechanicForm({ ...mechanicForm, vehicleType: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 p-2 rounded-xl text-white focus:outline-none focus:border-amber-500 transition"
                  >
                    <option value="Bike / Scooter">Bike / Scooter</option>
                    <option value="Hatchback / Sedan">Hatchback / Sedan</option>
                    <option value="SUV / 4x4">SUV / 4x4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Current Place / Highway</label>
                  <input
                    type="text"
                    value={mechanicForm.currentPlace}
                    onChange={(e) => setMechanicForm({ ...mechanicForm, currentPlace: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 p-2 rounded-xl text-white focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Describe the Problem Faced by Vehicle</label>
                <textarea
                  rows="3"
                  required
                  placeholder="e.g., Engine sputtering when accelerating, sudden loss of braking power, white smoke from silencer..."
                  value={mechanicForm.issueDescription}
                  onChange={(e) => setMechanicForm({ ...mechanicForm, issueDescription: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-xl text-white focus:outline-none focus:border-amber-500 transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-xl transition flex items-center justify-center space-x-1.5 shadow disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Diagnosing issue...</span>
                  </>
                ) : (
                  <>
                    <Wrench className="w-4 h-4" />
                    <span>Diagnose Problem & Get Roadside Advice</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Error Display */}
          {errorMessage && (
            <div className="bg-rose-950/80 border border-rose-800/80 rounded-2xl p-3.5 flex items-start space-x-2.5 text-rose-200 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-xs block">Request Failed</span>
                <span className="text-[11px] text-rose-300 block">{errorMessage}</span>
              </div>
            </div>
          )}

          {/* AI Output Stream Box */}
          {result && (
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2 mt-4 animate-in fade-in duration-300 shadow-inner">
              <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>AI Recommendation</span>
              </div>
              <div className="text-slate-300 leading-relaxed whitespace-pre-line text-[12px] font-sans">
                {result}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AIAssistantModal;