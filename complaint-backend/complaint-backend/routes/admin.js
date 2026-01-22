const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', protect, checkRole('admin'), async (req, res) => {
  try {
    // Get counts
    const totalComplaints = await Complaint.countDocuments();
    const pendingComplaints = await Complaint.countDocuments({ status: 'pending' });
    const resolvedComplaints = await Complaint.countDocuments({ status: 'resolved' });
    const inProgressComplaints = await Complaint.countDocuments({ status: 'in-progress' });

    // Get complaints by category
    const complaintsByCategory = await Complaint.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get complaints by priority
    const complaintsByPriority = await Complaint.aggregate([
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent complaints
    const recentComplaints = await Complaint.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('submittedBy', 'name email');

    // Average resolution time
    const resolvedWithTime = await Complaint.find({
      status: 'resolved',
      resolvedAt: { $exists: true }
    });

    let avgResolutionTime = 0;
    if (resolvedWithTime.length > 0) {
      const totalTime = resolvedWithTime.reduce((acc, complaint) => {
        const timeInHours = (complaint.resolvedAt - complaint.createdAt) / (1000 * 60 * 60);
        return acc + timeInHours;
      }, 0);
      avgResolutionTime = Math.round(totalTime / resolvedWithTime.length);
    }

    res.json({
      success: true,
      data: {
        overview: {
          total: totalComplaints,
          pending: pendingComplaints,
          inProgress: inProgressComplaints,
          resolved: resolvedComplaints,
          avgResolutionTime: `${avgResolutionTime} hours`
        },
        byCategory: complaintsByCategory,
        byPriority: complaintsByPriority,
        recentComplaints
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data'
    });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private (Admin only)
router.get('/users', protect, checkRole('admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password');
    
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching users'
    });
  }
});

// @route   PUT /api/admin/complaints/:id/assign
// @desc    Assign complaint to an admin
// @access  Private (Admin only)
router.put('/complaints/:id/assign', protect, checkRole('admin'), async (req, res) => {
  try {
    const { assignedTo } = req.body;

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    complaint.assignedTo = assignedTo;
    await complaint.save();

    res.json({
      success: true,
      message: 'Complaint assigned successfully',
      data: complaint
    });
  } catch (error) {
    console.error('Error assigning complaint:', error);
    res.status(500).json({
      success: false,
      message: 'Error assigning complaint'
    });
  }
});

// @route   GET /api/admin/reports
// @desc    Get reports and analytics
// @access  Private (Admin only)
router.get('/reports', protect, checkRole('admin'), async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query;

    // Build query
    let query = {};
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    if (category) {
      query.category = category;
    }

    const complaints = await Complaint.find(query);

    // Generate statistics
    const stats = {
      total: complaints.length,
      byStatus: {},
      byCategory: {},
      byPriority: {},
      avgResolutionTime: 0
    };

    complaints.forEach(c => {
      stats.byStatus[c.status] = (stats.byStatus[c.status] || 0) + 1;
      stats.byCategory[c.category] = (stats.byCategory[c.category] || 0) + 1;
      stats.byPriority[c.priority] = (stats.byPriority[c.priority] || 0) + 1;
    });

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error generating reports:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating reports'
    });
  }
});

module.exports = router;