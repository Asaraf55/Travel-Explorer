// Load environment variables using dotenv
require('dotenv').config();

// Export configuration object with environment variables
const config = {
  GEOAPIFY_KEY: process.env.GEOAPIFY_KEY,
  UNSPLASH_KEY: process.env.UNSPLASH_KEY,
  OPENWEATHER_KEY: process.env.OPENWEATHER_KEY,
  RAPIDAPI_KEY: process.env.RAPIDAPI_KEY,
  RAPIDAPI_HOST: process.env.RAPIDAPI_HOST || "booking-com15.p.rapidapi.com"
};

// For browser environments, make config available globally
if (typeof window !== 'undefined') {
  window.process = window.process || {};
  window.process.env = config;
  window.CONFIG = config;
}

// For Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = config;
}

console.log('Environment variables loaded successfully');
