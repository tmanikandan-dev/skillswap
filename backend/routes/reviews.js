const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Review = require('../models/Review');
const SessionRequest = require('../models/SessionRequest');
const { protect } = require('../middleware/auth');

// ─── POST /api/reviews ── Leave a review for a completed session ───────────────
router.post('/', protect, [
  body('sessionId').notEmpty().withMessage('Session ID is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1–5'),
  body('comment').optional().isLength({ max: 1000 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { sessionId, rating, comment } = req.body;
  const reviewerId = req.user._id.toString();

  try {
    const session = await SessionRequest.findById(sessionId)
      .populate('sender', 'name')
      .populate('receiver', 'name');

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    if (session.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only review completed sessions.' });
    }

    const senderId   = session.sender._id.toString();
    const receiverId = session.receiver._id.toString();

    if (reviewerId !== senderId && reviewerId !== receiverId) {
      return res.status(403).json({ success: false, message: 'You are not part of this session.' });
    }

    // Determine who is being reviewed and which skill
    const isReviewer_Sender = reviewerId === senderId;

    // Prevent double review
    if (isReviewer_Sender && session.senderReviewed) {
      return res.status(409).json({ success: false, message: 'You have already reviewed this session.' });
    }
    if (!isReviewer_Sender && session.receiverReviewed) {
      return res.status(409).json({ success: false, message: 'You have already reviewed this session.' });
    }

    const revieweeId = isReviewer_Sender ? receiverId : senderId;
    const skillReviewed = isReviewer_Sender ? session.skillRequested : session.skillOffered;

    const review = await Review.create({
      reviewer: reviewerId,
      reviewee: revieweeId,
      session: sessionId,
      rating,
      comment: comment || '',
      skillReviewed
    });

    // Mark reviewed flag on session
    if (isReviewer_Sender) {
      session.senderReviewed = true;
    } else {
      session.receiverReviewed = true;
    }
    await session.save();

    await review.populate(['reviewer', 'reviewee']);

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully!',
      review
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'You already reviewed this session.' });
    }
    console.error('Review error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET /api/reviews/user/:userId ── Get all reviews for a user ──────────────
router.get('/user/:userId', protect, async (req, res) => {
  try {
    const reviews = await Review.find({ reviewee: req.params.userId })
      .populate('reviewer', 'name profilePicture')
      .sort({ createdAt: -1 });

    res.json({ success: true, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
