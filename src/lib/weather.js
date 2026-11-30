export const UNAVAILABLE = 'हवामानाची माहिती सध्या उपलब्ध नाही. कृपया विश्वासार्ह स्थानिक हवामान अंदाज पहा.';
export const getLocation = (geo = globalThis.navigator?.geolocation) => new Promise((res, rej) => {
  if (!geo) return rej(new Error('nogeo'));
  geo.getCurrentPosition((p) => res({ lat: p.coords.latitude, lon: p.coords.longitude }), rej, { timeout: 8000 });
});
export async function fetchWeather({ lat, lon }, fetchImpl = globalThis.fetch, timeoutMs = 6000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m&hourly=precipitation_probability&forecast_hours=24&timezone=auto`;
    const r = await fetchImpl(u, { signal: ctl.signal });
    if (!r.ok) throw new Error('http');
    const j = await r.json();
    const probs = j.hourly.precipitation_probability.filter((x) => typeof x === 'number');
    return { ok: true, lat, lon, time: j.current.time, temp: j.current.temperature_2m, wind: j.current.wind_speed_10m,
      rain: probs.length ? Math.max(...probs) : null };
  } catch { return { ok: false }; } finally { clearTimeout(t); }
}
export function advice(w) {
  const a = [];
  if (w.rain != null) a.push(w.rain >= 40 ? `पुढील २४ तासांत पावसाची शक्यता ${w.rain}% आहे; फवारणी पावसाने वाहून जाऊ शकते.` : `पुढील २४ तासांत पावसाची शक्यता ${w.rain}% आहे.`);
  a.push(w.wind >= 15 ? `वारा ${w.wind} किमी/तास आहे; जोरदार वाऱ्यात फवारणी भरकटू शकते.` : `वारा ${w.wind} किमी/तास आहे.`);
  a.push(w.temp >= 35 ? `तापमान ${w.temp}°C आहे; उष्णतेत फवारणी टाळा, सकाळी/संध्याकाळी विचार करा.` : `तापमान ${w.temp}°C आहे.`);
  a.push('फवारणी करताना औषधाच्या लेबलवरील सूचना आणि स्थानिक कृषी मार्गदर्शन पाळा.');
  return a.join(' ');
}
