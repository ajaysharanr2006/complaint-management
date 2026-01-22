const axios = require('axios');

// Analyze complaint using AI/ML service
const analyzeComplaint = async (complaintText) => {
  try {
    console.log('🤖 Calling AI service for analysis...');
    
    // Call the Flask AI service
    const response = await axios.post(
      `${process.env.ML_SERVICE_URL}/analyze`,
      { text: complaintText },
      { 
        timeout: 10000, // 10 second timeout
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    const aiResult = response.data;
    console.log('✅ AI Analysis received:', aiResult);

    // Parse estimatedResolutionTime if it's a string like "43 hours"
    let resolutionTime = null;
    // FIXED: Use underscore version from ML service
    const timeField = aiResult.estimated_resolution_time || aiResult.estimatedResolutionTime;
    
    if (timeField) {
      if (typeof timeField === 'string') {
        // Extract number from string like "43 hours" or "2 days"
        const match = timeField.match(/\d+/);
        resolutionTime = match ? parseInt(match[0]) : null;
        
        // If it says "days", convert to hours
        if (timeField.includes('day')) {
          resolutionTime = resolutionTime * 24;
        }
      } else if (typeof timeField === 'number') {
        resolutionTime = timeField;
      }
    }

    // Validate and return results
    return {
      category: validateCategory(aiResult.category),
      priority: validatePriority(aiResult.priority),
      sentiment: validateSentiment(aiResult.sentiment),
      mlConfidence: validateConfidence(aiResult.confidence),
      estimatedResolutionTime: resolutionTime,
      similarComplaints: aiResult.similar_complaints || [] // ADDED: Similar complaints support
    };

  } catch (error) {
    console.error('❌ AI service error:', error.message);
    
    // If AI service is down, use simple keyword-based fallback
    console.log('⚠️  Using fallback categorization...');
    return fallbackAnalysis(complaintText);
  }
};

// Validate category (ensure it's one of the allowed values)
// FIXED: Convert to lowercase first!
const validateCategory = (category) => {
  const validCategories = ['water', 'electricity', 'sanitation', 'transport'];
  const normalized = (category || 'uncategorized').toLowerCase(); // ← ADDED toLowerCase()
  return validCategories.includes(normalized) ? normalized : 'uncategorized';
};

// Validate priority
// FIXED: Convert to lowercase first!
const validatePriority = (priority) => {
  const validPriorities = ['high', 'medium', 'low'];
  const normalized = (priority || 'medium').toLowerCase(); // ← ADDED toLowerCase()
  return validPriorities.includes(normalized) ? normalized : 'medium';
};

// Validate sentiment
// FIXED: Convert to lowercase first!
const validateSentiment = (sentiment) => {
  const validSentiments = ['urgent', 'concerned', 'neutral', 'positive'];
  const normalized = (sentiment || 'neutral').toLowerCase(); // ← ADDED toLowerCase()
  return validSentiments.includes(normalized) ? normalized : 'neutral';
};

// Validate confidence score
const validateConfidence = (confidence) => {
  if (typeof confidence === 'number' && confidence >= 0 && confidence <= 1) {
    return confidence;
  }
  return 0.8; // CHANGED: Default to 0.8 instead of 0 for better UX
};

// Fallback analysis using simple keyword matching
const fallbackAnalysis = (text) => {
  const lowerText = text.toLowerCase();
  
  let category = 'uncategorized';
  let priority = 'medium';
  let sentiment = 'neutral';
  let estimatedTime = 48; // default 48 hours

  // Category detection
  if (lowerText.includes('water') || lowerText.includes('supply') || lowerText.includes('leak') || lowerText.includes('pipe')) {
    category = 'water';
  } else if (lowerText.includes('electricity') || lowerText.includes('power') || lowerText.includes('outage') || lowerText.includes('light')) {
    category = 'electricity';
  } else if (lowerText.includes('garbage') || lowerText.includes('waste') || lowerText.includes('sanitation') || lowerText.includes('drain') || lowerText.includes('sewage')) {
    category = 'sanitation';
  } else if (lowerText.includes('road') || lowerText.includes('traffic') || lowerText.includes('transport') || lowerText.includes('bus')) {
    category = 'transport';
  }

  // Priority detection
  if (lowerText.includes('urgent') || lowerText.includes('emergency') || lowerText.includes('immediate') || lowerText.includes('critical')) {
    priority = 'high';
    sentiment = 'urgent';
    estimatedTime = 24;
  } else if (lowerText.includes('soon') || lowerText.includes('important') || lowerText.includes('serious')) {
    priority = 'medium';
    sentiment = 'concerned';
    estimatedTime = 48;
  } else {
    priority = 'low';
    sentiment = 'neutral';
    estimatedTime = 72;
  }

  console.log('📋 Fallback analysis result:', { category, priority, sentiment });

  return {
    category,
    priority,
    sentiment,
    mlConfidence: 0.3, // Low confidence for fallback
    estimatedResolutionTime: estimatedTime,
    similarComplaints: [] // ADDED: Empty array for consistency
  };
};

module.exports = { analyzeComplaint };