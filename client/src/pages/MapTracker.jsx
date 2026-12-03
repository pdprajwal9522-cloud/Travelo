import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  Polyline,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import API from '../api';
import {
  Search,
  Navigation,
  Crosshair,
  Layers,
  X,
  MapPin,
  Clock,
  Route,
  LocateFixed,
  Compass,
  Hotel,
  Utensils,
  Sparkles,
  Trash2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Eye,
  Award,
  Phone,
  MessageSquare,
  BookOpen,
} from 'lucide-react';

const ROUTE_COLORS = ['#2563eb', '#f97316', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4'];

const currentLocationIcon = L.divIcon({
  className: 'custom-blue-dot',
  html: `
    <div style="position: relative; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
      <div style="position: absolute; width: 22px; height: 22px; background: rgba(59, 130, 246, 0.35); border-radius: 50%; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
      <div style="width: 14px; height: 14px; background: #2563eb; border: 2.5px solid #ffffff; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.4);"></div>
    </div>
  `,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const destinationPinIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const createStopIcon = (index) => {
  const bg = ROUTE_COLORS[index % ROUTE_COLORS.length];
  return L.divIcon({
    className: 'trip-stop-pin',
    html: `<div style="background:${bg};color:#ffffff;font-weight:900;font-size:12px;width:28px;height:28px;border-radius:50%;border:2.5px solid #ffffff;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.5);">${
      index + 1
    }</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
};

const karnatakaBounds = [[11.5, 74.0], [18.6, 78.6]];

function MapClickSelector({ onSelectSpot }) {
  useMapEvents({
    click(e) {
      onSelectSpot(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function FitRouteBounds({ routeSegments }) {
  const map = useMap();

  useEffect(() => {
    if (!routeSegments || routeSegments.length === 0) return;
    const allCoords = routeSegments.flatMap((seg) => seg.coords);
    if (allCoords.length > 1) {
      const bounds = L.latLngBounds(allCoords);
      map.fitBounds(bounds, { padding: [75, 75], maxZoom: 13 });
    }
  }, [routeSegments, map]);

  return null;
}

function calcDist(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function geocodeKarnatakaPlace(rawQuery) {
  const normalized = rawQuery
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
      fullAddress: data[0].display_name,
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
  }
  return null;
}

function MapTracker() {
  const navigate = useNavigate();
  const mapRef = useRef(null);
  const watchIdRef = useRef(null);
  const destinationRef = useRef(null);
  const unlockedSetRef = useRef(new Set());
  const hasActiveRouteRef = useRef(false);

  const savedLoc = JSON.parse(localStorage.getItem('travelo_my_loc') || 'null');

  const [myLocation, setMyLocation] = useState(savedLoc);
  const [accuracyRadius, setAccuracyRadius] = useState(null);
  const [myAddress, setMyAddress] = useState('Detecting location...');
  const [locationSource, setLocationSource] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [pickMode, setPickMode] = useState(false);

  // Public Explorers & Regional Hub States
  const [publicExplorers, setPublicExplorers] = useState([]);
  const [regionHub, setRegionHub] = useState({ explorersAndGuides: [], cabsAndAutos: [], mechanics: [] });
  const [activeRegionName, setActiveRegionName] = useState('');
  const [hubTab, setHubTab] = useState('explorers');

  // Selected Explorer Profile Modal (Right Panel Click)
  const [selectedExplorer, setSelectedExplorer] = useState(null);

  // Selected Place History & Photo Modal (Left Panel Click)
  const [placeHistoryModal, setPlaceHistoryModal] = useState(null);
  const [loadingPlaceHistory, setLoadingPlaceHistory] = useState(false);

  // Single Search & Destination States
  const [searchQuery, setSearchQuery] = useState('');
  const [destination, setDestination] = useState(null);
  const [showDirections, setShowDirections] = useState(false);
  const [routeSummary, setRouteSummary] = useState(null);
  const [arrivalBanner, setArrivalBanner] = useState('');

  // Colored Route Segments
  const [routeSegments, setRouteSegments] = useState([]);

  // Side Trip Planner States
  const [plannerOpen, setPlannerOpen] = useState(true);
  const [customStartInput, setCustomStartInput] = useState('');
  const [stopsInput, setStopsInput] = useState('');
  const [isRoundTrip, setIsRoundTrip] = useState(true);
  const [plannedStops, setPlannedStops] = useState([]);
  const [tripPlanDetails, setTripPlanDetails] = useState(null);
  const [planningLoading, setPlanningLoading] = useState(false);

  const [mapStyle, setMapStyle] = useState('street');

  useEffect(() => {
    destinationRef.current = destination;
  }, [destination]);

  useEffect(() => {
    hasActiveRouteRef.current = routeSegments.length > 0;
  }, [routeSegments]);

  // Fetch Place History & Photo when user clicks any place on the left planner
  const handleInspectPlaceHistory = async (placeTitle, nearArea = '', fallbackDesc = '') => {
    setLoadingPlaceHistory(true);
    setPlaceHistoryModal({
      title: placeTitle,
      near: nearArea,
      summary: fallbackDesc || 'Loading historical & cultural background...',
      imageUrl: '',
      coords: null,
    });

    try {
      // Clean title (e.g. "Mirjan Fort & Aghanashini Backwaters" -> "Mirjan Fort")
      const primaryTerm = placeTitle.split('&')[0].split('(')[0].trim();

      // 1. Search Wikipedia for exact page title & thumbnail image
      const wikiSearchRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          primaryTerm + ' Karnataka'
        )}&format=json&origin=*`
      );
      const wikiSearchData = await wikiSearchRes.json();
      const topHit = wikiSearchData?.query?.search?.[0]?.title;

      let summaryText = fallbackDesc;
      let imageUrl = '';

      if (topHit) {
        const summaryRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topHit)}`
        );
        const summaryData = await summaryRes.json();
        if (summaryData.extract) summaryText = summaryData.extract;
        if (summaryData.originalimage?.source) {
          imageUrl = summaryData.originalimage.source;
        } else if (summaryData.thumbnail?.source) {
          imageUrl = summaryData.thumbnail.source;
        }
      }

      // 2. Geocode coordinates so user can jump straight to that spot on the map
      const geo = await geocodeKarnatakaPlace(primaryTerm);

      setPlaceHistoryModal({
        title: placeTitle,
        near: nearArea || geo?.fullAddress?.split(',')[1] || 'Karnataka',
        summary:
          summaryText ||
          `${placeTitle} is a notable heritage and travel destination in Karnataka known for its scenic surroundings and local culture.`,
        imageUrl,
        coords: geo ? [geo.lat, geo.lng] : null,
      });
    } catch {
      setPlaceHistoryModal((prev) =>
        prev
          ? {
              ...prev,
              summary:
                fallbackDesc ||
                `${placeTitle} is a popular destination in Karnataka worth exploring on your road trip.`,
            }
          : null
      );
    } finally {
      setLoadingPlaceHistory(false);
    }
  };

  // Fetch colored driving road polylines from OSRM
  const buildColoredRoadSegments = async (pointsList) => {
    const segments = [];
    let totalMeters = 0;
    let totalSeconds = 0;

    for (let i = 0; i < pointsList.length - 1; i++) {
      const p1 = pointsList[i];
      const p2 = pointsList[i + 1];
      const color = ROUTE_COLORS[i % ROUTE_COLORS.length];

      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${p1.lng},${p1.lat};${p2.lng},${p2.lat}?overview=full&geometries=geojson`;
        const res = await fetch(osrmUrl);
        const data = await res.json();

        if (data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
          totalMeters += route.distance;
          totalSeconds += route.duration;

          segments.push({
            coords: latLngs,
            color,
            from: p1.name,
            to: p2.name,
            distanceKm: (route.distance / 1000).toFixed(1),
            durationMins: Math.round(route.duration / 60),
          });
        } else {
          const fallbackKm = calcDist(p1.lat, p1.lng, p2.lat, p2.lng);
          segments.push({
            coords: [
              [p1.lat, p1.lng],
              [p2.lat, p2.lng],
            ],
            color,
            from: p1.name,
            to: p2.name,
            distanceKm: fallbackKm.toFixed(1),
            durationMins: Math.round(fallbackKm * 1.3),
          });
        }
      } catch {
        const fallbackKm = calcDist(p1.lat, p1.lng, p2.lat, p2.lng);
        segments.push({
          coords: [
            [p1.lat, p1.lng],
            [p2.lat, p2.lng],
          ],
          color,
          from: p1.name,
          to: p2.name,
          distanceKm: fallbackKm.toFixed(1),
          durationMins: Math.round(fallbackKm * 1.3),
        });
      }
    }

    setRouteSegments(segments);
    setRouteSummary({
      distanceKm: (totalMeters / 1000).toFixed(1),
      durationMins: Math.round(totalSeconds / 60),
      roadName: 'Karnataka Highway Corridor',
    });
  };

  const checkArrivalAndUnlock = async (userLat, userLng) => {
    const dest = destinationRef.current;
    if (!dest || unlockedSetRef.current.has(dest.name)) return;

    const distKm = calcDist(userLat, userLng, dest.lat, dest.lng);
    if (distKm <= 0.6) {
      try {
        await API.post('/social/verify-arrival', {
          placeName: dest.name,
          targetLat: dest.lat,
          targetLng: dest.lng,
          userLat,
          userLng,
        });
        unlockedSetRef.current.add(dest.name);
        setArrivalBanner(`🎉 Destination Reached! "${dest.name}" added to your Explored Places & Badges.`);
        setTimeout(() => setArrivalBanner(''), 6000);
      } catch (err) {
        console.warn('Arrival verification skipped:', err.response?.data?.message);
      }
    }
  };

  const loadRegionalServices = async (placeName, lat, lng) => {
    setActiveRegionName(placeName);
    try {
      const res = await API.get(
        `/social/region-hub?place=${encodeURIComponent(placeName)}&lat=${lat}&lng=${lng}`
      );
      setRegionHub(res.data);
    } catch (err) {
      console.warn('Regional hub lookup failed');
    }
  };

  const applyLocation = async (lat, lng, sourceText, accuracy = null, saveToStorage = false) => {
    const coords = [lat, lng];
    setMyLocation(coords);
    setAccuracyRadius(accuracy);
    setLocationSource(sourceText);
    setIsLocating(false);

    if (saveToStorage) {
      localStorage.setItem('travelo_my_loc', JSON.stringify(coords));
    }

    if (mapRef.current && !hasActiveRouteRef.current) {
      mapRef.current.flyTo(coords, 14, { animate: true, duration: 1.2 });
    }

    let resolvedPlace = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&accept-language=en&lat=${lat}&lon=${lng}`
      );
      const data = await res.json();
      const area =
        data.address.village ||
        data.address.town ||
        data.address.suburb ||
        data.address.city ||
        'Pinned Spot';
      const district = data.address.state_district || 'Karnataka';
      resolvedPlace = `${area}, ${district}`;
      setMyAddress(resolvedPlace);
    } catch {
      setMyAddress(resolvedPlace);
    }

    await checkArrivalAndUnlock(lat, lng);

    try {
      const syncRes = await API.post('/social/live-location', {
        lat,
        lng,
        placeName: resolvedPlace,
      });
      setPublicExplorers(syncRes.data.visibleUsers || []);
    } catch (err) {
      console.warn('Could not sync live explorers');
    }

    if (!hasActiveRouteRef.current) {
      loadRegionalServices(resolvedPlace, lat, lng);
    }
  };

  const handleLocateMe = () => {
    setIsLocating(true);
    setPickMode(false);
    localStorage.removeItem('travelo_my_loc');

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    if ('geolocation' in navigator) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          const isIspGuess = accuracy > 3000;
          const label = isIspGuess
            ? `Approximate Network Location (±${Math.round(accuracy / 1000)} km)`
            : 'Exact Device GPS';

          applyLocation(latitude, longitude, label, accuracy, false);
        },
        () => {
          setIsLocating(false);
          setLocationSource('GPS blocked by browser');
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    } else {
      setIsLocating(false);
    }
  };

  useEffect(() => {
    if (savedLoc) {
      applyLocation(savedLoc[0], savedLoc[1], 'Pinned Hometown Location', null, true);
    } else {
      handleLocateMe();
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleMapClick = (lat, lng) => {
    if (pickMode) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      setPickMode(false);
      applyLocation(lat, lng, 'Exact Manual Pin', null, true);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      const place = await geocodeKarnatakaPlace(searchQuery);
      if (place) {
        setDestination(place);
        destinationRef.current = place;
        setPlannedStops([]);
        setTripPlanDetails(null);
        setRouteSegments([]);
        setShowDirections(false);
        setRouteSummary(null);

        if (mapRef.current) {
          mapRef.current.flyTo([place.lat, place.lng], 14, { animate: true, duration: 1.2 });
        }

        if (myLocation) {
          await checkArrivalAndUnlock(myLocation[0], myLocation[1]);
        }

        loadRegionalServices(place.name, place.lat, place.lng);
      } else {
        alert('Location not found in Karnataka.');
      }
    } catch {
      alert('Search failed. Check your internet connection.');
    }
  };

  const handleStartSingleDirections = async () => {
    if (!myLocation || !destination) return;
    setShowDirections(true);
    await buildColoredRoadSegments([
      { name: 'My Location', lat: myLocation[0], lng: myLocation[1] },
      { name: destination.name, lat: destination.lat, lng: destination.lng },
    ]);
  };

  const handlePlanSmartTrip = async (e) => {
    e.preventDefault();
    setPlanningLoading(true);
    setDestination(null);
    setShowDirections(false);
    setRouteSummary(null);
    setRouteSegments([]);

    try {
      let startObj = null;
      if (customStartInput.trim()) {
        startObj = await geocodeKarnatakaPlace(customStartInput.trim());
      } else if (myLocation) {
        startObj = {
          name: myAddress.split(',')[0] || 'My Location',
          lat: myLocation[0],
          lng: myLocation[1],
        };
      }

      if (!startObj) {
        alert('Please enable GPS or enter a Starting Point.');
        setPlanningLoading(false);
        return;
      }

      const userStopNames = stopsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const aiRes = await API.post('/ai/plan-route', {
        startPoint: startObj.name,
        stops: userStopNames,
        isRoundTrip,
      });
      const aiData = aiRes.data;
      setTripPlanDetails(aiData);

      const targetNames =
        userStopNames.length > 0 ? userStopNames : aiData.suggestedStops || [];

      const resolvedStops = [];
      for (const name of targetNames) {
        const found = await geocodeKarnatakaPlace(name);
        if (found) resolvedStops.push(found);
      }

      if (resolvedStops.length === 0) {
        alert('Could not locate those places on the Karnataka map. Check spelling and try again.');
        setPlanningLoading(false);
        return;
      }

      const remaining = [...resolvedStops];
      const orderedStops = [];
      let anchor = startObj;

      while (remaining.length > 0) {
        let bestIdx = 0;
        let minD = Infinity;
        remaining.forEach((cand, idx) => {
          const d = calcDist(anchor.lat, anchor.lng, cand.lat, cand.lng);
          if (d < minD) {
            minD = d;
            bestIdx = idx;
          }
        });
        const next = remaining.splice(bestIdx, 1)[0];
        orderedStops.push(next);
        anchor = next;
      }

      setPlannedStops(orderedStops);

      const fullRoutePoints = [
        startObj,
        ...orderedStops,
        ...(isRoundTrip ? [{ ...startObj, name: `${startObj.name} (Return)` }] : []),
      ];

      await buildColoredRoadSegments(fullRoutePoints);

      const mainDest = orderedStops[0];
      loadRegionalServices(mainDest.name, mainDest.lat, mainDest.lng);
    } catch (err) {
      console.error('Trip planner error:', err);
      alert('Failed to generate trip plan.');
    } finally {
      setPlanningLoading(false);
    }
  };

  const clearMultiStopTrip = () => {
    setPlannedStops([]);
    setTripPlanDetails(null);
    setRouteSegments([]);
    setRouteSummary(null);
    setStopsInput('');
    if (myLocation && mapRef.current) {
      mapRef.current.flyTo(myLocation, 14, { animate: true });
    }
  };

  const clearDestination = () => {
    setDestination(null);
    destinationRef.current = null;
    setShowDirections(false);
    setRouteSegments([]);
    setRouteSummary(null);
    setSearchQuery('');
    if (myLocation && mapRef.current) {
      mapRef.current.flyTo(myLocation, 15, { animate: true });
      loadRegionalServices(myAddress, myLocation[0], myLocation[1]);
    }
  };

  const getPhoneNumber = (u) => {
    if (u?.phone) return u.phone;
    const match = u?.serviceDetails?.match(/(\+?\d[\d\s-]{8,14}\d)/);
    return match ? match[0].replace(/\s+/g, '') : '';
  };

  return (
    <div className="h-[calc(100vh-61px)] w-screen relative overflow-hidden font-sans bg-slate-100">
      
      {/* Top-Left Floating Search + Side Trip Planner */}
      <div className="absolute top-4 left-4 z-[500] w-[calc(100%-2rem)] sm:w-96 space-y-2.5 max-h-[calc(100vh-110px)] overflow-y-auto pr-1">
        
        {/* Single Place Quick Search Bar */}
        <form
          onSubmit={handleSearch}
          className="flex items-center bg-white rounded-full shadow-xl border border-slate-200 px-4 py-2.5"
        >
          <Search className="w-4 h-4 text-slate-500 shrink-0" />
          <input
            type="text"
            placeholder="Quick search a place..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent px-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={clearDestination}
              className="text-slate-400 hover:text-slate-600 mr-2"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="text-blue-600 hover:text-blue-700 font-bold text-xs uppercase tracking-wider pl-2 border-l border-slate-200"
          >
            Search
          </button>
        </form>

        {/* Side Smart Route, Round-Trip & Hotel Planner Card */}
        <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-slate-700/80 overflow-hidden">
          <button
            type="button"
            onClick={() => setPlannerOpen(!plannerOpen)}
            className="w-full px-4 py-3 flex items-center justify-between bg-slate-950/70 hover:bg-slate-950 transition"
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                Smart Trip & Return Planner
              </span>
            </div>
            {plannerOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {plannerOpen && (
            <div className="p-3.5 space-y-3 text-xs">
              <form onSubmit={handlePlanSmartTrip} className="space-y-2.5">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    1. Starting Point
                  </label>
                  <input
                    type="text"
                    placeholder={`Current GPS (${myAddress.split(',')[0]})`}
                    value={customStartInput}
                    onChange={(e) => setCustomStartInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    2. Place(s) to Cover (Optional — leave blank for AI suggestions)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Gokarna  OR  Murdeshwar, Dandeli"
                    value={stopsInput}
                    onChange={(e) => setStopsInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <label className="flex items-center justify-between bg-slate-950/80 border border-slate-800 px-3 py-2 rounded-xl cursor-pointer">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    Return to Starting Point (Round Trip)
                  </span>
                  <input
                    type="checkbox"
                    checked={isRoundTrip}
                    onChange={(e) => setIsRoundTrip(e.target.checked)}
                    className="accent-amber-500 w-4 h-4"
                  />
                </label>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={planningLoading}
                    className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {planningLoading
                        ? 'Mapping Best Route...'
                        : stopsInput.trim()
                        ? 'Show Best Route & Plan'
                        : 'Suggest Places & Best Route'}
                    </span>
                  </button>
                  {plannedStops.length > 0 && (
                    <button
                      type="button"
                      onClick={clearMultiStopTrip}
                      className="bg-slate-800 hover:bg-rose-600/80 text-white p-2 rounded-xl transition"
                      title="Clear Trip Plan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </form>

              {/* Color-Coded Leg Legend & Total Distance */}
              {plannedStops.length > 0 && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
                    <span>
                      ✓ {isRoundTrip ? 'Round-Trip Loop' : 'One-Way Route'} ({plannedStops.length}{' '}
                      {plannedStops.length === 1 ? 'Place' : 'Places'})
                    </span>
                    {routeSummary && (
                      <span>
                        {routeSummary.distanceKm} km • {Math.floor(routeSummary.durationMins / 60)}h{' '}
                        {routeSummary.durationMins % 60}m
                      </span>
                    )}
                  </div>

                  {/* Clickable Color-Matched Route Legs */}
                  {routeSegments.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {routeSegments.map((seg, i) => {
                        const cleanTarget = seg.to.replace(' (Return)', '');
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleInspectPlaceHistory(cleanTarget)}
                            title={`Click to view history & photo of ${cleanTarget}`}
                            className="w-full flex items-center justify-between bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-800 hover:border-amber-500/40 text-[11px] transition text-left"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border border-white"
                                style={{ backgroundColor: seg.color }}
                              />
                              <span className="font-semibold text-slate-200 truncate">
                                {seg.from} → {seg.to}
                              </span>
                            </div>
                            <span className="text-amber-400 text-[10px] shrink-0 ml-2 font-semibold">
                              {seg.distanceKm} km ↗
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Highway, Sightseeing Suggestions & Hotels */}
                  {tripPlanDetails && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-800">
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        🛣️ {tripPlanDetails.highwaySummary}
                      </p>

                      {tripPlanDetails.nearbyPlacesToCover?.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-sky-400 flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" /> Good Places to Cover (Click for History & Photo)
                          </p>
                          {tripPlanDetails.nearbyPlacesToCover.map((spot, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                handleInspectPlaceHistory(spot.place, spot.near, spot.whyVisit)
                              }
                              className="w-full text-left bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-sky-500/50 p-2 rounded-lg text-[11px] transition group"
                            >
                              <div className="flex justify-between font-bold text-white group-hover:text-sky-300">
                                <span>{spot.place}</span>
                                <span className="text-sky-400 text-[10px]">{spot.near} ↗</span>
                              </div>
                              <p className="text-slate-400 text-[10px] mt-0.5">{spot.whyVisit}</p>
                            </button>
                          ))}
                        </div>
                      )}

                      {tripPlanDetails.hotels?.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                            <Hotel className="w-3.5 h-3.5" /> Recommended Hotels Along Route
                          </p>
                          {tripPlanDetails.hotels.map((h, i) => (
                            <div
                              key={i}
                              className="bg-slate-900 border border-slate-800 p-2 rounded-lg text-[11px]"
                            >
                              <div className="flex justify-between font-bold text-white">
                                <span>{h.name}</span>
                                <span className="text-emerald-400 text-[10px]">{h.location}</span>
                              </div>
                              <p className="text-slate-400 text-[10px] mt-0.5">
                                {h.type} • {h.note}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {tripPlanDetails.foodAndStops?.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                            <Utensils className="w-3.5 h-3.5" /> Highway Food & Pit Stops
                          </p>
                          {tripPlanDetails.foodAndStops.map((f, i) => (
                            <div
                              key={i}
                              className="bg-slate-900 border border-slate-800 p-2 rounded-lg text-[11px]"
                            >
                              <p className="font-bold text-white">
                                {f.spot}{' '}
                                <span className="text-slate-400 font-normal">({f.location})</span>
                              </p>
                              <p className="text-slate-400 text-[10px]">{f.specialty}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* GPS Arrival Celebration Banner */}
        {arrivalBanner && (
          <div className="bg-emerald-600 text-white rounded-2xl shadow-xl p-3 text-xs font-bold">
            {arrivalBanner}
          </div>
        )}

        {/* Banner when user clicks "Pin My Exact Spot" */}
        {pickMode && (
          <div className="bg-blue-600 text-white rounded-2xl shadow-xl p-3 flex items-center justify-between text-xs font-semibold">
            <span>👆 Click directly on your hometown/house on the map</span>
            <button
              onClick={() => setPickMode(false)}
              className="bg-white/20 hover:bg-white/30 px-2 py-1 rounded-lg text-[11px]"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Single Place Quick Info & Directions Card */}
        {destination && (
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-4 space-y-3 text-slate-800">
            <div className="flex justify-between items-start">
              <div>
                <h3
                  onClick={() => handleInspectPlaceHistory(destination.name)}
                  className="font-bold text-base text-slate-900 hover:text-blue-600 cursor-pointer"
                >
                  {destination.name}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{destination.fullAddress}</p>
              </div>
              <button
                onClick={clearDestination}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2">
              {!showDirections ? (
                <button
                  onClick={handleStartSingleDirections}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-3 rounded-full text-xs flex items-center justify-center space-x-1.5 shadow transition"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Directions</span>
                </button>
              ) : (
                <div className="flex-1 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 text-xs font-bold text-blue-900 flex items-center justify-between">
                  <span>{routeSummary ? `${routeSummary.distanceKm} km` : 'Routing...'}</span>
                  {routeSummary && <span className="text-emerald-700">{routeSummary.durationMins}m</span>}
                </div>
              )}

              <button
                onClick={() => handleInspectPlaceHistory(destination.name)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2 px-3 rounded-full text-xs flex items-center gap-1"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                <span>History</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Top-Right Floating Regional Directory (Click any Explorer to Open Full Profile Modal) */}
      {activeRegionName && (
        <div className="absolute top-4 right-4 z-[500] w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-800">
          <div className="bg-slate-900 text-white px-4 py-3 flex justify-between items-center">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                Regional Directory
              </span>
              <h3 className="font-bold text-sm truncate">{activeRegionName}</h3>
            </div>
            <button onClick={() => setActiveRegionName('')} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 border-b border-slate-200 text-[11px] font-bold bg-slate-50">
            <button
              onClick={() => setHubTab('explorers')}
              className={`py-2.5 ${
                hubTab === 'explorers'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                  : 'text-slate-500'
              }`}
            >
              Guides ({regionHub.explorersAndGuides.length})
            </button>
            <button
              onClick={() => setHubTab('cabs')}
              className={`py-2.5 ${
                hubTab === 'cabs'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                  : 'text-slate-500'
              }`}
            >
              Cabs/Auto ({regionHub.cabsAndAutos.length})
            </button>
            <button
              onClick={() => setHubTab('mechanics')}
              className={`py-2.5 ${
                hubTab === 'mechanics'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                  : 'text-slate-500'
              }`}
            >
              Mechanics ({regionHub.mechanics.length})
            </button>
          </div>

          <div className="p-3 max-h-64 overflow-y-auto space-y-2 text-xs">
            {hubTab === 'explorers' &&
              (regionHub.explorersAndGuides.length === 0 ? (
                <p className="text-slate-400 text-center py-4">
                  No public explorers or guides listed in this area yet.
                </p>
              ) : (
                regionHub.explorersAndGuides.map((u) => (
                  <div
                    key={u._id}
                    onClick={() => setSelectedExplorer(u)}
                    className="p-2.5 rounded-xl bg-slate-50 hover:bg-amber-50/70 border border-slate-200 hover:border-amber-400 flex justify-between items-center cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {u.profilePhoto ? (
                        <img
                          src={u.profilePhoto}
                          alt={u.name}
                          className="w-9 h-9 rounded-full object-cover border border-amber-500 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 font-black flex items-center justify-center text-xs shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="truncate">
                        <p className="font-bold text-slate-900 truncate">
                          {u.name}{' '}
                          <span className="text-[10px] text-emerald-600 uppercase">({u.role})</span>
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{u.bio}</p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        API.post(`/social/follow/${u._id}`);
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ml-2"
                    >
                      Follow
                    </button>
                  </div>
                ))
              ))}

            {hubTab === 'cabs' &&
              (regionHub.cabsAndAutos.length === 0 ? (
                <p className="text-slate-400 text-center py-4">
                  No registered cab/auto owners in this region yet.
                </p>
              ) : (
                regionHub.cabsAndAutos.map((c) => (
                  <div
                    key={c._id}
                    onClick={() => setSelectedExplorer(c)}
                    className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer"
                  >
                    <p className="font-bold text-slate-900">🚖 {c.name}</p>
                    <p className="text-[11px] text-slate-700">
                      {c.serviceDetails || 'Local Cab / Auto Service'}
                    </p>
                  </div>
                ))
              ))}

            {hubTab === 'mechanics' &&
              (regionHub.mechanics.length === 0 ? (
                <p className="text-slate-400 text-center py-4">
                  No registered garage mechanics in this region yet.
                </p>
              ) : (
                regionHub.mechanics.map((m) => (
                  <div
                    key={m._id}
                    onClick={() => setSelectedExplorer(m)}
                    className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 cursor-pointer"
                  >
                    <p className="font-bold text-slate-900">🔧 {m.name}</p>
                    <p className="text-[11px] text-slate-700">
                      {m.serviceDetails || '24/7 Garage & Puncture Repair'}
                    </p>
                  </div>
                ))
              ))}
          </div>
        </div>
      )}

      {/* Bottom-Left Map / Satellite Layer Switcher */}
      <button
        onClick={() => setMapStyle(mapStyle === 'street' ? 'satellite' : 'street')}
        className="absolute bottom-6 left-4 z-[500] bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl p-2.5 shadow-xl flex items-center space-x-2 transition"
        title="Switch Map View"
      >
        <Layers className="w-5 h-5 text-slate-700" />
        <span className="text-xs font-bold">{mapStyle === 'street' ? 'Satellite' : 'Map'}</span>
      </button>

      {/* Bottom-Right Location Controls */}
      <div className="absolute bottom-6 right-4 z-[500] flex flex-col items-end space-y-2.5">
        <button
          onClick={() => setPickMode(!pickMode)}
          className={`border rounded-full px-4 py-2.5 shadow-xl flex items-center space-x-2 text-xs font-bold transition ${
            pickMode
              ? 'bg-blue-600 text-white border-blue-700'
              : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
          }`}
          title="Click to pin your exact spot on the map"
        >
          <LocateFixed className="w-4 h-4 text-blue-600" />
          <span>{pickMode ? 'Click Map...' : 'Pin My Exact Spot'}</span>
        </button>

        <button
          onClick={handleLocateMe}
          className="bg-white hover:bg-slate-50 text-blue-600 border border-slate-300 rounded-full p-3.5 shadow-xl transition"
          title="Detect Live GPS Location"
        >
          <Crosshair className={`w-5 h-5 ${isLocating ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Main Full-Screen Map */}
      <MapContainer
        ref={mapRef}
        center={myLocation || [14.5204, 75.7224]}
        zoom={myLocation ? 14 : 7}
        minZoom={7}
        maxZoom={19}
        maxBounds={karnatakaBounds}
        maxBoundsViscosity={1.0}
        zoomControl={false}
        className={`h-full w-full ${pickMode ? 'cursor-crosshair' : ''}`}
      >
        <MapClickSelector onSelectSpot={handleMapClick} />
        <FitRouteBounds routeSegments={routeSegments} />

        {mapStyle === 'street' ? (
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        ) : (
          <TileLayer
            attribution='&copy; Esri World Imagery'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        )}

        {/* COLOR-CODED ROAD ROUTE POLYLINES */}
        {routeSegments.map((seg, idx) => (
          <React.Fragment key={idx}>
            <Polyline
              positions={seg.coords}
              pathOptions={{ color: '#ffffff', weight: 10, opacity: 0.85 }}
            />
            <Polyline
              positions={seg.coords}
              pathOptions={{ color: seg.color, weight: 6, opacity: 0.95 }}
            >
              <Popup>
                <div className="text-xs font-sans">
                  <p className="font-bold text-slate-900">
                    Leg {idx + 1}: {seg.from} → {seg.to}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {seg.distanceKm} km (~{seg.durationMins} mins)
                  </p>
                </div>
              </Popup>
            </Polyline>
          </React.Fragment>
        ))}

        {/* Blue Accuracy Circle */}
        {myLocation && accuracyRadius && accuracyRadius > 500 && (
          <Circle
            center={myLocation}
            radius={Math.min(accuracyRadius, 5000)}
            pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.1, weight: 1 }}
          />
        )}

        {/* Blue Pulsing Dot for Starting / Live Location */}
        {myLocation && (
          <Marker position={myLocation} icon={currentLocationIcon}>
            <Popup>
              <div className="text-xs font-sans space-y-1">
                <p className="font-bold text-slate-900">📍 {myAddress}</p>
                {locationSource && <p className="text-[11px] text-slate-500">{locationSource}</p>}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Color-Matched Numbered Pins for Planned Stops */}
        {plannedStops.map((stop, idx) => (
          <Marker key={idx} position={[stop.lat, stop.lng]} icon={createStopIcon(idx)}>
            <Popup>
              <div className="text-xs font-bold text-slate-900 space-y-1">
                <p>Stop #{idx + 1}: {stop.name}</p>
                <button
                  onClick={() => handleInspectPlaceHistory(stop.name)}
                  className="text-blue-600 underline text-[11px]"
                >
                  View History & Photo
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Green Pins for Visible Public Explorers */}
        {publicExplorers.map((explorer) => (
          <Marker
            key={explorer._id}
            position={[explorer.currentLocation.lat, explorer.currentLocation.lng]}
            icon={L.divIcon({
              className: 'explorer-pin',
              html: `<div style="background:#10b981;color:#fff;font-weight:800;font-size:11px;width:28px;height:28px;border-radius:50%;border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.4);">${explorer.name.charAt(0).toUpperCase()}</div>`,
              iconSize: [28, 28],
              iconAnchor: [14, 14],
            })}
          >
            <Popup>
              <div className="text-xs font-sans">
                <p className="font-bold text-slate-900">🟢 {explorer.name}</p>
                <p className="text-[11px] text-slate-600">{explorer.currentLocation.placeName}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Red Pin for Single Searched Destination */}
        {destination && (
          <Marker position={[destination.lat, destination.lng]} icon={destinationPinIcon}>
            <Popup>
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-red-600" />
                <span>{destination.name}</span>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* MODAL 1: EXPLORER PROFILE MODAL (Opens when clicking any Explorer in Regional Directory) */}
      {selectedExplorer && (
        <div
          onClick={() => setSelectedExplorer(null)}
          className="fixed inset-0 z-[1200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 text-white rounded-3xl max-w-md w-full max-h-[85vh] overflow-y-auto shadow-2xl"
          >
            <div className="relative bg-slate-950 p-6 flex flex-col items-center text-center border-b border-slate-800">
              <button
                onClick={() => setSelectedExplorer(null)}
                className="absolute top-4 right-4 bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>

              {selectedExplorer.profilePhoto ? (
                <img
                  src={selectedExplorer.profilePhoto}
                  alt={selectedExplorer.name}
                  className="w-24 h-24 rounded-full object-cover border-3 border-amber-500 shadow-xl"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-3xl font-black text-slate-950">
                  {selectedExplorer.name.charAt(0).toUpperCase()}
                </div>
              )}

              <h2 className="text-xl font-black mt-3">{selectedExplorer.name}</h2>
              <span className="text-[10px] uppercase bg-amber-500/20 text-amber-300 px-3 py-0.5 rounded-full font-bold mt-1">
                {selectedExplorer.role?.replace('_', ' / ') || 'Explorer'} • {selectedExplorer.region || 'Karnataka'}
              </span>
              <p className="text-xs text-slate-300 mt-2">{selectedExplorer.bio}</p>

              <div className="flex gap-4 mt-3 text-xs text-slate-400">
                <span>
                  <Award className="w-3.5 h-3.5 inline text-amber-400 mr-1" />
                  <strong className="text-white">{selectedExplorer.visitedPlaces?.length || 0}</strong> Places Verified
                </span>
                <span>
                  <strong className="text-white">{selectedExplorer.followers?.length || 0}</strong> Followers
                </span>
              </div>

              {selectedExplorer.serviceDetails && (
                <p className="text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-amber-300 mt-3">
                  {selectedExplorer.serviceDetails}
                </p>
              )}

              <div className="flex gap-2 w-full mt-4">
                <button
                  onClick={() => {
                    setSelectedExplorer(null);
                    navigate('/explorers');
                  }}
                  className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" /> Message in Explorers
                </button>
                {getPhoneNumber(selectedExplorer) && (
                  <a
                    href={`tel:${getPhoneNumber(selectedExplorer)}`}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-4 h-4" /> Call Now
                  </a>
                )}
              </div>
            </div>

            {/* Explorer's GPS-Verified Places & Travel Posts */}
            <div className="p-5 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Verified Explored Places & Posts
              </p>

              {!selectedExplorer.visitedPlaces || selectedExplorer.visitedPlaces.length === 0 ? (
                <p className="text-xs text-slate-500">No places logged yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {selectedExplorer.visitedPlaces.map((vp, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden text-xs"
                    >
                      {vp.imageUrl && (
                        <img
                          src={vp.imageUrl}
                          alt={vp.placeName}
                          className="w-full h-24 object-cover"
                        />
                      )}
                      <div className="p-2.5">
                        <p className="font-bold text-emerald-400 flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" /> {vp.placeName}
                        </p>
                        {vp.caption && (
                          <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                            {vp.caption}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: PLACE HISTORY & IMAGE MODAL (Opens when clicking any Place on Left Planner) */}
      {placeHistoryModal && (
        <div
          onClick={() => setPlaceHistoryModal(null)}
          className="fixed inset-0 z-[1200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 text-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl"
          >
            <div className="relative">
              <button
                onClick={() => setPlaceHistoryModal(null)}
                className="absolute top-3 right-3 z-10 bg-slate-950/80 hover:bg-slate-900 text-white p-2 rounded-full border border-slate-700"
              >
                <X className="w-4 h-4" />
              </button>

              {placeHistoryModal.imageUrl ? (
                <img
                  src={placeHistoryModal.imageUrl}
                  alt={placeHistoryModal.title}
                  className="w-full h-56 object-cover bg-slate-950"
                />
              ) : (
                <div className="w-full h-36 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 flex flex-col items-center justify-center text-amber-400 border-b border-slate-800">
                  <BookOpen className="w-8 h-8 mb-1.5" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {loadingPlaceHistory ? 'Fetching Place Image & History...' : 'Karnataka Heritage Spot'}
                  </span>
                </div>
              )}
            </div>

            <div className="p-6 space-y-3">
              <div>
                <span className="text-[10px] uppercase tracking-wider bg-sky-500/20 text-sky-300 px-2.5 py-0.5 rounded-full font-bold">
                  📍 {placeHistoryModal.near}
                </span>
                <h2 className="text-xl font-black text-white mt-1.5">{placeHistoryModal.title}</h2>
              </div>

              <div className="max-h-48 overflow-y-auto pr-1 text-xs text-slate-300 leading-relaxed space-y-2">
                <p>{placeHistoryModal.summary}</p>
              </div>

              {placeHistoryModal.coords && (
                <button
                  onClick={() => {
                    const targetCoords = placeHistoryModal.coords;
                    setPlaceHistoryModal(null);
                    if (mapRef.current) {
                      mapRef.current.flyTo(targetCoords, 15, { animate: true, duration: 1.2 });
                    }
                  }}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Zoom to {placeHistoryModal.title} on Map</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MapTracker;