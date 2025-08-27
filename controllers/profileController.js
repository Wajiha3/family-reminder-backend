const User = require('../models/User');
const path = require('path');

exports.uploadProfilePic = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const user = await User.findByIdAndUpdate(
      req.body.userId,
      { profilePic: `/uploads/${req.file.filename}` },
      { new: true }
    );
    res.json({ profilePic: user.profilePic });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
