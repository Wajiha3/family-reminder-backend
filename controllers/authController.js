const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.signup = async (req, res) => {
  try {
    console.log('[Signup Debug] Incoming request body:', req.body);
    const { name, email, password, role, familyId, inviteToken } = req.body;
    const UserModel = require('../models/User');
    const Family = require('../models/Family');
    const Invite = require('../models/Invite');
    // For member signup, require a valid, unused invite
    if (role === 'member') {
      if (!inviteToken) return res.status(400).json({ error: 'Invite token required for member signup.' });
      const invite = await Invite.findOne({ token: inviteToken, email, familyId, accepted: false });
      if (!invite) return res.status(400).json({ error: 'Invalid or expired invite.' });
    }
    const existing = await UserModel.findOne({ email });
    if (existing) {
      // If user exists and role is member, add to family if not already a member
      if (role === 'member' && familyId) {
        if (!existing.familyId || existing.familyId.toString() !== familyId) {
          // Add user to new family
          await Family.findByIdAndUpdate(familyId, { $addToSet: { members: existing._id } });
          existing.familyId = familyId;
          await existing.save();
          // Only mark invite as accepted after all steps succeed
          await Invite.findOneAndUpdate({ token: inviteToken, accepted: false }, { accepted: true });
          const token = jwt.sign({ id: existing._id, email: existing.email, role: existing.role, familyId: existing.familyId }, process.env.JWT_SECRET, { expiresIn: '7d' });
          return res.status(200).json({ token, user: { id: existing._id, name: existing.name, email: existing.email, role: existing.role, familyId: existing.familyId }, message: 'User added to family.' });
        } else {
          return res.status(200).json({ message: 'User is already a member of this family.' });
        }
      }
      return res.status(400).json({ error: 'Email already in use' });
    }
    const hash = await bcrypt.hash(password, 10);
    let userData = { name, email, password: hash, role };

    if (role === 'individual') {
      // No familyId needed
    } else if (role === 'head') {
      // Create a new family for this user
      const family = new Family({ head: null, members: [] });
      await family.save();
      userData.familyId = family._id;
      family.head = null; // Will set after user is created
      await family.save();
    } else if (role === 'member') {
      if (!familyId) return res.status(400).json({ error: 'Family ID required for member' });
      userData.familyId = familyId;
    }

    let user;
    try {
      user = new UserModel(userData);
      await user.save();
    } catch (err) {
      // Do not mark invite as accepted if user creation fails
      return res.status(500).json({ error: 'Failed to create user.' });
    }

    // If head, set head field in family
    if (role === 'head') {
      await Family.findByIdAndUpdate(user.familyId, { head: user._id, $addToSet: { members: user._id } });
    }

    // Only mark invite as accepted after user is created
    if (role === 'member' && inviteToken) {
      await Invite.findOneAndUpdate({ token: inviteToken, accepted: false }, { accepted: true });
    }

    const token = jwt.sign({ id: user._id, email: user.email, role: user.role, familyId: user.familyId }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, familyId: user.familyId } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ error: 'Invalid credentials' });
  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user._id, email: user.email, role: user.role, familyId: user.familyId }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, familyId: user.familyId } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
