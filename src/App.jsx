import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createStore } from './lib/storage.js';
import { createFlow } from './lib/flow.js';
import { addDays, todayISO } from './lib/dateUtils.js';
import { CROP_MR, ACT_MR, dateLabel, ORD_MR } from './lib/messages.js';
import { listen, speak, cancelSpeech, getSR, hasMarathiVoice, ERR_MR } from './lib/speech.js';
import { getLocation, fetchWeather, advice, UNAVAILABLE } from './lib/weather.js';

const EMOJI = { sowing: '🌱', irrigation: '💧', fertilizer: '🧪', spraying: '🧴', weeding: '🌿', harvesting: '🌾' };
const GREET = 'नमस्कार! मी तुमचा शेतकरी मित्र. बोलण्यासाठी माईक दाबा.';

function Tiles({ p }) {
  return (<div className="tiles"><div className="tile">🌾<br />{p.crop ? CROP_MR[p.crop] : '?'}</div>
    <div className="tile">{p.activity ? EMOJI[p.activity] : '❓'}<br />{p.activity ? `${p.ordinal ? ORD_MR[p.ordinal] + ' ' : ''}${ACT_MR[p.activity]}` : '?'}</div>
    <div className="tile">📅<br />{dateLabel(p.date, todayISO())}</div></div>);
}
function Entry({ e }) {
  return (<div className="entry"><span className="av">{EMOJI[e.activity]}</span><div><b>{CROP_MR[e.crop]} — {ORD_MR[e.ordinal] || ''} {ACT_MR[e.activity]}</b>{' '}
    {e.sample && <span className="tag">नमुना</span>}<br /><small>{dateLabel(e.date, todayISO())}</small></div></div>);
}

export default function App() {
  const store = useMemo(() => createStore(), []);
  const flow = useMemo(() => createFlow({ store }), [store]);
  const [screen, setScreen] = useState('home');
  const [phase, setPhase] = useState('idle');
  const [msgs, setMsgs] = useState([{ who: 'ai', text: GREET }]);
  const [interim, setInterim] = useState('');
  const [card, setCard] = useState(null);
  const [yesno, setYesno] = useState(false);
  const [typed, setTyped] = useState(false);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [entries, setEntries] = useState(() => store.list());
  const [wx, setWx] = useState(null);
  const fails = useRef(0), stopRef = useRef(null), spokeGreeting = useRef(false), awaiting = useRef(null), alive = useRef(true);
  const refresh = () => setEntries(store.list());
  const supported = !!getSR();

  useEffect(() => { alive.current = true; return () => { alive.current = false; stopRef.current?.(); cancelSpeech(); }; }, []);

  const say = async (reply, aw) => {
    setMsgs((m) => [...m, { who: 'ai', text: reply }]); setPhase('speaking');
    const ok = await speak(reply); if (!alive.current) return;
    setPhase('idle');
    if (ok && aw && supported && !typed) start();
  };
  const process = async (t, conf = 1) => {
    setInterim(''); setMsgs((m) => [...m, { who: 'me', text: t }]); setPhase('processing'); fails.current = 0;
    const r = flow.handle(t, conf);
    setCard(r.card?.pending || null); setYesno(r.awaiting === 'yesno'); awaiting.current = r.awaiting; if (r.saved) { refresh(); setCard(null); }
    if (r.action === 'weather') { setScreen('weather'); loadWeather(); }
    await say(r.reply, r.awaiting === 'yesno' || r.awaiting === 'slot');
  };
  const onError = (k) => {
    setPhase('idle'); setInterim(''); fails.current += 1; setNote(ERR_MR[k] || ERR_MR.other);
    if (k === 'denied' || k === 'network' || k === 'unsupported' || fails.current >= 2) setTyped(true);
    setMsgs((m) => [...m, { who: 'ai', text: ERR_MR[k] || ERR_MR.other }]);
  };
  function start() {
    stopRef.current?.(); setNote(''); setPhase('listening');
    stopRef.current = listen({ onInterim: setInterim, onResult: (t, c) => { if (alive.current) process(t, c); }, onError: (k) => { if (alive.current) onError(k); } });
  }
  const onMic = () => {
    if (phase === 'listening') { stopRef.current?.(); setPhase('idle'); return; }
    if (!spokeGreeting.current) { spokeGreeting.current = true; speak(GREET).then(() => alive.current && start()); setScreen('talk'); return; }
    setScreen('talk'); start();
  };
  const loadWeather = async () => {
    setWx({ loading: true });
    try { const loc = await getLocation(); const w = await fetchWeather(loc); setWx(w.ok ? w : { error: true }); }
    catch (e) { setWx({ error: true, why: e?.code === 1 ? (window.isSecureContext ? 'परवानगी' : 'https') : 'स्थान' }); }
  };
  const reset = () => { if (window.confirm('सर्व नोंदी पुसायच्या का?')) { store.clear(); refresh(); } };
  const demo = () => { store.addDemo(todayISO(), addDays) ; refresh(); };
  const submitText = (e) => { e.preventDefault(); if (!text.trim()) return; const t = text; setText(''); stopRef.current?.(); process(t, 1); setScreen('talk'); };
  const answer = (t) => { stopRef.current?.(); cancelSpeech(); process(t, 1); };

  return (<div className="app">
    <header><h1>🌾 शेतकरी मित्र</h1><p>तुमचा स्मार्ट शेती मित्र</p></header>
    {!supported && <div className="banner">⚠️ हा ब्राउझर आवाज ओळखत नाही. कृपया Android Chrome वापरा किंवा "लिहून सांगा" वापरा.</div>}
    {!store.persistent && <div className="banner">⚠️ नोंदी फक्त या सत्रापुरत्या राहतील (साठवण बंद आहे).</div>}
    {typeof speechSynthesis !== 'undefined' && !hasMarathiVoice() && <div className="banner">ℹ️ मराठी आवाज सापडला नाही; दुसरा आवाज वापरला जाईल.</div>}
    {screen === 'home' && <>
      <div className="card"><span className="av">🧑‍🌾</span> {GREET}<br /><button className="b light" onClick={() => speak(GREET)}>🔁 पुन्हा ऐका</button></div>
      <button className={`mic ${phase}`} aria-label="बोला" onClick={onMic}>{phase === 'listening' ? '⏹' : '🎤'}</button>
      <div className="state">{{ idle: 'बोलण्यासाठी माईक दाबा', listening: 'ऐकत आहे…', processing: 'समजून घेत आहे…', speaking: 'बोलत आहे…' }[phase]}</div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="b" onClick={() => { setScreen('talk'); answer('पिकाचा सल्ला'); }}>🌱 पीक सल्ला</button>
        <button className="b" onClick={() => { setScreen('weather'); loadWeather(); }}>⛅ हवामान</button>
        <button className="b" onClick={() => setScreen('diary')}>📒 माझी शेती वही</button></div>
      <div className="card"><b>अलीकडील नोंदी</b>{entries.length ? [...entries].reverse().slice(0, 3).map((e) => <Entry key={e.id} e={e} />) : <p>अजून नोंद नाही. माईक दाबून सांगा: "कापसाला फवारणी केली".</p>}</div></>}
    {screen === 'talk' && <>
      <button className="b light" onClick={() => { stopRef.current?.(); cancelSpeech(); setPhase('idle'); setScreen('home'); }}>← मागे</button>
      {msgs.map((m, i) => (<div key={i} className={`bub ${m.who}`}>{m.who === 'ai' && <span className="av">🧑‍🌾 </span>}{m.text}{m.who === 'ai' && <button className="b light" onClick={() => speak(m.text)}>🔁</button>}</div>))}
      {interim && <div className="bub me"><i>{interim}…</i></div>}
      {card && <div className="card"><Tiles p={card} /></div>}
      {yesno && <div className="row"><button className="b" onClick={() => answer('हो')}>✅ हो</button><button className="b no" onClick={() => answer('नाही')}>❌ नाही</button></div>}
      {note && <div className="banner">{note} <button className="b" onClick={start}>🔄 पुन्हा प्रयत्न</button></div>}
      <button className={`mic ${phase}`} aria-label="बोला" onClick={onMic}>{phase === 'listening' ? '⏹' : '🎤'}</button>
      <div className="state">{{ idle: 'माईक दाबा', listening: 'ऐकत आहे…', processing: 'समजून घेत आहे…', speaking: 'बोलत आहे…' }[phase]}</div></>}
    {screen === 'weather' && <>
      <button className="b light" onClick={() => setScreen('home')}>← मागे</button>
      <div className="card">{!wx || wx.loading ? <p>⏳ हवामान आणत आहे… (स्थानाची परवानगी द्या)</p> : wx.error ? <><p>{UNAVAILABLE}</p>{wx.why === 'परवानगी' && <p>📍 स्थानाची परवानगी बंद आहे. ब्राउझर सेटिंगमध्ये Location परवानगी द्या.</p>}{wx.why === 'https' && <p>🔒 स्थान मिळण्यासाठी पेज HTTPS (किंवा localhost) वर उघडा.</p>}{wx.why === 'स्थान' && <p>📍 स्थान मिळाले नाही किंवा इंटरनेट बंद आहे.</p>}<button className="b" onClick={loadWeather}>🔄 पुन्हा प्रयत्न</button></> :
        <><b>📍 {wx.lat.toFixed(2)}, {wx.lon.toFixed(2)}</b><br /><small>वेळ: {wx.time}</small>
          <p>🌡️ {wx.temp}°C &nbsp; 💨 {wx.wind} किमी/तास &nbsp; 🌧️ {wx.rain ?? '—'}%</p><p>{advice(wx)}</p>
          <button className="b light" onClick={() => speak(advice(wx))}>🔁 ऐका</button><p><small>स्रोत: Open-Meteo</small></p></>}</div></>}
    {screen === 'diary' && <>
      <button className="b light" onClick={() => setScreen('home')}>← मागे</button>
      <div className="card"><b>📒 माझी शेती वही</b>{entries.length ? [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).map((e) => <Entry key={e.id} e={e} />) : <p>तुमच्या वहीत अजून नोंद नाही.</p>}</div></>}
    {typed && <form onSubmit={submitText} className="card"><input className="t" value={text} onChange={(e) => setText(e.target.value)} placeholder="येथे लिहा…" aria-label="लिहून सांगा" /><button className="b" type="submit">पाठवा</button></form>}
    <div className="foot"><button className="b alt" onClick={demo}>डेमो डेटा</button><button className="b no" onClick={reset}>रीसेट</button><button className="b alt" onClick={() => setTyped((t) => !t)}>⌨️ लिहून सांगा</button></div>
  </div>);
}
