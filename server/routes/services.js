const express = require('express');
const router = express.Router();
const Driver = require('../models/Driver');
const Garage = require('../models/Garage');

// --- DRIVER / CAB ROUTES ---

// GET Available Drivers / Autos
router.get('/drivers', async (req, res) => {
  try {
    const drivers = await Driver.find({ isAvailable: true });
    res.json(drivers);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching drivers' });
  }
});

// REGISTER New Cab / Auto Driver
router.post('/drivers/register', async (req, res) => {
  try {
    const { name, phone, vehicleType, vehicleNumber, operatingDistrict, currentLocationName, lat, lng, ratePerKm } = req.body;
    const driver = new Driver({ name, phone, vehicleType, vehicleNumber, operatingDistrict, currentLocationName, lat, lng, ratePerKm });
    await driver.save();
    res.status(201).json({ message: 'Driver registered successfully!', driver });
  } catch (err) {
    res.status(500).json({ message: 'Failed to register driver' });
  }
});

// --- GARAGE / SERVICE ROUTES ---

// GET Garages Near Location
router.get('/garages', async (req, res) => {
  try {
    const garages = await Garage.find({});
    res.json(garages);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching garages' });
  }
});

// REGISTER New Garage / Service Station
router.post('/garages/register', async (req, res) => {
  try {
    const { name, ownerPhone, serviceType, address, district, lat, lng, isOpen24Hours, servicesOffered } = req.body;
    const garage = new Garage({ name, ownerPhone, serviceType, address, district, lat, lng, isOpen24Hours, servicesOffered });
    await garage.save();
    res.status(201).json({ message: 'Garage registered successfully!', garage });
  } catch (err) {
    res.status(500).json({ message: 'Failed to register garage' });
  }
});

module.exports = router;