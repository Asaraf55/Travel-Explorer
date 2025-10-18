// ---------------- CONFIG ----------------
// API keys are loaded from env.js using process.env
// Make sure env.js is loaded before this script

const CACHE = {
  coords: {},
  photos: {},
  attractions: {},
};

const FALLBACK_ATTRACTIONS = {
  paris: [
    { name: "Eiffel Tower", area: "7th Arrondissement" },
    { name: "Louvre Museum", area: "1st Arrondissement" },
    { name: "Notre-Dame Cathedral", area: "Île de la Cité" },
    { name: "Montmartre", area: "18th Arrondissement" },
    { name: "Seine River Cruise", area: "Quai Branly" },
  ],
  london: [
    { name: "Big Ben", area: "Westminster" },
    { name: "London Eye", area: "South Bank" },
    { name: "Tower of London", area: "Tower Hill" },
    { name: "Buckingham Palace", area: "Westminster" },
    { name: "British Museum", area: "Bloomsbury" },
  ],
  newyork: [
    { name: "Times Square", area: "Manhattan" },
    { name: "Statue of Liberty", area: "Liberty Island" },
    { name: "Central Park", area: "Manhattan" },
    { name: "Brooklyn Bridge", area: "Brooklyn" },
    { name: "Empire State Building", area: "Midtown" },
  ],
};

// ---------------- UTILITIES ----------------
function createWikiImage(placeName, imgUrl) {
  const a = document.createElement("a");
  a.href = `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(placeName)}`;
  a.target = "_blank";

  const img = document.createElement("img");
  img.src = imgUrl;
  img.alt = placeName;
  img.loading = "lazy";

  a.appendChild(img);
  return a;
}

function uniqueByName(list) {
  const seen = new Set();
  return list.filter((item) => {
    const key = `${item.name?.toLowerCase() || ""}|${item.area?.toLowerCase() || ""}`;
    if (!item.name || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ---------------- GEOAPIFY: GET CITY COORDINATES ----------------
async function getCityCoords(city) {
  if (CACHE.coords[city]) return CACHE.coords[city];

  const url = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(city)}&limit=5&apiKey=${process.env.GEOAPIFY_KEY}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const typePriority = {
      city: 0,
      municipality: 1,
      town: 2,
      village: 3,
      suburb: 4,
      county: 5,
      state: 6,
      region: 7,
      country: 8,
    };
    const typeRadius = {
      city: 40000,
      municipality: 35000,
      town: 25000,
      village: 18000,
      suburb: 15000,
      county: 60000,
      state: 120000,
      region: 120000,
      country: 200000,
    };
    const features = data.features || [];
    const sorted = features
      .map((f) => {
        const props = f.properties || {};
        const resultType = props.result_type || "";
        const importance = props.rank?.importance ?? 0;
        const priority = typePriority[resultType] ?? 99;
        return { feature: f, priority, importance };
      })
      .sort((a, b) => a.priority - b.priority || b.importance - a.importance);
    const chosen = sorted[0]?.feature;
    if (chosen) {
      const coords = chosen.geometry.coordinates;
      const lon = coords[0];
      const lat = coords[1];
      const props = chosen.properties || {};
      const resultType = props.result_type || "";
      const radiusMeters = typeRadius[resultType] ?? 25000;
      const stored = { lon, lat, radiusMeters };
      CACHE.coords[city] = stored;
      return stored;
    }
  } catch (err) {
    console.error("Geoapify geocode error:", err);
  }

  return null;
}

// ---------------- GEOAPIFY: GET ATTRACTIONS ----------------
async function getAttractions(city, limit = 30) {
  if (
    Array.isArray(CACHE.attractions[city]) &&
    CACHE.attractions[city].length
  ) {
    return CACHE.attractions[city];
  }

  const coords = await getCityCoords(city);
  if (!coords) return [];

  const { lon, lat, radiusMeters } = coords;
  const radius = Math.max(radiusMeters || 25000, 10000);

  // Only tourist and heritage-related categories — NO hotels or restaurants
  const url = `https://api.geoapify.com/v2/places?categories=tourism.sights,tourism.attraction,heritage,natural,leisure.park,entertainment.museum,entertainment.zoo&filter=circle:${lon},${lat},${radius}&limit=${limit}&lang=en&apiKey=${process.env.GEOAPIFY_KEY}`;

  try {
    const res = await fetch(url);
    const json = await res.json();

    const list = (json.features || []).map((f, idx) => {
      const props = f.properties || {};
      const fallbackName =
        props.name ||
        props.address_line1 ||
        props.street ||
        (props.city && `${props.city} Highlight`) ||
        (props.country && `${props.country} Attraction`) ||
        `Attraction ${idx + 1}`;
      return {
        name: fallbackName,
        area:
          props.address_line2 ||
          props.address_line1 ||
          props.city ||
          props.state ||
          props.country ||
          "Unknown Area",
      };
    });

    let unique = uniqueByName(list);
    if (!unique.length) {
      unique = FALLBACK_ATTRACTIONS[city.toLowerCase()] || [];
    }
    CACHE.attractions[city] = unique;
    return unique;
  } catch (err) {
    console.error("Attraction fetch error:", err);
    return [];
  }
}

// ---------------- UNSPLASH ----------------
async function getCityPhotos(city, perPage = 12) {
  if (CACHE.photos[city]) return CACHE.photos[city];

  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(city)}&per_page=${perPage}&client_id=${process.env.UNSPLASH_KEY}`;

  try {
    const res = await fetch(url);
    const data = await res.json();

    const urls = [...new Set((data.results || []).map((r) => r.urls.small))];

    CACHE.photos[city] =
      urls.length > 0
        ? urls
        : [`https://source.unsplash.com/400x300/?${encodeURIComponent(city)}`];

    return CACHE.photos[city];
  } catch {
    return [`https://source.unsplash.com/400x300/?${encodeURIComponent(city)}`];
  }
}

// ---------------- MAIN SEARCH ----------------
async function searchPlaces() {
  const input = document.getElementById("placeInput");
  const suggestionsDiv = document.getElementById("suggestions");
  if (!input || !suggestionsDiv) return;

  const city = input.value.trim();
  if (!city) return;

  suggestionsDiv.innerHTML = '<div class="loader"></div>';

  try {
    const [attractions, photos] = await Promise.all([
      getAttractions(city, 30),
      getCityPhotos(city, 15),
    ]);

    suggestionsDiv.innerHTML = "";
    suggestionsDiv.className = "cards";

    if (!attractions.length) {
      suggestionsDiv.innerHTML = `<p>No results found for "${city}".</p>`;
      return;
    }

    attractions.forEach((p, i) => {
      const card = document.createElement("div");
      card.className = "card";

      const img = createWikiImage(p.name, photos[i % photos.length]);
      const h = document.createElement("h4");
      h.textContent = p.name;

      const pa = document.createElement("p");
      pa.textContent = p.area;

      const btn = document.createElement("button");
      btn.textContent = "Add";
      btn.onclick = () => addToTrip(city, p.name);

      card.append(img, h, pa, btn);
      suggestionsDiv.appendChild(card);
    });
  } catch (err) {
    console.error("searchPlaces error:", err);
    suggestionsDiv.innerHTML = "<p>Error fetching data.</p>";
  }
}

// ---------------- TRIP TABLE ----------------
function addToTrip(location, area) {
  const tbody = document.querySelector("#tripTable tbody");

  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${location}</td>
    <td>${area}</td>
    <td><button class="delete-btn">❌</button></td>
  `;

  row.querySelector(".delete-btn").onclick = () => row.remove();
  tbody.appendChild(row);
}

function clearTrip() {
  document.querySelector("#tripTable tbody").innerHTML = "";
}

// ---------------- AUTOCOMPLETE ----------------
const suggestionBox = document.getElementById("suggestionList");
const placeInput = document.getElementById("placeInput");
let suggestionTimer;

placeInput.addEventListener("input", () => {
  const query = placeInput.value.trim();
  if (!query) {
    suggestionBox.innerHTML = "";
    return;
  }

  clearTimeout(suggestionTimer);
  suggestionTimer = setTimeout(() => fetchSuggestions(query), 300);
});

async function fetchSuggestions(query) {
  const coords = await getCityCoords(query);
  if (!coords) return;

  const nearby = await getAttractions(query, 6);
  suggestionBox.innerHTML = "";

  nearby.forEach((r) => {
    const li = document.createElement("li");
    li.textContent = r.name;
    li.onclick = () => {
      placeInput.value = query;
      suggestionBox.innerHTML = "";
      searchPlaces();
    };
    suggestionBox.appendChild(li);
  });
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-bar")) suggestionBox.innerHTML = "";
});

placeInput.addEventListener("keyup", (e) => {
  if (e.key === "Enter") {
    suggestionBox.innerHTML = "";
    searchPlaces();
  }
});
