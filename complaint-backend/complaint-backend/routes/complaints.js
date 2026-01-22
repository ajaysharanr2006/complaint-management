const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const { protect } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');
const { validateComplaint } = require('../middleware/validator');
const { analyzeComplaint } = require('../utils/mlIntegration');
const { sendNotification } = require('../utils/notifications');
const fileUpload = require('../middleware/fileUpload');

// @route   POST /api/complaints
// @desc    Submit a new complaint (with optional file attachments)
// @access  Private (Citizen)
router.post('/', protect, fileUpload, validateComplaint, async (req, res) => {
  try {
    const { title, description, location, coordinates } = req.body;

    // Get file paths if files were uploaded
    const attachments = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];

    // Call AI/ML service to analyze the complaint
    console.log('🤖 Calling AI service for text:', description.substring(0, 50) + '...');
    const aiAnalysis = await analyzeComplaint(description);
    console.log('✅ AI Response received:', aiAnalysis);

    // Create complaint with AI analysis
    const complaint = await Complaint.create({
      title,
      description,
      location,
      coordinates: coordinates ? {
        latitude: coordinates.latitude,
        longitude: coordinates.longitude
      } : undefined,
      attachments, // Save file paths
      category: aiAnalysis.category,
      priority: aiAnalysis.priority,
      sentiment: aiAnalysis.sentiment,
      mlConfidence: aiAnalysis.confidence,
      estimatedResolutionTime: aiAnalysis.estimatedResolutionTime,
      submittedBy: req.user._id
    });

    // Send notification to user
    await sendNotification(req.user.email, 'complaint_submitted', {
      complaintId: complaint._id,
      title: complaint.title
    });

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      data: complaint
    });
  } catch (error) {
    console.error('❌ Error submitting complaint:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error submitting complaint'
    });
  }
});

// @route   GET /api/complaints
// @desc    Get complaints (all for admin, own for citizen)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { status, category, priority, search } = req.query;

    // Build query
    let query = {};

    // If citizen, only show their complaints
    if (req.user.role === 'citizen') {
      query.submittedBy = req.user._id;
    }

    // Apply filters
    if (status) query.status = status;
    if (category) query.category = category;
    if (priority) query.priority = priority;

    // Search in title and description
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const complaints = await Complaint.find(query)
      .populate('submittedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: complaints.length,
      data: complaints
    });
  } catch (error) {
    console.error('Error fetching complaints:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching complaints'
    });
  }
});

// @route   GET /api/complaints/:id
// @desc    Get single complaint
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('submittedBy', 'name email');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    // Check if citizen is trying to access someone else's complaint
    if (req.user.role === 'citizen' && 
        complaint.submittedBy._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this complaint'
      });
    }

    res.json({
      success: true,
      data: complaint
    });
  } catch (error) {
    console.error('Error fetching complaint:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching complaint'
    });
  }
});

// @route   PUT /api/complaints/:id/status
// @desc    Update complaint status
// @access  Private (Admin only)
router.put('/:id/status', protect, checkRole('admin'), async (req, res) => {
  try {
    const { status, resolutionNotes } = req.body;

    const complaint = await Complaint.findById(req.params.id)
      .populate('submittedBy', 'email');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    // Update status
    complaint.status = status;
    if (resolutionNotes) {
      complaint.resolutionNotes = resolutionNotes;
    }
    if (status === 'resolved' || status === 'closed') {
      complaint.resolvedAt = Date.now();
    }

    await complaint.save();

    // Send notification to citizen
    await sendNotification(complaint.submittedBy.email, 'status_updated', {
      complaintId: complaint._id,
      title: complaint.title,
      status: status
    });

    res.json({
      success: true,
      message: 'Complaint status updated',
      data: complaint
    });
  } catch (error) {
    console.error('Error updating complaint:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating complaint'
    });
  }
});

// @route   GET /api/complaints/:id/similar
// @desc    Get similar complaints
// @access  Private
router.get('/:id/similar', protect, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    // Find similar complaints (same category and location)
    const similarComplaints = await Complaint.find({
      _id: { $ne: complaint._id },
      category: complaint.category,
      location: { $regex: complaint.location.split(',')[0], $options: 'i' }
    })
      .limit(5)
      .select('title description status priority createdAt')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: similarComplaints.length,
      data: similarComplaints
    });
  } catch (error) {
    console.error('Error finding similar complaints:', error);
    res.status(500).json({
      success: false,
      message: 'Error finding similar complaints'
    });
  }
});

module.exports = router;