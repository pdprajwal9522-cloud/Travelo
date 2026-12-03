const mongoose = require('mongoose');

const garageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    ownerPhone: { type: String, required: true },
    serviceType: { type: String, enum: ['Bike & Scooter', 'Car & SUV', 'Multi-Vehicle / Towing'], required: true },
    address: { type: String, required: true },
    district: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    isOpen24Hours: { type: Boolean, default: false },
    servicesOffered: [String], // e.g., ['Puncture Repair', 'Engine Oil', 'Towing']
  },
  { timestamps: true }
);

module.exports = mongoose.model('Garage', garageSchema);