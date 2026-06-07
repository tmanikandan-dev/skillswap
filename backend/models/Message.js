const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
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
  content: {
    type: String,
    required: [true, 'Message content cannot be empty'],
    maxlength: [2000, 'Message cannot exceed 2000 characters'],
    trim: true
  },
  read: {
    type: Boolean,
    default: false
  },
  // conversation ID — sorted pair of user IDs for easy querying
  conversationId: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// ─── Index for fast conversation retrieval ─────────────────────────────────────
MessageSchema.index({ conversationId: 1, createdAt: 1 });
MessageSchema.index({ receiver: 1, read: 1 });

// ─── Static: generate consistent conversation ID ──────────────────────────────
MessageSchema.statics.getConversationId = function(userId1, userId2) {
  // Sort so conversation ID is the same regardless of who sends first
  return [userId1.toString(), userId2.toString()].sort().join('_');
};

module.exports = mongoose.model('Message', MessageSchema);
