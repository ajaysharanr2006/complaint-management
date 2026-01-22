const validator = require('validator');

// Validate registration input
const validateRegister = (req, res, next) => {
  const { name, email, password } = req.body;
  
  // Check if all fields are provided
  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide all required fields'
    });
  }
  
  // Validate email format
  if (!validator.isEmail(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email'
    });
  }
  
  // Validate password length
  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters'
    });
  }
  
  // Sanitize inputs
  req.body.name = validator.escape(name.trim());
  req.body.email = validator.normalizeEmail(email);
  
  next();
};

// Validate login input
const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide email and password'
    });
  }
  
  if (!validator.isEmail(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email'
    });
  }
  
  req.body.email = validator.normalizeEmail(email);
  
  next();
};

// Validate complaint input
const validateComplaint = (req, res, next) => {
  const { title, description, location } = req.body;
  
  if (!title || !description || !location) {
    return res.status(400).json({
      success: false,
      message: 'Please provide title, description, and location'
    });
  }
  
  // Sanitize inputs to prevent XSS (but don't escape, just trim)
  req.body.title = title.trim();
  req.body.description = description.trim();
  req.body.location = location.trim();
  
  // If coordinates are provided, validate them
  if (req.body.coordinates) {
    const { latitude, longitude } = req.body.coordinates;
    
    if (latitude !== undefined && (latitude < -90 || latitude > 90)) {
      return res.status(400).json({
        success: false,
        message: 'Latitude must be between -90 and 90'
      });
    }
    
    if (longitude !== undefined && (longitude < -180 || longitude > 180)) {
      return res.status(400).json({
        success: false,
        message: 'Longitude must be between -180 and 180'
      });
    }
  }
  
  next();
};

module.exports = { validateRegister, validateLogin, validateComplaint };