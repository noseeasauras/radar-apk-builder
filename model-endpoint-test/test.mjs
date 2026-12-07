// Mirrors native-v2/src/services/weatherModelGrid.mjs request logic exactly.
const MODELS = [
  { id: "snowGfs", key: "gfs_seamless", label: "GFS", days: 10 },
  { id: "snowEcmwf", key: "ecmwf_ifs025", label: "ECMWF", days: 10 },
  { id: "snowAifs", key: "ecmwf_aifs025_single", label: "AI ECMWF (AIFS)", days: 10 },
  { id: "snowAigfs", key: "ncep_aigfs025", label: "AI GFS", days: 10 },
  { id: "snowHrrr", key: "gfs_hrrr", label: "HRRR", days: 2 }
];
const FIELD_SETS = [
  "snowfall,rain,freezing_rain,temperature_2m,dew_point_2m,wind_speed_10m,wind_gusts_10m",
  "snowfall,rain,temperature_2m,dew_point_2m,wind_speed_10m,wind_gusts_10m"
];
const DOMAINS = ["ncep_gfs013","ncep_hrrr_conus","ncep_rrfs_conus","ecmwf_ifs025","ecmwf_aifs025_single","ncep_aigfs025"];
const UA = "my-mobile-radar-v2/2.0 (+https://jdxlabs.us)";

function buildGrid(latitude, longitude, radiusMi) {
  const latRadius = radiusMi / 69.0;
  const lonRadius = radiusMi / (69.0 * Math.max(0.15, Math.cos(latitude * Math.PI / 180)));
  const coordinates = [];
  for (let row = 0; row < 8; row += 1) {
    const south = latitude - latRadius + (2 * latRadius * row) / 8;
    const north = latitude - latRadius + (2 * latRadius * (row + 1)) / 8;
    for (let column = 0; column < 12; column += 1) {
      const west = longitude - lonRadius + (2 * lonRadius * column) / 12;
      const east = longitude - lonRadius + (2 * lonRadius * (column + 1)) / 12;
      coordinates.push({ latitude: (south + north) / 2, longitude: (west + east) / 2 });
    }
  }
  return coordinates;
}

function sum(values, start, end) {
  let total = 0;
  for (let index = Math.max(0, start); index <= Math.min(end, values.length - 1); index += 1) total += Number(values[index]) || 0;
  return total;
}

function kucheraAccumulation(snowfall, temperatureF, start, end) {
  let total = 0;
  for (let hour = start; hour <= end; hour += 1) {
    const snow = Number(snowfall[hour]) || 0;
    if (snow <= 0) continue;
    const tempF = temperatureF[hour] == null ? 40 : Number(temperatureF[hour]);
    const kelvin = ((tempF - 32) * 5 / 9) + 273.15;
    let ratio = kelvin < 271.16 ? 12 + (271.16 - kelvin) : 12 + 2 * (271.16 - kelvin);
    ratio = Math.max(3, Math.min(30, ratio));
    total += (snow / 10) * ratio;
  }
  return total;
}

async function tryFetch(url) {
  const t0 = Date.now();
  const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": UA } });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, ms: Date.now() - t0, bytes: text.length, json, snippet: text.slice(0, 200) };
}

const grid = buildGrid(36.2, -79.8, 50);
const latitudes = grid.map(p => p.latitude.toFixed(3)).join(",");
const longitudes = grid.map(p => p.longitude.toFixed(3)).join(",");
const out = { generatedAt: new Date().toISOString(), gridPoints: grid.length, forecast: {}, metadata: {}, unitCheck: {} };

for (const model of MODELS) {
  const attempts = [];
  let payload = null;
  let usedSet = null;
  for (const fields of FIELD_SETS) {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + latitudes +
      "&longitude=" + longitudes + "&hourly=" + fields +
      "&snowfall_unit=inch&precipitation_unit=inch&temperature_unit=fahrenheit&wind_speed_unit=mph" +
      "&forecast_days=" + model.days + "&timeformat=unixtime&models=" + model.key;
    const r = await tryFetch(url);
    const error = r.json?.error ? (r.json.error + ": " + (r.json.reason || "")) : null;
    attempts.push({ fields, status: r.status, ms: r.ms, error });
    if (r.status === 200 && r.json && !r.json.error) { payload = r.json; usedSet = fields; break; }
    if (r.status !== 400) break;
  }
  if (!payload) { out.forecast[model.label] = { ok: false, attempts }; continue; }
  const locations = Array.isArray(payload) ? payload : [payload];
  const stride = model.id === "snowHrrr" ? 1 : 3;
  const hours = locations[0]?.hourly?.time?.length || 0;
  const frames = [];
  for (let hour = 0; hour < hours; hour += stride) frames.push(hour);
  if (frames[frames.length - 1] !== hours - 1) frames.push(hours - 1);
  const probeFrames = [frames[0], frames[Math.floor(frames.length / 2)], frames[frames.length - 1]];
  const parameterReport = {};
  for (const hour of probeFrames) {
    const stats = {};
    for (const [param, compute] of Object.entries({
      temp: h => h.temperature_2m?.[hour] == null ? null : Number(h.temperature_2m[hour]),
      dew: h => h.dew_point_2m?.[hour] == null ? null : Number(h.dew_point_2m[hour]),
      wind: h => h.wind_speed_10m?.[hour] == null ? null : Number(h.wind_speed_10m[hour]),
      rain24: h => sum(h.rain || [], hour - 23, hour),
      rain48: h => sum(h.rain || [], hour - 47, hour),
      frz24: h => h.freezing_rain ? sum(h.freezing_rain, hour - 23, hour) / 25.4 : null,
      frz24raw: h => h.freezing_rain ? sum(h.freezing_rain, hour - 23, hour) : null,
      snow: h => sum(h.snowfall || [], 0, hour),
      kuch: h => kucheraAccumulation(h.snowfall || [], h.temperature_2m || [], 0, hour),
      gust: h => h.wind_gusts_10m?.[hour] == null ? null : Number(h.wind_gusts_10m[hour])
    })) {
      const values = locations.map(loc => compute(loc.hourly || {})).filter(v => v != null && Number.isFinite(v));
      stats[param] = { cellsWithValues: values.length, min: values.length ? Math.min(...values) : null, max: values.length ? Math.max(...values) : null };
    }
    parameterReport["frameHour" + hour] = stats;
  }
  const fields = {};
  for (const field of ["temperature_2m","dew_point_2m","wind_speed_10m","rain","snowfall","freezing_rain","wind_gusts_10m"]) {
    let present = 0, cellsWithFinite = 0;
    for (const loc of locations) {
      const arr = loc?.hourly?.[field];
      if (Array.isArray(arr)) {
        present++;
        if (arr.some(v => v != null && Number.isFinite(Number(v)))) cellsWithFinite++;
      }
    }
    fields[field] = { presentIn: present + "/96", cellsWithFinite };
  }
  const aligned = locations.every((loc, i) => {
    const times = loc?.hourly?.time || [];
    return times.length === hours && times.every((v, idx) => v === locations[0].hourly.time[idx]);
  });
  out.forecast[model.label] = { ok: true, usedFieldSet: usedSet, attempts, locationsReturned: locations.length, hours, frames: frames.length, gridAligned: aligned, fields, parameters: parameterReport };
}

for (const domain of DOMAINS) {
  const r = await tryFetch("https://api.open-meteo.com/data/" + domain + "/static/meta.json");
  out.metadata[domain] = r.status === 200 && r.json && !r.json.error ? {
    ok: true, initializedAt: r.json.last_run_initialisation_time, availableAt: r.json.last_run_availability_time,
    modifiedAt: r.json.last_run_modification_time, updateIntervalSeconds: r.json.update_interval_seconds
  } : { ok: false, status: r.status, error: r.json?.error ? (r.json.error + ": " + (r.json.reason || "")) : r.snippet };
}

// Unit sanity check: does precipitation_unit=inch actually convert freezing_rain and rain?
const base = "https://api.open-meteo.com/v1/forecast?latitude=36.200&longitude=-79.800&hourly=snowfall,rain,freezing_rain&forecast_days=3&timeformat=unixtime&models=gfs_seamless&temperature_unit=fahrenheit&wind_speed_unit=mph";
const inch = await tryFetch(base + "&precipitation_unit=inch&snowfall_unit=inch");
const mm = await tryFetch(base);
const hi = inch.json?.hourly || {}, hm = mm.json?.hourly || {};
const pick = arr => (arr || []).map(Number).filter(Number.isFinite);
const inchRain = pick(hi.rain), mmRain = pick(hm.rain);
const inchFrz = pick(hi.freezing_rain), mmFrz = pick(hm.freezing_rain);
const ratio = (a, b) => a && b && Math.max(...b) > 0 ? Math.max(...a) / Math.max(...b) : null;
out.unitCheck = {
  rainMaxInch: inchRain.length ? Math.max(...inchRain) : null,
  rainMaxMm: mmRain.length ? Math.max(...mmRain) : null,
  rainRatioInchOverMm: ratio(inchRain, mmRain),
  freezingRainMaxInch: inchFrz.length ? Math.max(...inchFrz) : null,
  freezingRainMaxMm: mmFrz.length ? Math.max(...mmFrz) : null,
  freezingRainRatioInchOverMm: ratio(inchFrz, mmFrz),
  note: "ratio near 0.03937 means the unit parameter converts that field (values are inches); ratio near 1 means it does not convert (values stay mm)."
};


// --- probe: does any model still accept ice_pellets? ---
out.icePelletsProbe = {};
for (const model of MODELS) {
  const r = await tryFetch("https://api.open-meteo.com/v1/forecast?latitude=36.200&longitude=-79.800&hourly=ice_pellets&forecast_days=1&timeformat=unixtime&models=" + model.key);
  const arr = r.json?.hourly?.ice_pellets;
  out.icePelletsProbe[model.label] = {
    status: r.status,
    error: r.json?.error ? (r.json.error + ": " + (r.json.reason || "")) : null,
    accepts: r.status === 200 && !r.json?.error && Array.isArray(arr)
  };
}

// --- freezing rain magnitude + unit check over icy northern locations ---
const icyPoints = [
  [45.50,-73.57],[43.65,-79.38],[44.98,-93.27],[41.59,-93.62],[41.26,-95.94],
  [39.10,-94.58],[35.47,-97.52],[45.52,-122.68],[47.66,-117.43],[43.62,-116.21],
  [40.76,-111.89],[39.74,-104.99],[42.89,-78.88],[42.65,-73.75],[44.48,-73.21],
  [39.77,-86.16],[41.88,-87.63],[42.33,-83.05]
];
const mmUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + icyPoints.map(p => p[0].toFixed(3)).join(",") +
  "&longitude=" + icyPoints.map(p => p[1].toFixed(3)).join(",") +
  "&hourly=freezing_rain&forecast_days=10&timeformat=unixtime&models=gfs_seamless";
const mmResp = await tryFetch(mmUrl);
const mmLocs = Array.isArray(mmResp.json) ? mmResp.json : [mmResp.json];
let bestIdx = -1, bestMax = 0;
mmLocs.forEach((loc, i) => {
  const max = Math.max(0, ...(loc?.hourly?.freezing_rain || []).map(Number).filter(Number.isFinite));
  if (max > bestMax) { bestMax = max; bestIdx = i; }
});
out.freezingRainScan = { status: mmResp.status, locationsWithIce: mmLocs.filter(l => (l?.hourly?.freezing_rain || []).some(v => Number(v) > 0)).length, bestMaxMm: bestMax };
if (bestIdx >= 0 && bestMax > 0) {
  const lat = icyPoints[bestIdx][0].toFixed(3), lon = icyPoints[bestIdx][1].toFixed(3);
  const inchResp = await tryFetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
    "&hourly=freezing_rain&forecast_days=10&timeformat=unixtime&precipitation_unit=inch&snowfall_unit=inch&models=gfs_seamless");
  const mmSingle = await tryFetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
    "&hourly=freezing_rain&forecast_days=10&timeformat=unixtime&models=gfs_seamless");
  const inchMax = Math.max(0, ...(inchResp.json?.hourly?.freezing_rain || []).map(Number).filter(Number.isFinite));
  const mmMax = Math.max(0, ...(mmSingle.json?.hourly?.freezing_rain || []).map(Number).filter(Number.isFinite));
  out.freezingRainUnits = {
    location: [lat, lon].join(","), maxWithInchParam: inchMax, maxWithMmDefault: mmMax,
    ratioInchOverMm: mmMax > 0 ? inchMax / mmMax : null,
    conclusion: mmMax > 0 ? (inchMax / mmMax < 0.5 ? "freezing_rain IS converted to inches by precipitation_unit (app /25.4 is a double-conversion bug)" : "freezing_rain is NOT converted (stays mm; app /25.4 is correct)") : "no signal"
  };
}


// --- global freezing-rain scan (v2): find real ice, then verify unit conversion ---
const icePoints = [
  [47.56,-52.71],[44.65,-63.57],[46.81,-71.21],[45.42,-75.70],[49.90,-97.14],[50.45,-104.62],
  [53.55,-113.49],[51.05,-114.07],[45.78,-108.50],[41.14,-104.82],[35.19,-101.83],[33.58,-101.86],
  [34.74,-92.29],[36.16,-86.78],[38.04,-84.50],[38.35,-81.63],[40.44,-79.99],[43.05,-76.15],
  [64.15,-21.94],[59.91,10.75],[59.33,18.07],[60.17,24.94],[55.75,37.62],[50.45,30.52],
  [53.90,27.57],[52.23,21.01],[44.43,26.10],[41.01,28.98],[35.69,51.39],[43.24,76.89],
  [55.03,82.92],[45.80,126.53],[43.06,141.35],[40.82,140.74],[37.57,126.98],[47.89,106.91],
  [-43.53,172.64],[-45.87,170.50],[-53.16,-70.91],[-41.13,-71.31],[47.37,8.54],[48.14,11.58],
  [45.46,9.19],[46.05,14.51],[45.81,15.98],[44.79,20.45],[49.84,-97.13],[50.45,-104.61]
];
const scanUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + icePoints.map(p => p[0].toFixed(2)).join(",") +
  "&longitude=" + icePoints.map(p => p[1].toFixed(2)).join(",") +
  "&hourly=freezing_rain&forecast_days=10&timeformat=unixtime&models=gfs_seamless";
const scan = await tryFetch(scanUrl);
const scanLocs = Array.isArray(scan.json) ? scan.json : [scan.json];
let best = -1, bestVal = 0, icy = 0;
scanLocs.forEach((loc, i) => {
  const max = Math.max(0, ...(loc?.hourly?.freezing_rain || []).map(Number).filter(Number.isFinite));
  if (max > 0) icy++;
  if (max > bestVal) { bestVal = max; best = i; }
});
out.freezingRainScan2 = { status: scan.status, pointsWithIce: icy + "/" + icePoints.length, bestMaxMm: bestVal };
if (best >= 0 && bestVal > 0) {
  const lat = icePoints[best][0].toFixed(2), lon = icePoints[best][1].toFixed(2);
  const withInch = await tryFetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
    "&hourly=freezing_rain&forecast_days=10&timeformat=unixtime&precipitation_unit=inch&models=gfs_seamless");
  const withMm = await tryFetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
    "&hourly=freezing_rain&forecast_days=10&timeformat=unixtime&models=gfs_seamless");
  const inchMax = Math.max(0, ...(withInch.json?.hourly?.freezing_rain || []).map(Number).filter(Number.isFinite));
  const mmMax = Math.max(0, ...(withMm.json?.hourly?.freezing_rain || []).map(Number).filter(Number.isFinite));
  out.freezingRainUnits2 = {
    location: [lat, lon].join(","), maxWithInchParam: inchMax, maxWithMmDefault: mmMax,
    ratioInchOverMm: mmMax > 0 ? inchMax / mmMax : null,
    conclusion: mmMax > 0 ? (inchMax / mmMax < 0.5 ? "freezing_rain IS converted to inches by precipitation_unit (app /25.4 would be a double-conversion bug)" : "freezing_rain is NOT converted by precipitation_unit (app /25.4 is correct)") : "no signal"
  };
  out.freezingRainByModel = {};
  for (const model of MODELS) {
    const r = await tryFetch("https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
      "&hourly=freezing_rain&forecast_days=" + model.days + "&timeformat=unixtime&precipitation_unit=inch&models=" + model.key);
    const max = Math.max(0, ...(r.json?.hourly?.freezing_rain || []).map(Number).filter(Number.isFinite));
    out.freezingRainByModel[model.label] = { status: r.status, maxInch: max, error: r.json?.error ? (r.json.error + ": " + (r.json.reason || "")) : null };
  }
}

// --- hourly_units declaration check (resolves conversion question even with all-null data) ---
const unitsProbe = {};
for (const model of MODELS) {
  const inchResp = await tryFetch("https://api.open-meteo.com/v1/forecast?latitude=36.200&longitude=-79.800&hourly=freezing_rain,rain,snowfall&forecast_days=1&timeformat=unixtime&precipitation_unit=inch&snowfall_unit=inch&models=" + model.key);
  const mmResp2 = await tryFetch("https://api.open-meteo.com/v1/forecast?latitude=36.200&longitude=-79.800&hourly=freezing_rain,rain,snowfall&forecast_days=1&timeformat=unixtime&models=" + model.key);
  unitsProbe[model.label] = { inchParam: inchResp.json?.hourly_units || null, mmDefault: mmResp2.json?.hourly_units || null };
}
out.hourlyUnitsCheck = unitsProbe;

console.log(JSON.stringify(out, null, 1));
