const mongoose = require('mongoose');

// Define the blueprint for User documents in MongoDB
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true, // Prevents duplicate email registrations
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    visitedPlaces: [
      {
        placeName: String,
        lat: Number,
        lng: Number,
        dateVisited: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true } // Automatically creates createdAt and updatedAt fields
);

module.exports = mongoose.model('User', userSchema);