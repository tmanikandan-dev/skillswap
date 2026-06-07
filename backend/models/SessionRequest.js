const mongoose = require('mongoose');

const SessionRequestSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // The specific skill being requested
  skillOffered: {
    type: String,
    required: [true, 'Please specify the skill you are offering'],
    trim: true
  },
  skillRequested: {
    type: String,
    required: [true, 'Please specify the skill you want to learn'],
    trim: true
  },
  message: {
    type: String,
    maxlength: [500, 'Message cannot exceed 500 characters'],
    default: ''
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'completed'],
    default: 'pending'
  },
  // Track who left a review to prevent double reviews
  senderReviewed: { type: Boolean, default: false },
  receiverReviewed: { type: Boolean, default: false }
}, {
  timestamps: true
});

// ─── Prevent duplicate pending requests ────────────────────────────────────────
SessionRequestSchema.index(
  { sender: 1, receiver: 1, status: 1 },
  { unique: false }
);

module.exports = mongoose.model('SessionRequest', SessionRequestSchema);
