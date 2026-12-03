const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    vehicleType: { type: String, enum: ['Auto', 'Cab / Taxi', 'Outstation SUV'], required: true },
    vehicleNumber: { type: String, required: true },
    operatingDistrict: { type: String, required: true }, // e.g., 'Bengaluru', 'Uttara Kannada', 'Mysuru'
    currentLocationName: { type: String, required: true }, // e.g., 'Kumta Bus Stand', 'Gokarna Beach Road'
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    isAvailable: { type: Boolean, default: true },
    ratePerKm: { type: Number, default: 15 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', driverSchema);