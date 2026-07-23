// 1. Import installed packages
const express = require('express');
const cors = require('cors');
require('dotenv').config();

// 2. Initialize the Express app
const app = express();

// 3. Middlewares (Plugins to process incoming data)
app.use(cors()); // Allows frontend to talk to this backend
app.use(express.json()); // Allows server to read JSON body in requests

// 4. Test Route (Health check endpoint)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Travel Tracker API is live and running!' });
});

// 5. Start listening on Port 5000
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server started successfully on port ${PORT}`);
});