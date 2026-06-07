const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const SessionRequest = require('../models/SessionRequest');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// ─── POST /api/requests ── Send a session request ─────────────────────────────
router.post('/', protect, [
  body('receiverId').notEmpty().withMessage('Receiver ID is required'),
  body('skillOffered').trim().notEmpty().withMessage('Skill offered is required'),
  body('skillRequested').trim().notEmpty().withMessage('Skill requested is required'),
  body('message').optional().isLength({ max: 500 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { receiverId, skillOffered, skillRequested, message } = req.body;

  try {
    if (receiverId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You can't send a request to yourself." });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ success: false, message: 'Receiver not found.' });
    }

    // Check for existing pending request
    const existing = await SessionRequest.findOne({
      sender: req.user._id,
      receiver: receiverId,
      status: 'pending'
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending request with this user.'
      });
    }

    const request = await SessionRequest.create({
      sender: req.user._id,
      receiver: receiverId,
      skillOffered,
      skillRequested,
      message: message || ''
    });

    await request.populate(['sender', 'receiver']);

    res.status(201).json({
      success: true,
      message: 'Session request sent successfully!',
      request
    });
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET /api/requests/sent ── My outgoing requests ──────────────────────────
router.get('/sent', protect, async (req, res) => {
  try {
    const requests = await SessionRequest.find({ sender: req.user._id })
      .populate('receiver', 'name email profilePicture rating skillsToTeach skillsToLearn')
      .sort({ createdAt: -1 });

    res.json({ success: true, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET /api/requests/received ── My incoming requests ──────────────────────
router.get('/received', protect, async (req, res) => {
  try {
    const requests = await SessionRequest.find({ receiver: req.user._id })
      .populate('sender', 'name email profilePicture rating skillsToTeach skillsToLearn')
      .sort({ createdAt: -1 });

    res.json({ success: true, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── PATCH /api/requests/:id/status ── Update request status ─────────────────
router.patch('/:id/status', protect, [
  body('status').isIn(['accepted', 'rejected', 'completed'])
    .withMessage('Status must be accepted, rejected, or completed')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const request = await SessionRequest.findById(req.params.id)
      .populate('sender', 'name email profilePicture')
      .populate('receiver', 'name email profilePicture');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    const { status } = req.body;
    const userId = req.user._id.toString();
    const senderId = request.sender._id.toString();
    const receiverId = request.receiver._id.toString();

    // Authorization: only receiver can accept/reject; either party can mark complete
    if (status === 'accepted' || status === 'rejected') {
      if (userId !== receiverId) {
        return res.status(403).json({ success: false, message: 'Only the receiver can accept or reject requests.' });
      }
    }
    if (status === 'completed') {
      if (userId !== senderId && userId !== receiverId) {
        return res.status(403).json({ success: false, message: 'Unauthorized.' });
      }
      if (request.status !== 'accepted') {
        return res.status(400).json({ success: false, message: 'Only accepted sessions can be marked as completed.' });
      }
    }

    request.status = status;
    await request.save();

    res.json({
      success: true,
      message: `Request ${status} successfully!`,
      request
    });
  } catch (error) {
    console.error('Update request error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── DELETE /api/requests/:id ── Cancel a pending request ─────────────────────
router.delete('/:id', protect, async (req, res) => {
  try {
    const request = await SessionRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }
    if (request.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Can only cancel pending requests.' });
    }

    await request.deleteOne();
    res.json({ success: true, message: 'Request cancelled.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
