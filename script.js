// ---------------- API KEYS ----------------
// API keys are loaded from env.js using process.env
// Make sure env.js is loaded before this script

// ---------------- CACHE ----------------
const CACHE = { bbox: {}, photos: {}, attractions: {}, hotels: {} };

// ---------------- FETCH WITH TIMEOUT ----------------
async function fetchWithTimeout(url, opts = {}, timeout = 12000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal, ...opts });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

// ---------------- HELPERS ----------------
function createImage(placeName, imgUrl) {
  const img = document.createElement("img");
  img.src = imgUrl;
  img.alt = placeName;
  img.loading = "lazy";
  img.draggable = false;
  img.title = placeName;
  return img;
}

function waitForImages(container, timeout = 3000) {
  const imgs = Array.from(container.querySelectorAll("img"));
  if (!imgs.length) return Promise.resolve();
  return new Promise((resolve) => {
    let remaining = imgs.length;
    const done = () => {
      remaining -= 1;
      if (remaining <= 0) resolve();
    };
    imgs.forEach((img) => {
      if (img.complete) done();
      else {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }
    });
    setTimeout(resolve, timeout);
  });
}

// ---------------- DEFAULT GALLERY ----------------
const DEFAULT_PLACES = [
  { name: "Taj Mahal", img: "pictures/Taj mahal.jpg" },
  { name: "Eiffel Tower", img: "pictures/effiel tower.jpg" },
  { name: "Great Wall of China", img: "pictures/great wall in china.jpg" },
  { name: "Thanjavur Big Temple", img: "pictures/thanjai periya kovil.jpg" },
  { name: "Machu Picchu", img: "pictures/machu picchu.jpg" },
  { name: "Colosseum", img: "pictures/colosseum.jpg" },
];

async function renderDefaultGallery() {
  const group = document.getElementById("marquee-group");
  const track = document.getElementById("marquee-track");
  const marquee = document.querySelector(".marquee");
  if (!group) return;
  group.innerHTML = "";
  DEFAULT_PLACES.forEach((p) => {
    group.appendChild(createImage(p.name, p.img));
  });
  await setupMarquee();
  group.classList.remove("loading");
  if (track) track.classList.remove("loading");
  if (marquee) marquee.classList.remove("loading");
}

// ---------------- GEOAPIFY ----------------
async function getCityBBox(city) {
  if (CACHE.bbox[city]) return CACHE.bbox[city];
  const url = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(city)}&limit=1&apiKey=${process.env.GEOAPIFY_KEY}`;
  try {
    const res = await fetchWithTimeout(url);
    const data = await res.json();
    const f = data.features?.[0];
    if (!f) return null;
    const [lon, lat] = f.geometry.coordinates;
    const props = f.properties || {};
    const resultType = props.result_type || "";
    const rank = props.rank?.search || 0;
    // Dynamic radius in degrees (~111km per degree)
    let radiusKm;
    if (resultType === "country")
      radiusKm = 400; // entire country
    else if (resultType === "state" || resultType === "region") radiusKm = 200;
    else if (resultType === "city" || resultType === "municipality") {
      radiusKm = 25; // big cities default
      if (rank > 20_000)
        radiusKm = 40; // wide spread metros
      else if (rank < 10_000) radiusKm = 15; // compact cities
    } else radiusKm = 20;
    // Convert to degrees
    const delta = radiusKm / 111;
    const bbox = [lon - delta, lat - delta, lon + delta, lat + delta];
    CACHE.bbox[city] = { bbox, radiusKm, lat, lon };
    return CACHE.bbox[city];
  } catch (err) {
    console.error("BBox error:", err);
    return null;
  }
}

async function getAttractionsForBBox(bboxObj, limit = 60) {
  if (!bboxObj) return [];
  const categories =
    "tourism.sights,tourism.attraction,heritage,natural,entertainment,leisure.park";
  const { bbox, radiusKm, lat, lon } = bboxObj;
  const url = `https://api.geoapify.com/v2/places?categories=${categories}&filter=circle:${lon},${lat},${radiusKm * 1000}&limit=${limit}&lang=en&apiKey=${process.env.GEOAPIFY_KEY}`;
  try {
    const res = await fetchWithTimeout(url);
    const data = await res.json();
    const features = data.features || [];
    return features.map((f) => ({
      name: f.properties.name || "Attraction",
      city: f.properties.city || "",
      country: f.properties.country || "",
    }));
  } catch (err) {
    console.error("Attractions failed:", err);
    return [];
  }
}

// ---------------- UNSPLASH ----------------
async function getCityPhotos(city, perPage = 25, attractions = []) {
  if (CACHE.photos[city]) return CACHE.photos[city];
  // Combine city name with attraction names for exact matches
  const queries = [
    `${city} tourist attractions`,
    `${city} landmarks`,
    `${city} travel places`,
    `${city} sightseeing spots`,
    ...attractions.slice(0, 10).map((a) => `${a.name} ${city}`),
  ];
  const results = new Set();
  for (const q of queries) {
    try {
      const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
        q,
      )}&per_page=8&orientation=landscape&client_id=${process.env.UNSPLASH_KEY}`;
      const res = await fetchWithTimeout(url);
      const data = await res.json();
      (data.results || []).forEach((photo) => {
        const u = photo.urls?.regular;
        if (u) results.add(u);
      });
      if (results.size >= perPage * 1.2) break;
    } catch (e) {
      console.warn("Unsplash partial fail:", q);
    }
  }
  let photos = Array.from(results);
  photos = photos.sort(() => Math.random() - 0.5);
  if (photos.length < perPage) {
    const fallback = Array.from({ length: perPage - photos.length }).map(
      (_, i) =>
        `https://source.unsplash.com/400x300/?${encodeURIComponent(
          city,
        )},tourist,landmark&sig=${i}`,
    );
    photos = [...photos, ...fallback];
  }
  CACHE.photos[city] = photos.slice(0, perPage);
  return CACHE.photos[city];
}

// ---------------- HOTELS: Geoapify Accommodation Discovery ----------------
async function getHotels(city) {
  if (CACHE.hotels[city]) return CACHE.hotels[city];
  try {
    const bbox = await getCityBBox(city);
    if (!bbox) return [];
    const { lon, lat, radiusKm } = bbox;
    const radiusMeters = Math.min(
      Math.max((radiusKm || 25) * 1000, 1000),
      120000,
    );
    const categories = [
      "accommodation.hotel",
      "accommodation.hostel",
      "accommodation.motel",
      "accommodation.guest_house",
      "accommodation.apartment",
    ].join(",");
    const url = `https://api.geoapify.com/v2/places?categories=${categories}&filter=circle:${lon},${lat},${radiusMeters}&bias=proximity:${lon},${lat}&limit=25&lang=en&apiKey=${process.env.GEOAPIFY_KEY}`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) {
      console.warn(`Geoapify hotels fetch failed for ${city}:`, res.status);
      return [];
    }
    const data = await res.json();
    const hotels = (data.features || [])
      .map((f, idx) => {
        const props = f.properties || {};
        const parts = [
          props.address_line1,
          props.city,
          props.state || props.county,
          props.country,
        ].filter(Boolean);
        return {
          name: props.name || `${city} Stay ${idx + 1}`,
          address: parts.join(", ") || city,
        };
      })
      .slice(0, 15);
    CACHE.hotels[city] = hotels;
    return hotels;
  } catch (err) {
    console.error(`Geoapify hotels error for ${city}:`, err);
    return [];
  }
}

// ---------------- WEATHER ----------------
async function getWeather(city) {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
    city,
  )}&appid=${process.env.OPENWEATHER_KEY}&units=metric`;
  try {
    const res = await fetchWithTimeout(url);
    const data = await res.json();
    if (data.main) {
      const temp = Math.round(data.main.temp);
      const desc = data.weather?.[0]?.description || "clear";
      return { temp, desc };
    }
  } catch {
    return { temp: null, desc: "unavailable" };
  }
  return { temp: null, desc: "unavailable" };
}

// ---------------- MARQUEE SETUP ----------------
async function setupMarquee() {
  const track = document.getElementById("marquee-track");
  const group = document.getElementById("marquee-group");
  if (!track || !group) return;
  track.querySelectorAll(".clone").forEach((e) => e.remove());
  await waitForImages(group);
  const width = group.scrollWidth;
  if (width === 0) return;
  const clone = group.cloneNode(true);
  clone.classList.add("clone");
  track.appendChild(clone);
  track.style.setProperty("--group-width", `${width}px`);
  track.style.animation = "none";
  void track.offsetWidth;
  track.style.animation = `marqueeScroll ${Math.max(
    40,
    width / 50,
  )}s linear infinite`;
}

// ---------------- MAIN SEARCH: Effortless Destination Dive ----------------
const marqueeRef = { el: null };

async function fetchDestinationInfo() {
  const input = document.getElementById("destinationInput");
  const city = input.value.trim();
  const group = document.getElementById("marquee-group");
  const track = document.getElementById("marquee-track");
  if (!marqueeRef.el) marqueeRef.el = document.querySelector(".marquee");
  const marquee = marqueeRef.el;
  const hotelsDiv = document.getElementById("hotels");
  const destinationInfo = document.getElementById("destinationInfo");
  const galleryLoader = document.getElementById("galleryLoader");
  const weatherInfo = document.getElementById("weatherInfo");
  const weatherText = document.getElementById("weatherText");
  const cloudIcon = document.getElementById("cloudIcon");
  const weatherLoader = document.getElementById("weatherLoader");
  if (!city) {
    destinationInfo.innerHTML =
      "<p>Ready to roam? Enter a destination to uncover hidden gems.</p>";
    await renderDefaultGallery();
    return;
  }
  destinationInfo.innerHTML = `<p>Discovering ${city}'s charm...</p>`;
  if (hotelsDiv) hotelsDiv.innerHTML = '<div class="loader"></div>';
  if (weatherText) weatherText.textContent = "";
  if (weatherLoader) weatherLoader.style.display = "block";
  if (galleryLoader) galleryLoader.style.display = "block";
  if (group) group.classList.add("loading");
  if (track) track.classList.add("loading");
  if (marquee) marquee.classList.add("loading");
  if (track) track.querySelectorAll(".clone").forEach((node) => node.remove());
  if (group) group.innerHTML = "";
  if (cloudIcon) cloudIcon.textContent = "";
  try {
    const bbox = await getCityBBox(city);
    const [attractions, hotels, weatherData] = await Promise.all([
      bbox ? getAttractionsForBBox(bbox) : [],
      getHotels(city),
      getWeather(city),
    ]);
    const photos = await getCityPhotos(city, 35, attractions);
    // 🖼️ Gallery: Inspired by your choice
    if (group) {
      group.innerHTML = "";
      const items = attractions.length
        ? attractions.map((a, i) => ({
            name: a.name,
            img: photos[i % photos.length],
          }))
        : photos.map((p, i) => ({ name: `${city} View ${i + 1}`, img: p }));
      items
        .slice(0, 25)
        .forEach((i) => group.appendChild(createImage(i.name, i.img)));
      await setupMarquee();
    }
    // 🏨 Hotels: Ready-to-book options, tailored
    if (hotelsDiv) {
      hotelsDiv.innerHTML = "";
      if (!hotels.length) {
        hotelsDiv.innerHTML = `<p>Slim pickings for stays in ${city}—try a nearby vibe?</p>`;
      } else {
        hotels.forEach((h, i) => {
          const card = document.createElement("div");
          card.className = "card";
          const img = document.createElement("img");
          img.src = photos[i % photos.length];
          img.alt = h.name;
          img.loading = "lazy";
          const hname = document.createElement("h4");
          hname.textContent = h.name;
          const paddr = document.createElement("p");
          paddr.textContent = h.address;
          card.append(img, hname, paddr);
          hotelsDiv.appendChild(card);
        });
      }
    }
    // 🌦️ Weather: Your forecast at a glance
    if (weatherInfo) {
      if (weatherLoader) weatherLoader.style.display = "none";
      const desc = (weatherData.desc || "clear").toLowerCase();
      const tempStr = weatherData.temp ? `${weatherData.temp}°C` : "N/A";
      if (weatherText)
        weatherText.textContent = `${city}: ${tempStr} — ${desc}`;
      if (cloudIcon)
        cloudIcon.textContent = desc.includes("cloud")
          ? "☁️"
          : desc.includes("rain")
            ? "🌧️"
            : desc.includes("snow")
              ? "❄️"
              : desc.includes("storm")
                ? "⛈️"
                : "☀️";
    }
    if (group) group.classList.remove("loading");
    if (track) track.classList.remove("loading");
    if (marquee) marquee.classList.remove("loading");
    destinationInfo.innerHTML = `<p>🌍 ${city} awaits! Attractions: ${
      attractions.length || photos.length
    }, Hotels: ${hotels.length}</p>`;
  } catch (err) {
    console.error(`Exploration snag for ${city}:`, err);
    destinationInfo.innerHTML =
      "<p>Unexpected detour—hit refresh and let's try again.</p>";
    await renderDefaultGallery();
  } finally {
    if (galleryLoader) galleryLoader.style.display = "none";
  }
}

// ---------------- INIT ----------------
document.addEventListener("DOMContentLoaded", () => {
  renderDefaultGallery();
  const input = document.getElementById("destinationInput");
  if (input)
    input.addEventListener("keyup", (e) => {
      if (e.key === "Enter") fetchDestinationInfo();
    });
});
