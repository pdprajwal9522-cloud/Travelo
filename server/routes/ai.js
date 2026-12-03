const express = require('express');
const router = express.Router();
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// 1. SMART ROUTE & BUDGET REDUCTION ADVISOR
router.post('/suggest-trip', async (req, res) => {
  try {
    const { startingPoint, destination, budget, vehicleType } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        message: 'GEMINI_API_KEY is not set in server/.env file',
      });
    }

    const prompt = `
You are an expert Karnataka road-trip travel advisor for the app 'Travelo'.
A traveler wants to journey from "${startingPoint || 'Kumta'}" to "${destination || 'Gokarna'}" using a "${vehicleType || 'Bike'}".
Estimated Budget: ₹${budget || 'Flexible'}.

Provide a clear, practical recommendation:
1. Optimal Road Pathway: Recommend the best highways (e.g. NH-66, state highways) and road conditions.
2. Must-Visit Hidden Spots: Key villages, viewpoints, or temples to stop at along the way.
3. Cost & Fuel Reduction: Direct tips to minimize fuel usage and avoid unnecessary road expenses.
Keep the advice structured with clear bullet points.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
    });

    res.json({ advice: response.text });
  } catch (error) {
    console.error('AI Suggest Trip Error:', error);
    res.status(500).json({
      message: error.message || 'Failed to generate AI advice',
    });
  }
});

// 2. VEHICLE DOCTOR & ROADSIDE PROBLEM DETECTOR
router.post('/diagnose-vehicle', async (req, res) => {
  try {
    const { vehicleType, issueDescription, currentPlace } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        message: 'GEMINI_API_KEY is not set in server/.env file',
      });
    }

    const prompt = `
You are an experienced automotive roadside mechanic for the Karnataka travel platform 'Travelo'.
A driver with a "${vehicleType || 'Bike'}" near "${currentPlace || 'Karnataka'}" reports the following issue:
"${issueDescription}"

Provide an immediate, actionable diagnosis:
1. Likely Root Cause: What mechanical or electrical fault typically causes this?
2. Safety Urgency: Can they continue driving to the nearest garage, or must they pull over immediately?
3. Roadside Quick Checks: Simple checks the driver can do themselves right now (fuses, battery terminals, oil level, spark plug, airlock, etc.).
4. Mechanic Action: What repair will be required at a garage?
Keep it clear and easy to follow during an emergency.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
    });

    res.json({ diagnosis: response.text });
  } catch (error) {
    console.error('AI Vehicle Diagnosis Error:', error);
    res.status(500).json({
      message: error.message || 'Vehicle diagnosis service failed',
    });
  }
});

// 3. SMART TRIP PLANNER (0, 1, OR MULTIPLE STOPS, ROUND-TRIP RETURN, SIGHTSEEING & HOTELS)
router.post('/plan-route', async (req, res) => {
  try {
    const { startPoint, stops = [], isRoundTrip = true } = req.body;

    const prompt = `You are an expert Karnataka road-trip planner for 'Travelo'.
Starting Point: "${startPoint || 'Current Location'}"
Planned Destinations: ${stops.length > 0 ? stops.join(', ') : 'None specified yet — suggest top must-visit spots around the starting point!'}
Return to Starting Point (Round Trip): ${isRoundTrip ? 'Yes' : 'No (One-way)'}

Respond in valid JSON ONLY (no markdown backticks) with these exact keys:
{
  "suggestedStops": ["Place 1", "Place 2", "Place 3"],
  "highwaySummary": "Best highway route from ${startPoint}, stop order, and return road note if round-trip",
  "nearbyPlacesToCover": [
    { "place": "Attraction / Beach / Falls / Temple", "near": "Town name", "whyVisit": "Short highlight" }
  ],
  "hotels": [
    { "name": "Hotel/Resort Name", "location": "Town name", "type": "Budget / Mid-range / Resort", "note": "Why it fits this route" }
  ],
  "foodAndStops": [
    { "spot": "Restaurant or Scenic Pitstop", "location": "Town name", "specialty": "Must-try dish or view" }
  ]
}
Note: If the user already gave Planned Destinations, keep those exact places in "suggestedStops". If the user left Planned Destinations empty, fill "suggestedStops" with 3 amazing Karnataka destinations reachable from "${startPoint}".`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
    });

    const cleanText = response.text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleanText);
    res.json(parsed);
  } catch (err) {
    console.error('Route Planner Error:', err);
    const fallbackStops =
      req.body.stops?.length > 0 ? req.body.stops : ['Gokarna', 'Murdeshwar', 'Honnavar'];

    res.json({
      suggestedStops: fallbackStops,
      highwaySummary: `Best highway corridor starting from ${req.body.startPoint || 'your location'} covering ${fallbackStops.join(' → ')}${
        req.body.isRoundTrip ? ` and returning to ${req.body.startPoint || 'start'}` : ''
      }.`,
      nearbyPlacesToCover: [
        {
          place: 'Mirjan Fort & Aghanashini Backwaters',
          near: 'Kumta',
          whyVisit: 'Historic laterite fort & scenic river estuary',
        },
        {
          place: 'Yana Caves & Vibhooti Falls',
          near: 'Sirsi / Kumta Road',
          whyVisit: 'Unique karst rock formations in the Western Ghats',
        },
      ],
      hotels: [
        {
          name: 'RNS Residency / Coastal Stay',
          location: fallbackStops[0],
          type: 'Mid-range',
          note: 'Convenient highway access and safe parking',
        },
        {
          name: 'Oceanfront / Highway Inn',
          location: fallbackStops[fallbackStops.length - 1],
          type: 'Comfort',
          note: 'Ideal overnight halt',
        },
      ],
      foodAndStops: [
        {
          spot: 'Kamat Upachar / Local Coastal Mess',
          location: 'Along NH-66',
          specialty: 'Neer Dosa, Fish Thali & Filter Coffee',
        },
      ],
    });
  }
});

module.exports = router;