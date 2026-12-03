const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    profilePhoto: { type: String, default: '' }, // Base64 or image URL
    bio: { type: String, default: 'Karnataka road explorer' },
    role: {
      type: String,
      enum: ['explorer', 'guide', 'cab_auto', 'mechanic'],
      default: 'explorer',
    },
    phone: { type: String, default: '' },
    serviceDetails: { type: String, default: '' },
    region: { type: String, default: 'Karnataka' },
    isPrivateAccount: { type: Boolean, default: false },
    currentLocation: {
      lat: Number,
      lng: Number,
      placeName: String,
      lastActive: { type: Date, default: Date.now },
    },
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    visitedPlaces: [
      {
        placeName: { type: String, required: true },
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
        imageUrl: { type: String, default: '' },
        caption: { type: String, default: '' },
        isPrivate: { type: Boolean, default: false },
        dateVisited: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);