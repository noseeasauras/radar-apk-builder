// Runs the app's own forecast loader against the live feeds and reports snow-product results.
// Dec 11 2026: rerun for the My HD Radar snow pipeline audit (line widths and navigation changes are unrelated to the loader).
const src = process.argv[2];
const { fetchWeatherModelGrid } = await import(src + "/services/weatherModelGrid.mjs");
const { WEATHER_MODELS } = await import(src + "/domain/weatherModels.mjs");
const places = { "Marquette MI": { latitude: 46.55, longitude: -87.40 }, "Raleigh NC": { latitude: 35.78, longitude: -78.64 } };
// Count every request by status, and wait a minute between loads so one does not use up the next one's limit.
const realFetch = globalThis.fetch;
let seen = {};
globalThis.fetch = async (...args) => {
  try { const r = await realFetch(...args); seen[r.status] = (seen[r.status] || 0) + 1; return r; }
  catch (error) { const why = error.cause?.code || error.name; seen[why] = (seen[why] || 0) + 1; throw error; }
};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
for (const [place, center] of Object.entries(places)) {
  for (const model of WEATHER_MODELS) {
    await wait(65000);
    seen = {};
    try {
      const data = await fetchWeatherModelGrid(model.id, center, 120, undefined, Date.now(), 1.75);
      const out = ["snow", "kuch"].map(id => {
        const c = data.parameterCoverage?.[id] || {};
        const values = data.cells.flatMap(cell => cell.frames.map(frame => frame.values[id])).filter(Number.isFinite);
        return id + " " + c.validCells + "/" + c.totalCells + " cells, max " + (values.length ? Math.max(...values).toFixed(1) : "n/a") + " in";
      });
      console.log(place, "|", model.label, "|", out.join(" | "), "| run", data.runSelection?.mode, "| profile", data.pressureProfileSource ? (data.pressureProfileSource.available ? "ok" : data.pressureProfileSource.reason) : "own levels", "| requests", JSON.stringify(seen), "| frames", data.frameCount, "| through", new Date(data.cells[0].frames.at(-1).timestamp).toISOString().slice(0, 13) + "Z");
    } catch (error) {
      console.log(place, "|", model.label, "| requests", JSON.stringify(seen), "| ERROR", String(error.message).slice(0, 220));
    }
  }
}
