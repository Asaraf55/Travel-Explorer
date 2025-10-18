# Trip Planner 🌍

A beautiful trip planning application that helps you discover destinations, view photos, check weather, and find hotels worldwide.

## 🚀 Quick Setup

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/trip-planner.git
cd trip-planner
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up Environment Variables
```bash
# Copy the template file
cp env.template.js env.js
```

### 4. Get Your API Keys
You need free API keys from these services:

- **Geoapify**: https://www.geoapify.com/ (for location data)
- **Unsplash**: https://unsplash.com/developers (for photos)
- **OpenWeatherMap**: https://openweathermap.org/api (for weather)
- **RapidAPI**: https://rapidapi.com/ (for hotels)

### 5. Configure Your Keys
Open `env.js` and replace the placeholder values:

```javascript
const dotenv = {
  GEOAPIFY_KEY: "your_actual_geoapify_key_here",
  UNSPLASH_KEY: "your_actual_unsplash_key_here", 
  OPENWEATHER_KEY: "your_actual_openweather_key_here",
  RAPIDAPI_KEY: "your_actual_rapidapi_key_here",
  RAPIDAPI_HOST: "booking-com15.p.rapidapi.com"
};
```

### 6. Run the Application
```bash
# Using Python
python -m http.server 8000

# Or using Node.js
npx serve .
```

Open your browser to `http://localhost:8000`

## 🔒 Security Notes

- `env.js` contains your API keys and is **NOT uploaded to GitHub**
- Your keys are loaded using `process.env.GEOAPIFY_KEY` format
- For production, set up API key restrictions in provider dashboards

## 📁 Project Structure

```
trip-planner/
├── index.html          # Main homepage
├── trip.html          # Trip planning page  
├── script.js          # Uses process.env variables
├── trip.js            # Uses process.env variables
├── env.template.js    # Template (uploaded to GitHub)
├── env.js             # Your keys (gitignored)
├── style.css          # Styling
└── package.json       # Dependencies
```

## ✨ Features

- 🔍 **Search destinations** worldwide
- 🖼️ **Photo gallery** of attractions  
- 🌤️ **Weather information** 
- 🏨 **Hotel discovery**
- 📝 **Trip planning** with itinerary table

## 🛠️ Technologies

- Vanilla JavaScript (ES6+)
- HTML5/CSS3
- Geoapify API
- Unsplash API  
- OpenWeatherMap API
- RapidAPI

## 📋 Usage

1. **Homepage**: Search destinations, view photos, check weather
2. **Trip Plan**: Search attractions and build your itinerary
3. All data loads dynamically using your API keys via `process.env`

## 🚀 Deployment

**⚠️ Important**: This is a client-side app. API keys will be visible to website visitors.

For secure production deployment, consider:
- Backend API proxy
- Serverless functions  
- API key restrictions by domain

## 🤝 Contributing

1. Fork the repo
2. Create feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`  
4. Push to branch: `git push origin feature-name`
5. Submit pull request

## 📄 License

MIT License

---

**Happy Trip Planning! ✈️🗺️**