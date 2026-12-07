// Live probe of the public Open-Meteo API: five models, which fields carry real
// values, HTTP statuses, and whether any weather code reports freezing rain.
const MODELS = [
  { label: "GFS", key: "gfs_seamless", days: 10 },
  { label: "AI GFS", key: "ncep_aigfs025", days: 10 },
  { label: "ECMWF", key: "ecmwf_ifs025", days: 10 },
  { label: "AI ECMWF", key: "ecmwf_aifs025_single", days: 10 },
  { label: "RRFS", key: "ncep_rrfs_conus", days: 4 }
];
const FIELDS = ["temperature_2m", "dew_point_2m", "relative_humidity_2m", "wind_speed_10m", "wind_gusts_10m", "rain", "precipitation", "snowfall", "weather_code"];
const FREEZING = new Set([56, 57, 66, 67]);
const UA = "my-mobile-radar-v2/2.0 (+https://jdxlabs.us)";
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// A connection failure is retried and then recorded as status 0, so one bad
// request does not lose the rest of the report.
async function get(url) {
  let failure = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": UA }, signal: AbortSignal.timeout(45000) });
      if (res.status === 429 && attempt < 3) { await pause(65000); continue; }
      let json = null;
      try { json = await res.json(); } catch {}
      return { status: res.status, json };
    } catch (error) {
      failure = String(error?.cause?.code || error?.name || error);
      await pause(15000);
    }
  }
  return { status: 0, json: { error: true, reason: failure } };
}

function forecastUrl(points, fields, model) {
  return "https://api.open-meteo.com/v1/forecast?latitude=" + points.map(p => p[0].toFixed(3)).join(",") +
    "&longitude=" + points.map(p => p[1].toFixed(3)).join(",") + "&hourly=" + fields.join(",") +
    "&snowfall_unit=inch&precipitation_unit=inch&temperature_unit=fahrenheit&wind_speed_unit=mph" +
    "&forecast_days=" + model.days + "&timeformat=unixtime&models=" + model.key;
}

// 96-point grid, 50 miles around central North Carolina.
const grid = [];
for (let row = 0; row < 8; row += 1) {
  for (let column = 0; column < 12; column += 1) {
    grid.push([36.2 - 0.72 + 1.45 * (row + 0.5) / 8, -79.8 - 0.9 + 1.8 * (column + 0.5) / 12]);
  }
}
// Spread-out U.S. points, to find snow and freezing rain somewhere.
const national = [
  [47.6, -122.3], [45.5, -122.7], [47.7, -117.4], [43.6, -116.2], [46.9, -96.8], [45.0, -93.3], [41.6, -93.6], [39.1, -94.6],
  [35.5, -97.5], [41.9, -87.6], [42.3, -83.0], [39.8, -86.2], [42.9, -78.9], [44.5, -73.2], [43.7, -70.3], [40.4, -80.0],
  [38.4, -81.6], [36.2, -79.8], [35.6, -82.6], [40.8, -111.9], [39.7, -105.0], [44.8, -106.9], [46.6, -112.0], [42.9, -106.3]
];

const out = { generatedAt: new Date().toISOString(), models: {} };

for (const model of MODELS) {
  const report = out.models[model.label] = {};
  for (const [name, points] of [["carolinaGrid", grid], ["national", national]]) {
    const { status, json } = await get(forecastUrl(points, FIELDS, model));
    const result = report[name] = { status, error: json?.error ? String(json.reason || "error") : null };
    if (status !== 200 || !json || json.error) continue;
    const locations = Array.isArray(json) ? json : [json];
    result.locations = locations.length;
    result.fields = {};
    for (const field of FIELDS) {
      let cells = 0, min = Infinity, max = -Infinity, lastHour = -1;
      for (const location of locations) {
        let any = false;
        (location.hourly?.[field] || []).forEach((value, hour) => {
          if (value == null || !Number.isFinite(Number(value))) return;
          any = true;
          min = Math.min(min, value);
          max = Math.max(max, value);
          lastHour = Math.max(lastHour, hour);
        });
        if (any) cells += 1;
      }
      result.fields[field] = { cells, min: cells ? min : null, max: cells ? max : null, lastHour };
    }
    let freezingHours = 0, freezingPoints = 0;
    for (const location of locations) {
      const hits = (location.hourly?.weather_code || []).filter(code => FREEZING.has(code)).length;
      freezingHours += hits;
      if (hits) freezingPoints += 1;
    }
    result.freezingRainCodes = { hours: freezingHours, points: freezingPoints };
    await pause(20000);
  }
  const meta = model.key === "gfs_seamless" ? "ncep_gfs013" : model.key;
  const { status, json } = await get("https://api.open-meteo.com/data/" + meta + "/static/meta.json");
  report.metadata = { status, initializedAt: json?.last_run_initialisation_time ?? null, availableAt: json?.last_run_availability_time ?? null };
}

console.log(JSON.stringify(out, null, 1));
