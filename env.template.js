// Environment Variables Configuration Template
// Copy this file to 'env.js' and replace the placeholder values with your actual API keys
// This file simulates dotenv functionality for client-side applications

// Load environment variables from .env format
const dotenv = {
  // Geoapify API key for geocoding and places
  // Get your free key from: https://www.geoapify.com/
  GEOAPIFY_KEY: "your_geoapify_api_key_here",

  // Unsplash API key for photos
  // Get your free key from: https://unsplash.com/developers
  UNSPLASH_KEY: "your_unsplash_api_key_here",

  // OpenWeatherMap API key for weather data
  // Get your free key from: https://openweathermap.org/api
  OPENWEATHER_KEY: "your_openweather_api_key_here",

  // RapidAPI key for booking.com hotels
  // Get your key from: https://rapidapi.com/
  RAPIDAPI_KEY: "your_rapidapi_key_here",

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
SETUP INSTRUCTIONS:
1. Copy this file to 'env.js'
2. Replace all "your_*_key_here" values with your actual API keys
3. Make sure 'env.js' is listed in .gitignore
4. Your JavaScript can now use process.env.GEOAPIFY_KEY etc.

GET YOUR API KEYS FROM:
- Geoapify: https://www.geoapify.com/
- Unsplash: https://unsplash.com/developers
- OpenWeatherMap: https://openweathermap.org/api
- RapidAPI: https://rapidapi.com/

IMPORTANT SECURITY NOTES:
1. This file will contain your actual API keys
2. The 'env.js' file should NOT be committed to GitHub
3. In client-side apps, API keys will be visible to website visitors
4. For production security, consider:
   - Using API key restrictions (domain/IP whitelist)
   - Implementing rate limiting
   - Creating a backend API to proxy requests
   - Using serverless functions to hide keys

USAGE:
After setting up, you can use environment variables in your JavaScript:
- process.env.GEOAPIFY_KEY
- process.env.UNSPLASH_KEY
- process.env.OPENWEATHER_KEY
- process.env.RAPIDAPI_KEY
*/
