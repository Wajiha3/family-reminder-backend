const express = require('express');
const router = express.Router();
const inviteController = require('../controllers/inviteController');

router.post('/send', inviteController.sendInvite);
router.post('/accept', inviteController.acceptInvite);
router.post('/complete', inviteController.acceptInviteWithPassword);
router.post('/complete', inviteController.acceptInviteWithPassword);

const Invite = require('../models/Invite');

// GET /api/invite/details/:token
router.get('/details/:token', async (req, res) => {
	try {
		const invite = await Invite.findOne({ token: req.params.token });
		if (!invite) return res.status(404).json({ error: 'Invite not found' });
		// Validation: familyId must be present for member/head roles
		if ((invite.role === 'member' || invite.role === 'head') && !invite.familyId) {
			return res.status(400).json({ error: 'This invite is missing a valid family ID. Please request a new invite from the family head.' });
		}
		res.json({ email: invite.email, name: invite.name, familyId: invite.familyId, role: invite.role, accepted: invite.accepted });
	} catch (err) {
		res.status(500).json({ error: err.message });
	}
});

module.exports = router;
