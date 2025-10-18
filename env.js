// Environment Variables Configuration
// This file simulates dotenv functionality for client-side applications
// Replace the values below with your actual API keys

// Load environment variables from .env format
const dotenv = {
  // Geoapify API key for geocoding and places
  // Get your free key from: https://www.geoapify.com/
  GEOAPIFY_KEY: "4be3af76520c4f2cae8a3a576eab4d3d",

  // Unsplash API key for photos
  // Get your free key from: https://unsplash.com/developers
  UNSPLASH_KEY: "ME8DWsnkwE_7p7vxQQjhKy47WrxyAnr5e5HGDD9lMQY",

  // OpenWeatherMap API key for weather data
  // Get your free key from: https://openweathermap.org/api
  OPENWEATHER_KEY: "50a3c70cce5dd0b81ca2fefcde83a954",

  // RapidAPI key for booking.com hotels
  // Get your key from: https://rapidapi.com/
  RAPIDAPI_KEY: "7489e21443msh90f8b3df4554725p1a9ec6jsnf13cf901e212",

  // RapidAPI host
  RAPIDAPI_HOST: "booking-com15.p.rapidapi.com"
};

// Create process.env object for browser compatibility
if (typeof window !== 'undefined') {
  // Browser environment
  window.process = window.process || {};
  window.process.env = window.process.env || {};

  // Add environment variables to process.env
  Object.keys(dotenv).forEach(key => {
    window.process.env[key] = dotenv[key];
  });

  // Also make available as global variable for debugging
  window.ENV = dotenv;
} else {
  // Node.js environment (if ever needed)
  Object.keys(dotenv).forEach(key => {
    process.env[key] = dotenv[key];
  });
}

// Log successful loading
console.log("✅ Environment variables loaded:", Object.keys(dotenv));

/*
IMPORTANT SECURITY NOTES:
1. This file contains your actual API keys
2. This file should NOT be committed to GitHub
3. Add this file to .gitignore
4. In client-side apps, API keys will be visible to website visitors
5. For production security, consider:
   - Using API key restrictions (domain/IP whitelist)
   - Implementing rate limiting
   - Creating a backend API to proxy requests
   - Using serverless functions to hide keys

SETUP INSTRUCTIONS:
1. Make sure this file is listed in .gitignore
2. Your JavaScript can now use process.env.GEOAPIFY_KEY etc.
3. Set up API key restrictions in your provider dashboards
*/
