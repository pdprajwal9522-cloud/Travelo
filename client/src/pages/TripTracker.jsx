import React, { useState } from 'react';
import {
  Fuel,
  Bike,
  Car,
  Plus,
  Trash2,
  Route,
  MapPin,
  Calculator,
  RotateCcw,
  Sparkles,
  Navigation,
} from 'lucide-react';

// Geocode any Karnataka town/village using Nominatim
async function geocodePlace(placeName) {
  const normalized = placeName
    .trim()
    .replace(/murdeswara|murudeshwara/i, 'Murdeshwar')
    .replace(/magaluru|mangalore/i, 'Mangaluru');

  const url = `https://nominatim.openstreetmap.org/search?format=json&accept-language=en&q=${encodeURIComponent(
    normalized + ', Karnataka, India'
  )}&limit=1`;

  const res = await fetch(url);
  const data = await res.json();
  if (data && data.length > 0) {
    return {
      name: data[0].display_name.split(',')[0],
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
  }
  return null;
}

// Haversine fallback if OSRM road server is temporarily unreachable
function haversineRoadEstimate(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.25;
}

function TripTracker() {
  // Route Stops State (e.g., Kumta -> Mirjan -> Ankola)
  const [stops, setStops] = useState(['Kumta', 'Mirjan', 'Ankola']);
  const [isRoundTrip, setIsRoundTrip] = useState(false);
  const [routeLegs, setRouteLegs] = useState([]); // [{ from, to, distanceKm, durationMins }]
  const [calculatingRoute, setCalculatingRoute] = useState(false);
  const [routeError, setRouteError] = useState('');

  // Vehicle & Fuel Parameters (November 2026 Karnataka Average Rates)
  const [vehicleType, setVehicleType] = useState('bike'); // 'bike' | 'car'
  const [fuelType, setFuelType] = useState('petrol'); // 'petrol' | 'diesel'
  const [distanceKm, setDistanceKm] = useState(50);
  const [mileage, setMileage] = useState(45);
  const [fuelPrice, setFuelPrice] = useState(111.01);

  const handleVehicleChange = (type) => {
    setVehicleType(type);
    if (type === 'bike') {
      setFuelType('petrol');
      setFuelPrice(111.01);
      setMileage(45);
    } else {
      setMileage(18);
    }
  };

  const handleFuelTypeChange = (type) => {
    setFuelType(type);
    setFuelPrice(type === 'petrol' ? 111.01 : 99.21);
  };

  const handleStopChange = (index, value) => {
    const updated = [...stops];
    updated[index] = value;
    setStops(updated);
  };

  const addStop = () => {
    setStops([...stops, '']);
  };

  const removeStop = (index) => {
    if (stops.length <= 2) return;
    setStops(stops.filter((_, i) => i !== index));
  };

  // Calculate actual road distance between every consecutive stop
  const handleCalculateRouteDistance = async (e) => {
    e.preventDefault();
    setRouteError('');
    const validNames = stops.map((s) => s.trim()).filter(Boolean);

    if (validNames.length < 2) {
      setRouteError('Please enter at least a Starting Point and one Destination.');
      return;
    }

    setCalculatingRoute(true);
    setRouteLegs([]);

    try {
      // 1. Geocode all entered stops
      const resolved = [];
      for (const name of validNames) {
        const geo = await geocodePlace(name);
        if (!geo) {
          setRouteError(`Could not locate "${name}" in Karnataka. Please check the spelling.`);
          setCalculatingRoute(false);
          return;
        }
        resolved.push(geo);
      }

      // Include return leg back to starting point if Round Trip is toggled on
      const fullSequence = isRoundTrip
        ? [...resolved, { ...resolved[0], name: `${resolved[0].name} (Return)` }]
        : resolved;

      // 2. Fetch real road distance for each leg via OSRM
      const legs = [];
      let totalKm = 0;

      for (let i = 0; i < fullSequence.length - 1; i++) {
        const p1 = fullSequence[i];
        const p2 = fullSequence[i + 1];

        let legKm = 0;
        let legMins = 0;

        try {
          const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${p1.lng},${p1.lat};${p2.lng},${p2.lat}?overview=false`;
          const res = await fetch(osrmUrl);
          const data = await res.json();

          if (data.routes && data.routes.length > 0) {
            legKm = data.routes[0].distance / 1000;
            legMins = Math.round(data.routes[0].duration / 60);
          } else {
            legKm = haversineRoadEstimate(p1.lat, p1.lng, p2.lat, p2.lng);
            legMins = Math.round(legKm * 1.3);
          }
        } catch {
          legKm = haversineRoadEstimate(p1.lat, p1.lng, p2.lat, p2.lng);
          legMins = Math.round(legKm * 1.3);
        }

        totalKm += legKm;
        legs.push({
          from: p1.name,
          to: p2.name,
          distanceKm: Number(legKm.toFixed(1)),
          durationMins: legMins,
        });
      }

      setRouteLegs(legs);
      setDistanceKm(Number(totalKm.toFixed(1)));
    } catch {
      setRouteError('Network error while calculating road distances.');
    } finally {
      setCalculatingRoute(false);
    }
  };

  // Live Fuel & Cost Calculation
  const safeMileage = mileage > 0 ? mileage : 1;
  const fuelNeeded = distanceKm / safeMileage;
  const totalTripCost = fuelNeeded * fuelPrice;
  const costPerKm = totalTripCost / (distanceKm > 0 ? distanceKm : 1);

  return (
    <div className="min-h-[calc(100vh-61px)] w-full overflow-y-auto bg-slate-950 text-white p-6 pb-24 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Page Header */}
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
            <Navigation className="w-3.5 h-3.5" /> Vehicle Trip & Fuel Planner
          </span>
          <h1 className="text-3xl font-black text-white">
            Route Distance & Fuel Cost Calculator
          </h1>
          <p className="text-xs text-slate-400 max-w-xl mx-auto">
            Add your starting place and stops across Karnataka to calculate actual road kilometers leg-by-leg and estimate your exact fuel budget.
          </p>
        </div>

        {/* STEP 1: MULTI-STOP ROUTE DISTANCE CALCULATOR */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h2 className="font-bold text-sm text-amber-400 flex items-center gap-2">
              <Route className="w-4 h-4" />
              <span>1. Plan Route Stops (Auto-Calculates Road Kilometers)</span>
            </h2>
            <span className="text-[11px] text-slate-400">
              e.g. Kumta → Mirjan → Ankola or Kumta → Mangaluru
            </span>
          </div>

          <form onSubmit={handleCalculateRouteDistance} className="space-y-3">
            <div className="space-y-2.5">
              {stops.map((stop, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                      idx === 0
                        ? 'bg-blue-600 text-white'
                        : idx === stops.length - 1
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {idx === 0 ? 'S' : idx}
                  </span>

                  <input
                    type="text"
                    placeholder={
                      idx === 0
                        ? 'Starting Point (e.g. Kumta)'
                        : `Stop #${idx} (e.g. ${idx === 1 ? 'Mirjan' : 'Ankola'})`
                    }
                    value={stop}
                    onChange={(e) => handleStopChange(idx, e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />

                  {stops.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeStop(idx)}
                      className="p-2 text-slate-400 hover:text-rose-400 bg-slate-950 border border-slate-800 rounded-xl transition"
                      title="Remove stop"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Add Stop & Round Trip Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={addStop}
                className="bg-slate-800 hover:bg-slate-700 text-amber-400 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Another Stop
              </button>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-950 border border-slate-800 px-3.5 py-2 rounded-xl">
                <input
                  type="checkbox"
                  checked={isRoundTrip}
                  onChange={(e) => setIsRoundTrip(e.target.checked)}
                  className="accent-amber-500 w-4 h-4"
                />
                <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                <span>Include Return Trip to Start</span>
              </label>
            </div>

            {routeError && (
              <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-800/60 px-3 py-2 rounded-xl">
                {routeError}
              </p>
            )}

            <button
              type="submit"
              disabled={calculatingRoute}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-lg disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {calculatingRoute
                  ? 'Calculating Exact Road Distances...'
                  : 'Calculate Exact Distance & Total Cost'}
              </span>
            </button>
          </form>

          {/* Leg-by-Leg Distance Breakdown */}
          {routeLegs.length > 0 && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-400 pb-1 border-b border-slate-800">
                <span>Leg-by-Leg Road Breakdown</span>
                <span>Total: {distanceKm} km</span>
              </div>

              <div className="space-y-2">
                {routeLegs.map((leg, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between bg-slate-900/90 border border-slate-800/80 px-3.5 py-2.5 rounded-xl text-xs"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="font-semibold text-slate-200 truncate">
                        {leg.from} <span className="text-slate-500 mx-1">→</span> {leg.to}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 ml-2">
                      <span className="text-[11px] text-slate-400">~{leg.durationMins} mins</span>
                      <span className="bg-amber-500/15 text-amber-300 border border-amber-500/30 font-extrabold px-2.5 py-0.5 rounded-lg">
                        {leg.distanceKm} km
                      </span>
                      <span className="text-emerald-400 font-bold text-[11px]">
                        ₹{((leg.distanceKm / safeMileage) * fuelPrice).toFixed(0)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* STEP 2: VEHICLE & FUEL COST PARAMETERS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="font-bold text-sm text-amber-400 flex items-center gap-2">
              <Calculator className="w-4 h-4" />
              <span>2. Vehicle & Fuel Parameters</span>
            </h2>
            <span className="text-[11px] text-slate-400">Karnataka Rates (Nov 2026)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Vehicle Type */}
            <div>
              <label className="text-slate-400 uppercase font-bold text-[10px] block mb-1.5">
                Vehicle Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleVehicleChange('bike')}
                  className={`py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition ${
                    vehicleType === 'bike'
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <Bike className="w-4 h-4" /> Bike / Scooter
                </button>
                <button
                  type="button"
                  onClick={() => handleVehicleChange('car')}
                  className={`py-2.5 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition ${
                    vehicleType === 'car'
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <Car className="w-4 h-4" /> Car / SUV
                </button>
              </div>
            </div>

            {/* Fuel Type */}
            <div>
              <label className="text-slate-400 uppercase font-bold text-[10px] block mb-1.5">
                Fuel Type
              </label>
              <select
                value={fuelType}
                onChange={(e) => handleFuelTypeChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-semibold focus:outline-none focus:border-amber-500"
              >
                <option value="petrol">Petrol (₹111.01 / L)</option>
                <option value="diesel" disabled={vehicleType === 'bike'}>
                  Diesel (₹99.21 / L)
                </option>
              </select>
            </div>

            {/* Total Planned Distance */}
            <div>
              <label className="text-slate-400 uppercase font-bold text-[10px] block mb-1.5">
                Total Distance (KM)
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Mileage */}
            <div>
              <label className="text-slate-400 uppercase font-bold text-[10px] block mb-1.5">
                Vehicle Mileage (KM / L)
              </label>
              <input
                type="number"
                min="1"
                step="0.5"
                value={mileage}
                onChange={(e) => setMileage(parseFloat(e.target.value) || 1)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Fuel Price */}
            <div className="sm:col-span-2">
              <label className="text-slate-400 uppercase font-bold text-[10px] block mb-1.5">
                Fuel Price (₹ per Litre)
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={fuelPrice}
                onChange={(e) => setFuelPrice(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Summary Output Banner */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Total Distance
              </p>
              <p className="text-2xl font-black text-sky-400 mt-1">{distanceKm} km</p>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Fuel Needed
              </p>
              <p className="text-2xl font-black text-amber-400 mt-1">
                {fuelNeeded.toFixed(2)} Litres
              </p>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                Estimated Total Trip Cost
              </p>
              <p className="text-2xl font-black text-emerald-400 mt-1">
                ₹{totalTripCost.toFixed(2)}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                (~₹{costPerKm.toFixed(2)} / km)
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default TripTracker;