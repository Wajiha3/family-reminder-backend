const Invite = require('../models/Invite');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');


// sendInvite async function export (cleaned)
exports.sendInvite = async (req, res) => {
  try {
    console.log('[Invite Debug] Incoming invite request body:', req.body);
    const { email, familyId, role, name } = req.body;
    if ((role === 'member' || role === 'head') && !familyId) {
      return res.status(400).json({ error: 'A valid family ID is required to invite a member or head.' });
    }
    const token = jwt.sign({ familyId, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const invite = new Invite({ email, name, familyId, role, token });
    await invite.save();
    // Create user with no password
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({ name, email, password: '', role, familyId });
      await user.save();
    }
    console.log('[Invite Debug] Sent invite:', { email, familyId, role, token, inviteId: invite._id });
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    const inviteUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/invite/${token}`;
    try {
      await transporter.sendMail({
        to: email,
        subject: `Family App Invite (${role})`,
        text: `You are invited to join a family group as a ${role}! Click here to accept: ${inviteUrl}`,
        html: `<p>You are invited to join a family group as a <b>${role}</b>!</p><p><a href="${inviteUrl}">Accept Invite</a></p>`
      });
      res.json({ message: 'Invite sent', token });
    } catch (emailErr) {
      res.status(200).json({ error: emailErr.message, token });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


// New endpoint: accept invite and set password
const bcrypt = require('bcryptjs');
exports.acceptInviteWithPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'Token and password required.' });
    const invite = await Invite.findOne({ token, accepted: false });
    if (!invite) return res.status(400).json({ error: 'Invalid or expired invite.' });
    const User = require('../models/User');
    const user = await User.findOne({ email: invite.email });
    if (!user) return res.status(400).json({ error: 'User not found for this invite.' });
    if (user.password && user.password.length > 0) return res.status(400).json({ error: 'User already set password.' });
    const hash = await bcrypt.hash(password, 10);
    user.password = hash;
    await user.save();
    invite.accepted = true;
    await invite.save();
    const jwtToken = jwt.sign({ id: user._id, email: user.email, role: user.role, familyId: user.familyId }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token: jwtToken, user: { id: user._id, name: user.name, email: user.email, role: user.role, familyId: user.familyId } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.acceptInvite = async (req, res) => {
  try {
    const { token } = req.body;
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const invite = await Invite.findOne({ token });
    console.log('[Invite Debug] Accepting invite:', { token, found: !!invite, accepted: invite?.accepted, familyId: invite?.familyId, role: invite?.role });
    if (!invite || invite.accepted) return res.status(400).json({ error: 'Invalid or expired invite' });
    if ((invite.role === 'member' || invite.role === 'head') && !invite.familyId) {
      return res.status(400).json({ error: 'This invite is missing a valid family ID. Please request a new invite.' });
    }
    invite.accepted = true;
    await invite.save();

    // If role is member or head, add user to family
    if ((invite.role === 'member' || invite.role === 'head') && invite.familyId) {
      const Family = require('../models/Family');
      // Only add member, not head, since head is added on signup
      if (invite.role === 'member') {
        await Family.findByIdAndUpdate(invite.familyId, { $addToSet: { members: payload.userId } });
      }
    }
    // For 'individual', no familyId needed
    res.json({ message: 'Invite accepted', email: invite.email, familyId: invite.familyId, role: invite.role });
  } catch (err) {
    res.status(400).json({ error: 'Invalid or expired invite' });
  }
};
