const express = require('express');
const router = express.Router();
const Invite = require('../models/Invite');

// GET /api/invite/details/:token
router.get('/details/:token', async (req, res) => {
  try {
    const invite = await Invite.findOne({ token: req.params.token });
    if (!invite) return res.status(404).json({ error: 'Invite not found' });
    res.json({ email: invite.email, name: invite.name, familyId: invite.familyId, role: invite.role, accepted: invite.accepted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
