const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dns = require('dns');
require('dotenv').config();

// Force Node.js to use Google Public DNS
dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/travel', require('./routes/travel'));

// Database Connection
mongoose
  .connect(process.env.MONGO_URI, { family: 4 })
  .then(() => console.log('✅ Connected to MongoDB Atlas database successfully!'))
  .catch((err) => console.error('❌ MongoDB Connection Error:', err.message));

// Health Check Route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Travel Tracker API is live and running!' });
});

// Start Express Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server started successfully on port ${PORT}`);
});