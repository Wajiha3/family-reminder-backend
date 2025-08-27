const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: false },
  role: { type: String, enum: ['member', 'head', 'individual'], default: 'member' },
  familyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', required: false }
  // Add more fields as needed
});

module.exports = mongoose.model('User', userSchema);