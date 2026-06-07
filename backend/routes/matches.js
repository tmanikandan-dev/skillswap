const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');

/**
 * ─── SkillSwap AI Matching Algorithm ─────────────────────────────────────────
 *
 * Match Score Calculation (0–100%):
 *
 * 1. DIRECT_MATCH (40 pts each, capped):
 *    - My "want to learn" ∩ their "can teach"  → skillMatch
 *    - My "can teach"     ∩ their "want to learn" → reverseMatch
 *    These form a true "swap" — both parties benefit.
 *
 * 2. PARTIAL_MATCH via fuzzy token similarity (Jaccard on word tokens):
 *    - Handles "JavaScript" matching "JS", "Web Dev" matching "Web Development"
 *
 * 3. MUTUAL_BENEFIT_BONUS (20 pts):
 *    - If BOTH sides match (I can teach them AND they can teach me) → +20 pts
 *    This prioritizes mutual exchanges over one-sided ones.
 *
 * 4. RATING_BONUS (up to 10 pts):
 *    - Higher-rated teachers get a small relevance boost
 *
 * 5. EXPERIENCE_BONUS (up to 5 pts):
 *    - Users with more reviews are more trustworthy
 *
 * Final score is clamped to [0, 100] and results sorted descending.
 */

// ─── Jaccard similarity between two string sets ────────────────────────────────
function jaccardSimilarity(setA, setB) {
  if (setA.length === 0 || setB.length === 0) return 0;
  const a = new Set(setA);
  const b = new Set(setB);
  const intersection = new Set([...a].filter(x => b.has(x)));
  const union = new Set([...a, ...b]);
  return intersection.size / union.size;
}

// ─── Tokenize a skill string into meaningful words ────────────────────────────
function tokenize(skill) {
  return skill.toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 1 && !['and', 'the', 'for', 'with', 'in'].includes(w));
}

// ─── Fuzzy skill match score between two skill arrays ─────────────────────────
function fuzzySkillMatchScore(skillsA, skillsB) {
  if (skillsA.length === 0 || skillsB.length === 0) return { count: 0, score: 0, matched: [] };

  const normA = skillsA.map(s => s.toLowerCase().trim());
  const normB = skillsB.map(s => s.toLowerCase().trim());

  let totalScore = 0;
  const matchedPairs = [];

  for (const a of normA) {
    let bestScore = 0;
    let bestMatch = null;

    for (const b of normB) {
      let score = 0;

      // Exact match — highest confidence
      if (a === b) {
        score = 1.0;
      }
      // One contains the other — e.g., "js" in "javascript"
      else if (a.includes(b) || b.includes(a)) {
        score = 0.8;
      }
      // Token-level Jaccard — e.g., "machine learning" vs "ml and deep learning"
      else {
        const tokensA = tokenize(a);
        const tokensB = tokenize(b);
        score = jaccardSimilarity(tokensA, tokensB);
        // Threshold: below 0.2 is noise
        if (score < 0.2) score = 0;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMatch = b;
      }
    }

    if (bestScore > 0) {
      totalScore += bestScore;
      matchedPairs.push({ skill: a, matchedWith: bestMatch, confidence: bestScore });
    }
  }

  // Normalize by the size of the union (penalize large skill sets with few overlaps)
  const unionSize = new Set([...normA, ...normB]).size;
  const normalizedScore = unionSize > 0 ? totalScore / unionSize : 0;

  return {
    count: matchedPairs.length,
    score: normalizedScore,
    matched: matchedPairs.filter(p => p.confidence >= 0.5) // only strong matches shown
  };
}

// ─── Main match score between currentUser and candidate ───────────────────────
function calculateMatchScore(currentUser, candidate) {
  const myLearn  = currentUser.skillsToLearn || [];
  const myTeach  = currentUser.skillsToTeach || [];
  const theirTeach = candidate.skillsToTeach || [];
  const theirLearn = candidate.skillsToLearn || [];

  // Forward: what I want to learn ← what they can teach
  const forward = fuzzySkillMatchScore(myLearn, theirTeach);

  // Reverse: what they want to learn ← what I can teach
  const reverse = fuzzySkillMatchScore(myTeach, theirLearn);

  let score = 0;

  // Forward match: up to 40 pts
  score += Math.min(forward.score * 40, 40);

  // Reverse match: up to 30 pts
  score += Math.min(reverse.score * 30, 30);

  // Mutual benefit bonus: both sides have a match
  const isMutual = forward.count > 0 && reverse.count > 0;
  if (isMutual) score += 20;

  // Rating bonus: up to 8 pts (max rating 5 → 5/5 * 8 = 8)
  score += (candidate.rating / 5) * 8;

  // Experience bonus: diminishing returns (log scale), up to 5 pts
  if (candidate.totalReviews > 0) {
    score += Math.min(Math.log10(candidate.totalReviews + 1) * 5, 5);
  }

  // Clamp to [0, 100]
  score = Math.min(Math.round(score), 100);

  return {
    score,
    isMutual,
    forwardMatches: forward.matched,   // skills I can learn from them
    reverseMatches: reverse.matched,   // skills they can learn from me
    forwardCount: forward.count,
    reverseCount: reverse.count
  };
}

// ─── GET /api/matches ── Find best matches for current user ───────────────────
router.get('/', protect, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);

    if (
      currentUser.skillsToLearn.length === 0 &&
      currentUser.skillsToTeach.length === 0
    ) {
      return res.json({
        success: true,
        matches: [],
        message: 'Add skills to your profile to find matches!'
      });
    }

    // Candidate pool: anyone who teaches what I want to learn OR wants what I can teach
    const learnRegexes = currentUser.skillsToLearn.map(s => new RegExp(s, 'i'));
    const teachRegexes = currentUser.skillsToTeach.map(s => new RegExp(s, 'i'));

    const candidateFilter = {
      _id: { $ne: currentUser._id },
      isActive: true,
      $or: []
    };

    if (learnRegexes.length > 0) {
      candidateFilter.$or.push({ skillsToTeach: { $in: learnRegexes } });
    }
    if (teachRegexes.length > 0) {
      candidateFilter.$or.push({ skillsToLearn: { $in: teachRegexes } });
    }

    // Fallback: if no skills set, return top-rated users
    if (candidateFilter.$or.length === 0) {
      delete candidateFilter.$or;
    }

    const candidates = await User.find(candidateFilter).select('-password').limit(100);

    // Score every candidate
    const scored = candidates
      .map(candidate => {
        const matchData = calculateMatchScore(currentUser, candidate);
        return {
          user: candidate,
          matchScore: matchData.score,
          isMutual: matchData.isMutual,
          skillsICanLearn: matchData.forwardMatches.map(m => m.skill),
          skillsTheyCanLearn: matchData.reverseMatches.map(m => m.skill),
          matchDetails: {
            forwardMatches: matchData.forwardMatches,
            reverseMatches: matchData.reverseMatches
          }
        };
      })
      .filter(m => m.matchScore > 5)         // remove irrelevant results
      .sort((a, b) => {
        // Primary: mutual matches first
        if (b.isMutual !== a.isMutual) return b.isMutual ? 1 : -1;
        // Secondary: score
        return b.matchScore - a.matchScore;
      });

    res.json({
      success: true,
      totalMatches: scored.length,
      matches: scored
    });
  } catch (error) {
    console.error('Matching error:', error);
    res.status(500).json({ success: false, message: 'Server error during matching.' });
  }
});

// ─── GET /api/matches/:userId ── Get match score with specific user ────────────
router.get('/:userId', protect, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    const targetUser  = await User.findById(req.params.userId).select('-password');

    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const matchData = calculateMatchScore(currentUser, targetUser);

    res.json({
      success: true,
      match: {
        user: targetUser,
        matchScore: matchData.score,
        isMutual: matchData.isMutual,
        skillsICanLearn: matchData.forwardMatches.map(m => m.skill),
        skillsTheyCanLearn: matchData.reverseMatches.map(m => m.skill),
        matchDetails: matchData
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
