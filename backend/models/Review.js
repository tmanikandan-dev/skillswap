const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  // who wrote the review
  reviewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // who is being reviewed
  reviewee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // the session this review is linked to
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SessionRequest',
    required: true
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5']
  },
  comment: {
    type: String,
    maxlength: [1000, 'Review cannot exceed 1000 characters'],
    default: ''
  },
  skillReviewed: {
    type: String,
    required: true,
    trim: true
  }
}, {
  timestamps: true
});

// ─── One review per person per session ─────────────────────────────────────────
ReviewSchema.index({ reviewer: 1, session: 1 }, { unique: true });

// ─── After save: recalculate reviewee's average rating ────────────────────────
ReviewSchema.statics.calculateAverageRating = async function(revieweeId) {
  const User = mongoose.model('User');
  const stats = await this.aggregate([
    { $match: { reviewee: revieweeId } },
    {
      $group: {
        _id: '$reviewee',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 }
      }
    }
  ]);

  if (stats.length > 0) {
    await User.findByIdAndUpdate(revieweeId, {
      rating: Math.round(stats[0].avgRating * 10) / 10,  // round to 1 decimal
      totalReviews: stats[0].count
    });
  } else {
    await User.findByIdAndUpdate(revieweeId, { rating: 0, totalReviews: 0 });
  }
};

ReviewSchema.post('save', async function() {
  await this.constructor.calculateAverageRating(this.reviewee);
});

module.exports = mongoose.model('Review', ReviewSchema);
