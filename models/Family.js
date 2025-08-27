const mongoose = require('mongoose');

const familySchema = new mongoose.Schema({
  head: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Family', familySchema);
