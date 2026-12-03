const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');

// Built-in JWT Auth Middleware (supports Authorization Bearer & x-auth-token)
const auth = (req, res, next) => {
  const authHeader = req.header('Authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.split(' ')[1]
    : req.header('x-auth-token') || authHeader;

  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user || { id: decoded.id || decoded._id };
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Helper: Haversine distance in km between two GPS points
function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// 1. GET LOGGED-IN USER PROFILE
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('followers', 'name email isPrivateAccount')
      .populate('following', 'name email isPrivateAccount');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load profile' });
  }
});

// 2. UPDATE PROFILE (Name, Bio, Role, Phone, Service Details, Region, Profile Photo)
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, bio, role, phone, serviceDetails, region, profilePhoto } = req.body;
    const updateFields = { name, bio, role, phone, serviceDetails, region };
    if (profilePhoto !== undefined) updateFields.profilePhoto = profilePhoto;

    const updated = await User.findByIdAndUpdate(req.user.id, updateFields, {
      new: true,
    }).select('-password');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

// 3. TOGGLE PUBLIC / PRIVATE ACCOUNT
router.put('/privacy', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.isPrivateAccount = !user.isPrivateAccount;
    await user.save();
    res.json({ isPrivateAccount: user.isPrivateAccount });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update privacy setting' });
  }
});

// 4. GPS-VERIFIED AUTO CHECK-IN (Unlocks explored place strictly within 600m)
router.post('/verify-arrival', auth, async (req, res) => {
  try {
    const { placeName, targetLat, targetLng, userLat, userLng } = req.body;
    const dist = getDistanceKm(userLat, userLng, targetLat, targetLng);

    if (dist > 0.6) {
      return res.status(403).json({
        message: `You are ${dist.toFixed(1)} km away. Reach within 600m to unlock this place.`,
      });
    }

    const user = await User.findById(req.user.id);
    const alreadyLogged = user.visitedPlaces.some(
      (p) => p.placeName.toLowerCase() === placeName.toLowerCase()
    );

    if (!alreadyLogged) {
      user.visitedPlaces.push({
        placeName,
        lat: targetLat,
        lng: targetLng,
      });
      await user.save();
    }

    res.json({ verified: true, visitedPlaces: user.visitedPlaces });
  } catch (err) {
    res.status(500).json({ message: 'Arrival verification failed' });
  }
});

// 5. ADD PHOTO & CAPTION TO AN ALREADY GPS-VERIFIED PLACE
router.put('/visited-places/:placeId/post', auth, async (req, res) => {
  try {
    const { imageUrl, caption } = req.body;
    const user = await User.findById(req.user.id);
    const place = user.visitedPlaces.id(req.params.placeId);
    if (!place) return res.status(404).json({ message: 'Verified place not found' });

    place.imageUrl = imageUrl;
    place.caption = caption;
    await user.save();

    res.json(user.visitedPlaces);
  } catch (err) {
    res.status(500).json({ message: 'Failed to post travel photo' });
  }
});

// 6. LIST ALL REGISTERED TRAVELERS WITH FULL PROFILE DETAILS & POSTS
router.get('/users', auth, async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user.id } }).select(
      'name email profilePhoto bio role phone serviceDetails region isPrivateAccount followers following currentLocation visitedPlaces'
    );
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch travelers' });
  }
});

// 7. FOLLOW / UNFOLLOW A USER
router.post('/follow/:targetId', auth, async (req, res) => {
  try {
    const me = await User.findById(req.user.id);
    const target = await User.findById(req.params.targetId);
    if (!target) return res.status(404).json({ message: 'User not found' });

    const isFollowing = me.following.includes(target._id);

    if (isFollowing) {
      me.following.pull(target._id);
      target.followers.pull(me._id);
    } else {
      me.following.push(target._id);
      target.followers.push(me._id);
    }

    await me.save();
    await target.save();
    res.json({ isFollowing: !isFollowing });
  } catch (err) {
    res.status(500).json({ message: 'Follow action failed' });
  }
});

// 8. UPDATE LIVE LOCATION & RETURN VISIBLE PUBLIC USERS FOR THE MAP
router.post('/live-location', auth, async (req, res) => {
  try {
    const { lat, lng, placeName } = req.body;

    await User.findByIdAndUpdate(req.user.id, {
      currentLocation: {
        lat,
        lng,
        placeName,
        lastActive: new Date(),
      },
    });

    const others = await User.find({
      _id: { $ne: req.user.id },
      'currentLocation.lat': { $exists: true, $ne: null },
    }).select('name isPrivateAccount followers currentLocation');

    const visibleUsers = others.filter(
      (u) =>
        !u.isPrivateAccount ||
        u.followers.some((fId) => fId.toString() === req.user.id)
    );

    res.json({ visibleUsers });
  } catch (err) {
    res.status(500).json({ message: 'Location sync failed' });
  }
});

// 9. GET EXPLORERS, GUIDES, CABS/AUTOS & MECHANICS FOR A SPECIFIC REGION OR RADIUS
router.get('/region-hub', auth, async (req, res) => {
  try {
    const { place = '', lat, lng } = req.query;
    const allUsers = await User.find({ _id: { $ne: req.user.id } }).select(
      'name email profilePhoto bio role phone serviceDetails region isPrivateAccount followers currentLocation visitedPlaces'
    );

    const matchesRegion = (u) => {
      const placeLower = place.toLowerCase();
      const textMatch =
        placeLower &&
        (u.region?.toLowerCase().includes(placeLower) ||
          u.currentLocation?.placeName?.toLowerCase().includes(placeLower) ||
          u.visitedPlaces?.some((p) => p.placeName.toLowerCase().includes(placeLower)));

      let geoMatch = false;
      if (lat && lng && u.currentLocation?.lat && u.currentLocation?.lng) {
        const dLat = Math.abs(Number(lat) - u.currentLocation.lat);
        const dLng = Math.abs(Number(lng) - u.currentLocation.lng);
        geoMatch = dLat < 0.35 && dLng < 0.35;
      }
      return textMatch || geoMatch || !place;
    };

    const regionalUsers = allUsers.filter(matchesRegion);

    const explorersAndGuides = regionalUsers.filter(
      (u) =>
        (u.role === 'explorer' || u.role === 'guide') &&
        (!u.isPrivateAccount || u.followers.some((id) => id.toString() === req.user.id))
    );

    const cabsAndAutos = regionalUsers.filter((u) => u.role === 'cab_auto');
    const mechanics = regionalUsers.filter((u) => u.role === 'mechanic');

    res.json({ explorersAndGuides, cabsAndAutos, mechanics });
  } catch (err) {
    res.status(500).json({ message: 'Regional lookup failed' });
  }
});

// 10. GET UNREAD MESSAGE NOTIFICATIONS (Total count + breakdown per sender)
router.get('/unread-messages', auth, async (req, res) => {
  try {
    const unread = await Message.find({
      receiver: req.user.id,
      seen: false,
    })
      .populate('sender', 'name profilePhoto')
      .sort({ createdAt: -1 });

    // Count unread messages per sender ID
    const bySender = {};
    unread.forEach((m) => {
      if (!m.sender) return;
      const sId = m.sender._id.toString();
      bySender[sId] = (bySender[sId] || 0) + 1;
    });

    res.json({
      totalUnread: unread.length,
      bySender,
      latestMessage: unread[0] || null,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to check unread notifications' });
  }
});

// 11. GET CONVERSATION & AUTOMATICALLY MARK INCOMING MESSAGES AS SEEN (✓✓)
router.get('/messages/:targetId', auth, async (req, res) => {
  try {
    // Mark all unseen messages sent BY targetId TO logged-in user as seen
    await Message.updateMany(
      { sender: req.params.targetId, receiver: req.user.id, seen: false },
      { $set: { seen: true } }
    );

    const messages = await Message.find({
      $or: [
        { sender: req.user.id, receiver: req.params.targetId },
        { sender: req.params.targetId, receiver: req.user.id },
      ],
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load messages' });
  }
});

// 12. SEND A DIRECT MESSAGE (Starts with seen: false -> Single Tick ✓)
router.post('/messages/:targetId', auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }
    const msg = await Message.create({
      sender: req.user.id,
      receiver: req.params.targetId,
      text: text.trim(),
      seen: false,
    });
    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ message: 'Failed to send message' });
  }
});

// 13. GET ALL INBOX CONVERSATIONS FOR LOGGED-IN USER'S PROFILE
router.get('/conversations', auth, async (req, res) => {
  try {
    const allMsgs = await Message.find({
      $or: [{ sender: req.user.id }, { receiver: req.user.id }],
    })
      .populate('sender', 'name profilePhoto role region phone serviceDetails')
      .populate('receiver', 'name profilePhoto role region phone serviceDetails')
      .sort({ createdAt: -1 });

    const convMap = new Map();

    allMsgs.forEach((m) => {
      if (!m.sender || !m.receiver) return;
      const isMeSender = m.sender._id.toString() === req.user.id;
      const partner = isMeSender ? m.receiver : m.sender;

      const partnerId = partner._id.toString();
      if (!convMap.has(partnerId)) {
        convMap.set(partnerId, {
          user: partner,
          lastMessage: m.text,
          lastTime: m.createdAt,
          unreadCount: 0,
        });
      }

      if (!isMeSender && !m.seen) {
        convMap.get(partnerId).unreadCount += 1;
      }
    });

    res.json(Array.from(convMap.values()));
  } catch (err) {
    res.status(500).json({ message: 'Failed to load conversations' });
  }
});

module.exports = router;