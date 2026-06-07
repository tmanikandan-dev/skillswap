const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// ─── GET /api/users ── Browse all users with search & filter ──────────────────
router.get('/', protect, async (req, res) => {
  try {
    const { search, teachSkill, learnSkill, page = 1, limit = 12 } = req.query;

    const filter = {
      _id: { $ne: req.user._id },   // exclude self
      isActive: true
    };

    // Text search on name, skills
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { skillsToTeach: regex },
        { skillsToLearn: regex },
        { bio: regex }
      ];
    }

    // Filter by skill they teach
    if (teachSkill && teachSkill.trim()) {
      filter.skillsToTeach = new RegExp(teachSkill.trim(), 'i');
    }

    // Filter by skill they want to learn
    if (learnSkill && learnSkill.trim()) {
      filter.skillsToLearn = new RegExp(learnSkill.trim(), 'i');
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await User.countDocuments(filter);

    const users = await User.find(filter)
      .select('-password')
      .sort({ rating: -1, totalReviews: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      users,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Browse users error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── GET /api/users/:id ── Get single user profile ────────────────────────────
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.json({ success: true, user });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ─── PUT /api/users/profile ── Update own profile ─────────────────────────────
router.put('/profile', protect, [
  body('name').optional().trim()
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('bio').optional()
    .isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters'),
  body('location').optional()
    .isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters'),
  body('skillsToTeach').optional()
    .isArray().withMessage('skillsToTeach must be an array'),
  body('skillsToLearn').optional()
    .isArray().withMessage('skillsToLearn must be an array')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { name, bio, location, skillsToTeach, skillsToLearn, profilePicture } = req.body;

    const updateFields = {};
    if (name !== undefined) updateFields.name = name;
    if (bio !== undefined) updateFields.bio = bio;
    if (location !== undefined) updateFields.location = location;
    if (profilePicture !== undefined) updateFields.profilePicture = profilePicture;

    // Normalize skills: trim whitespace, remove empty strings, deduplicate
    if (skillsToTeach !== undefined) {
      updateFields.skillsToTeach = [
        ...new Set(skillsToTeach.map(s => s.trim()).filter(s => s.length > 0))
      ];
    }
    if (skillsToLearn !== undefined) {
      updateFields.skillsToLearn = [
        ...new Set(skillsToLearn.map(s => s.trim()).filter(s => s.length > 0))
      ];
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
