const express = require('express');
const router = express.Router();
const User = require('../models/User');

// GET /api/users?familyId=...
router.get('/', async (req, res) => {
  try {
    const { familyId } = req.query;
    if (!familyId) return res.status(400).json({ error: 'familyId required' });
    const users = await User.find({ familyId });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
