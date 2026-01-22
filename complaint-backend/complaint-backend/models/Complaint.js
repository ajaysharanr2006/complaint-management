const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a complaint title'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Please add a complaint description'],
    maxlength: [2000, 'Description cannot be more than 2000 characters']
  },
  location: {
    type: String,
    required: [true, 'Please add a location']
  },
  coordinates: {
    latitude: {
      type: Number,
      required: false
    },
    longitude: {
      type: Number,
      required: false
    }
  },
  attachments: [{
    type: String  // Store file paths
  }],
  category: {
    type: String,
    enum: ['water', 'electricity', 'sanitation', 'transport', 'uncategorized'],
    default: 'uncategorized'
  },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    default: 'medium'
  },
  sentiment: {
    type: String,
    enum: ['urgent', 'concerned', 'neutral', 'positive'],
    default: 'neutral'
  },
  mlConfidence: {
    type: Number,
    default: 0,
    min: 0,
    max: 1
  },
  estimatedResolutionTime: {
    type: Number,  // in hours
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'resolved', 'closed'],
    default: 'pending'
  },
  resolutionNotes: {
    type: String,
    default: ''
  },
  similarComplaints: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Complaint'
  }],
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  resolvedAt: {
    type: Date
  }
});

// Update the updatedAt timestamp before saving (NO next() parameter!)
complaintSchema.pre('save', function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Complaint', complaintSchema);