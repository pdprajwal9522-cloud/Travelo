import React from 'react';
import { Link } from 'react-router-dom';
import { Map, Fuel, CarTaxiFront, Wrench, Star, Compass, MapPin } from 'lucide-react';

function Home() {
  const destinations = [
    {
      title: 'Murudeshwar Temple & Beach',
      location: 'Uttara Kannada',
      desc: 'Second tallest Shiva statue in the world surrounded by the Arabian Sea.',
      img: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=800&auto=format&fit=crop&q=60',
      rating: 4.8,
    },
    {
      title: 'Historic Hampi Ruins',
      location: 'Vijayanagara',
      desc: 'UNESCO World Heritage Site with ancient boulder architecture and temple complexes.',
      img: 'https://images.unsplash.com/photo-1600100397608-f010f4439fa3?w=800&auto=format&fit=crop&q=60',
      rating: 4.9,
    },
    {
      title: 'Jog Falls Waterfall',
      location: 'Shivamogga',
      desc: 'One of the highest segmented waterfalls in India cascading through the Western Ghats.',
      img: 'https://images.unsplash.com/photo-1588714477688-cf28a50e94f7?w=800&auto=format&fit=crop&q=60',
      rating: 4.7,
    },
  ];

  const lodges = [
    { name: 'Heritage Resort Hampi', price: '₹4,500/night', loc: 'Hampi', rating: 4.8 },
    { name: 'RNS Residency Sea View', price: '₹3,200/night', loc: 'Murudeshwar Beach', rating: 4.6 },
    { name: 'Malnad Jungle Homestay', price: '₹2,800/night', loc: 'Jog Falls / Sagara', rating: 4.9 },
  ];

  return (
    <div className="bg-slate-950 text-white min-h-screen font-sans flex flex-col">
      {/* Hero Section Container */}
      <section 
        className="relative min-h-[calc(100vh-61px)] flex flex-col justify-between bg-cover bg-center py-10 px-4"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&auto=format&fit=crop&q=80')" }}
      >
        {/* Dark overlay for contrast */}
        <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px]"></div>

        {/* Hero Main Content */}
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-4 my-auto pt-4">
          <div className="inline-flex items-center space-x-2 bg-amber-500/20 border border-amber-500/30 px-3.5 py-1 rounded-full text-amber-400 text-xs font-bold uppercase tracking-widest">
            <Compass className="w-3.5 h-3.5" />
            <span>Discover Karnataka's Hidden Gems</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white uppercase leading-tight">
            Explore Every Village, Coast & Hill Station
          </h1>

          <p className="text-slate-300 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            Live GPS route tracking, fuel cost estimation, local auto/cab booking, and mechanic locators across Karnataka.
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link 
              to="/map" 
              className="flex items-center space-x-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition shadow-lg"
            >
              <Map className="w-4 h-4" />
              <span>Explore Live Map</span>
            </Link>

            <Link 
              to="/trip" 
              className="flex items-center space-x-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition shadow"
            >
              <Fuel className="w-4 h-4 text-amber-400" />
              <span>Fuel Calculator</span>
            </Link>
          </div>
        </div>

        {/* Quick Services Bar - Properly docked at the bottom */}
        <div className="relative z-10 max-w-5xl mx-auto w-full pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link 
              to="/map" 
              className="bg-slate-900/90 backdrop-blur-md border border-slate-800 hover:border-amber-500/50 p-4 rounded-xl flex items-center space-x-3 transition shadow-xl group"
            >
              <div className="bg-amber-500/10 text-amber-400 p-2.5 rounded-lg group-hover:bg-amber-500 group-hover:text-slate-950 transition">
                <Map className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h4 className="font-bold text-white text-xs sm:text-sm">Karnataka Village Map</h4>
                <p className="text-[11px] text-slate-400">Track and log visited places live</p>
              </div>
            </Link>

            <Link 
              to="/cabs" 
              className="bg-slate-900/90 backdrop-blur-md border border-slate-800 hover:border-amber-500/50 p-4 rounded-xl flex items-center space-x-3 transition shadow-xl group"
            >
              <div className="bg-amber-500/10 text-amber-400 p-2.5 rounded-lg group-hover:bg-amber-500 group-hover:text-slate-950 transition">
                <CarTaxiFront className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h4 className="font-bold text-white text-xs sm:text-sm">Cabs & Autos</h4>
                <p className="text-[11px] text-slate-400">Book registered district drivers</p>
              </div>
            </Link>

            <Link 
              to="/garages" 
              className="bg-slate-900/90 backdrop-blur-md border border-slate-800 hover:border-amber-500/50 p-4 rounded-xl flex items-center space-x-3 transition shadow-xl group"
            >
              <div className="bg-amber-500/10 text-amber-400 p-2.5 rounded-lg group-hover:bg-amber-500 group-hover:text-slate-950 transition">
                <Wrench className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h4 className="font-bold text-white text-xs sm:text-sm">Garages Near Me</h4>
                <p className="text-[11px] text-slate-400">24/7 puncture, mechanic & towing</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section className="max-w-6xl mx-auto py-16 px-4 space-y-8">
        <div>
          <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">Popular Places</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">Featured Karnataka Destinations</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {destinations.map((place, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl hover:scale-[1.02] transition duration-300 flex flex-col">
              <img src={place.img} alt={place.title} className="h-48 w-full object-cover" />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex justify-between items-center text-xs text-amber-400 font-semibold mb-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {place.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {place.rating}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white">{place.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{place.desc}</p>
                </div>

                <Link to="/map" className="w-full bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-white font-bold py-2 rounded-xl text-xs text-center transition">
                  View on Map
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hotels & Lodges Directory */}
      <section className="max-w-6xl mx-auto pb-16 px-4 space-y-8">
        <div>
          <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">Accommodation</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">Hotels & Lodges Across Karnataka</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {lodges.map((lodge, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3 shadow-lg">
              <div className="flex justify-between items-start">
                <h4 className="font-bold text-white text-base">{lodge.name}</h4>
                <span className="bg-amber-500/10 text-amber-400 text-xs font-bold px-2 py-0.5 rounded">
                  {lodge.rating} ★
                </span>
              </div>
              <p className="text-xs text-slate-400">📍 {lodge.loc}</p>
              <div className="flex justify-between items-center pt-2">
                <span className="text-sm font-extrabold text-emerald-400">{lodge.price}</span>
                <Link to="/cabs" className="text-xs font-bold text-amber-400 hover:underline">
                  Book Cab To Hotel →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;