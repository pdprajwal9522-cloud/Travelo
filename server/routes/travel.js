const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// Middleware: Authenticate JWT Token
const authenticate = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: 'No token provided, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id; // Store logged-in user's ID in request
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// 1. ADD A NEW PIN: POST /api/travel/pins
router.post('/pins', authenticate, async (req, res) => {
  try {
    const { placeName, lat, lng, dateVisited } = req.body;

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const newPin = { placeName, lat, lng, dateVisited: dateVisited || new Date() };
    user.visitedPlaces.push(newPin);
    await user.save();

    res.status(201).json({ message: 'Pin added successfully!', pins: user.visitedPlaces });
  } catch (error) {
    res.status(500).json({ message: 'Error adding pin', error: error.message });
  }
});

// 2. GET ALL PINS FOR LOGGED-IN USER: GET /api/travel/pins
router.get('/pins', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ pins: user.visitedPlaces });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pins', error: error.message });
  }
});

module.exports = router;