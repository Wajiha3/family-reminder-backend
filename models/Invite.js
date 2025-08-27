const mongoose = require('mongoose');


const inviteSchema = new mongoose.Schema({
  email: { type: String, required: true },
  name: { type: String, required: false },
  familyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', required: false },
  role: { type: String, enum: ['member', 'head', 'individual'], default: 'member' },
  token: { type: String, required: true },
  accepted: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, expires: 604800 } // 1 week expiry
});

module.exports = mongoose.model('Invite', inviteSchema);
