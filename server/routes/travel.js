const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to verify JWT token
const authMiddleware = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Unauthorized, token missing' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// 1. UPDATE USER'S LIVE REAL-TIME LOCATION (Heartbeat & Trajectory Sync)
router.post('/live-location', authMiddleware, async (req, res) => {
  try {
    const { lat, lng, placeName } = req.body;
    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ message: 'Latitude and Longitude are required' });
    }

    await User.findByIdAndUpdate(req.userId, {
      currentLocation: {
        lat: Number(lat),
        lng: Number(lng),
        placeName: placeName || 'Karnataka Spot',
        lastActive: new Date(),
      },
    });

    res.json({ message: 'Live location updated successfully' });
  } catch (err) {
    console.error('Error updating live location:', err);
    res.status(500).json({ message: 'Failed to update location' });
  }
});

// 2. GET NEARBY PUBLIC & AUTHORIZED EXPLORERS (With Exploration Count)
router.get('/snap-users', authMiddleware, async (req, res) => {
  try {
    const currentUser = await User.findById(req.userId);
    if (!currentUser) return res.status(404).json({ message: 'User not found' });

    const users = await User.find({
      'currentLocation.lat': { $exists: true, $ne: null },
      _id: { $ne: req.userId },
    }).select('name isPrivateAccount currentLocation visitedPlaces followers');

    // Filter by privacy: Public users or users who have accepted the current user as a follower
    const visibleUsers = users
      .filter((u) => {
        if (!u.isPrivateAccount) return true;
        return u.followers && u.followers.some((fId) => fId.equals(currentUser._id));
      })
      .map((u) => ({
        _id: u._id,
        name: u.name,
        lat: u.currentLocation.lat,
        lng: u.currentLocation.lng,
        placeName: u.currentLocation.placeName || 'In Karnataka',
        lastActive: u.currentLocation.lastActive,
        exploredCount: u.visitedPlaces ? u.visitedPlaces.length : 0,
        isPrivateAccount: u.isPrivateAccount,
      }));

    res.json({ users: visibleUsers });
  } catch (err) {
    console.error('Error fetching snap users:', err);
    res.status(500).json({ message: 'Error fetching active explorers' });
  }
});

// 3. GET MAP PINS WITH STRICT PRIVACY FILTERING
router.get('/pins', authMiddleware, async (req, res) => {
  try {
    const currentUser = await User.findById(req.userId);
    if (!currentUser) return res.status(404).json({ message: 'User not found' });

    const allUsers = await User.find().select('name isPrivateAccount visitedPlaces followers');
    let visiblePins = [];

    allUsers.forEach((user) => {
      const isOwner = user._id.equals(currentUser._id);
      const isFollower = user.followers && user.followers.some((fId) => fId.equals(currentUser._id));

      if (user.visitedPlaces && user.visitedPlaces.length > 0) {
        user.visitedPlaces.forEach((pin) => {
          if (isOwner) {
            visiblePins.push({ ...pin.toObject(), explorerName: 'You', isMyPin: true });
          } else if (!pin.isPrivate && (!user.isPrivateAccount || isFollower)) {
            visiblePins.push({ ...pin.toObject(), explorerName: user.name, isMyPin: false });
          } else if (pin.isPrivate && isFollower) {
            visiblePins.push({ ...pin.toObject(), explorerName: user.name, isMyPin: false });
          }
        });
      }
    });

    res.json({ pins: visiblePins });
  } catch (err) {
    console.error('Error fetching pins:', err);
    res.status(500).json({ message: 'Error fetching pins' });
  }
});

// 4. ADD NEW PIN WITH PHOTO & PRIVACY
router.post('/pins', authMiddleware, async (req, res) => {
  try {
    const { placeName, lat, lng, imageUrl, caption, isPrivate } = req.body;
    if (!placeName || lat === undefined || lng === undefined) {
      return res.status(400).json({ message: 'Place name, latitude, and longitude are required' });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const newPin = {
      placeName: placeName.trim(),
      lat: Number(lat),
      lng: Number(lng),
      imageUrl: imageUrl ? imageUrl.trim() : '',
      caption: caption ? caption.trim() : '',
      isPrivate: Boolean(isPrivate),
      dateVisited: new Date(),
    };

    user.visitedPlaces.push(newPin);
    await user.save();

    res.status(201).json({ message: 'Pin added successfully', pin: newPin, totalExplored: user.visitedPlaces.length });
  } catch (err) {
    console.error('Error adding pin:', err);
    res.status(500).json({ message: 'Failed to add pin' });
  }
});

module.exports = router;