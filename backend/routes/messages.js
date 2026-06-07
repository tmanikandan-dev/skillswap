const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// ─── POST /api/messages ── Send a message ─────────────────────────────────────
router.post('/', protect, [
  body('receiverId').notEmpty().withMessage('Receiver ID is required'),
  body('content').trim().notEmpty().withMessage('Message content is required')
    .isLength({ max: 2000 }).withMessage('Message too long')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { receiverId, content } = req.body;

  try {
    if (receiverId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "Can't message yourself." });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ success: false, message: 'Receiver not found.' });
    }

    const conversationId = Message.getConversationId(req.user._id, receiverId);

    const message = await Message.create({
      sender: req.user._id,
      receiver: receiverId,
      content,
      conversationId
    });

    await message.populate('sender', 'name profilePicture');

    res.status(201).json({ success: true, message });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET /api/messages/:userId ── Get conversation with a user ────────────────
router.get('/:userId', protect, async (req, res) => {
  try {
    const conversationId = Message.getConversationId(req.user._id, req.params.userId);

    const messages = await Message.find({ conversationId })
      .populate('sender', 'name profilePicture')
      .sort({ createdAt: 1 });   // oldest first

    // Mark received messages as read
    await Message.updateMany(
      { conversationId, receiver: req.user._id, read: false },
      { $set: { read: true } }
    );

    res.json({ success: true, messages });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET /api/messages ── Get all conversations (inbox) ───────────────────────
router.get('/', protect, async (req, res) => {
  try {
    // Find all unique conversations the user is part of
    const userId = req.user._id;

    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [{ sender: userId }, { receiver: userId }]
        }
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$conversationId',
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$receiver', userId] }, { $eq: ['$read', false] }] },
                1, 0
              ]
            }
          }
        }
      },
      { $sort: { 'lastMessage.createdAt': -1 } }
    ]);

    // Populate the other user for each conversation
    const populated = await Promise.all(
      conversations.map(async conv => {
        const lastMsg = conv.lastMessage;
        const otherId = lastMsg.sender.toString() === userId.toString()
          ? lastMsg.receiver
          : lastMsg.sender;

        const otherUser = await User.findById(otherId).select('name profilePicture rating');
        return {
          conversationId: conv._id,
          otherUser,
          lastMessage: lastMsg,
          unreadCount: conv.unreadCount
        };
      })
    );

    res.json({ success: true, conversations: populated });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
