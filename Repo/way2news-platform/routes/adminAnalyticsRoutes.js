const express = require('express');
const router = express.Router();

const News = require('../models/News');
const User = require('../models/User');

// FIXED import
const { protect, authorizeRoles } = require('../middleware/authMiddleware');


/* ============================================================
   📊 1️⃣ OVERVIEW STATS (Admin Only)
============================================================ */
router.get('/overview', protect, authorizeRoles('admin'), async (req, res) => {
  try {
    const [users, news, totals] = await Promise.all([
      User.countDocuments(),
      News.countDocuments({ status: 'published' }),
      News.aggregate([
        {
          $group: {
            _id: null,
            totalViews: { $sum: "$views" },
            totalImpressions: { $sum: "$impressions" },
            totalShares: { $sum: "$shares" },
            totalBookmarks: { $sum: "$bookmarks" },
          },
        },
      ]),
    ]);

    res.json({
      totalUsers: users,
      totalNews: news,
      totalViews: totals[0]?.totalViews || 0,
      totalImpressions: totals[0]?.totalImpressions || 0,
      totalShares: totals[0]?.totalShares || 0,
      totalBookmarks: totals[0]?.totalBookmarks || 0,
    });
  } catch (err) {
    console.error('❌ Error fetching overview:', err);
    res.status(500).json({ message: 'Error fetching overview stats' });
  }
});


/* ============================================================
   🏆 2️⃣ TOP CATEGORIES (By Views)
============================================================ */
router.get('/top-categories', protect, authorizeRoles('admin'), async (req, res) => {
  try {
    const categories = await News.aggregate([
      { $match: { status: 'published' } },
      {
        $group: {
          _id: "$category",
          totalViews: { $sum: "$views" },
          totalImpressions: { $sum: "$impressions" },
        },
      },
      { $sort: { totalViews: -1 } },
      { $limit: 8 },
    ]);

    res.json(
      categories.map(c => ({
        name: c._id,
        totalViews: c.totalViews,
        totalImpressions: c.totalImpressions,
      }))
    );
  } catch (err) {
    console.error('❌ Error fetching top categories:', err);
    res.status(500).json({ message: 'Error fetching top categories' });
  }
});


/* ============================================================
   🔥 3️⃣ TOP ARTICLES (By Views)
============================================================ */
router.get('/top-articles', protect, authorizeRoles('admin'), async (req, res) => {
  try {
    const topArticles = await News.find({ status: 'published' })
      .sort({ views: -1 })
      .limit(10)
      .select('title category views impressions');

    res.json(topArticles);
  } catch (err) {
    console.error('❌ Error fetching top articles:', err);
    res.status(500).json({ message: 'Error fetching top articles' });
  }
});

module.exports = router;
