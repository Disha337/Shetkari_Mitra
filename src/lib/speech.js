export const getSR = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition || null;
const nl = (l) => String(l || '').replace('_', '-').toLowerCase();
export function pickVoice(voices = []) {
  return voices.find((v) => nl(v.lang).startsWith('mr')) || voices.find((v) => nl(v.lang).startsWith('hi')) || null;
}
let token = 0;
export const hasMarathiVoice = () => !!globalThis.speechSynthesis?.getVoices().some((v) => nl(v.lang).startsWith('mr'));
export function cancelSpeech() { token++; try { globalThis.speechSynthesis?.cancel(); } catch { /* ignore */ } }
/** Resolves when finished. Stale callbacks (cancelled utterances) are ignored via token; 15s safety timeout. */
export function speak(text) {
  return new Promise((resolve) => {
    const ss = globalThis.speechSynthesis;
    if (!ss) return resolve(false);
    cancelSpeech(); const my = token;
    const u = new SpeechSynthesisUtterance(text); const v = pickVoice(ss.getVoices());
    u.lang = v ? v.lang : 'mr-IN'; if (v) u.voice = v; u.rate = 0.9;
    let done = false; const fin = (ok) => { if (done) return; done = true; clearTimeout(tm); resolve(ok && my === token); };
    const tm = setTimeout(() => fin(true), 15000);
    u.onend = () => fin(true); u.onerror = () => fin(false);
    try { ss.speak(u); } catch { fin(false); }
  });
}
/** One-shot recognition. kinds: silence | denied | network | unsupported | other */
export function listen({ onInterim, onResult, onError }) {
  const SR = getSR(); if (!SR) { onError('unsupported'); return () => {}; }
  cancelSpeech();
  const r = new SR(); r.lang = 'mr-IN'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let finished = false;
  const stop = () => { finished = true; clearTimeout(silence); try { r.abort(); } catch { /* ignore */ } };
  const silence = setTimeout(() => { if (!finished) { stop(); onError('silence'); } }, 5000 + 4000);
  r.onresult = (e) => {
    const res = e.results[e.results.length - 1]; const alt = res[0];
    if (!res.isFinal) { onInterim?.(alt.transcript); return; }
    if (finished) return; stop(); onResult(alt.transcript.trim(), alt.confidence || 1);
  };
  r.onerror = (e) => { if (finished) return; stop(); const k = e.error;
    onError(k === 'not-allowed' || k === 'service-not-allowed' ? 'denied' : k === 'network' ? 'network' : k === 'no-speech' ? 'silence' : k === 'aborted' ? 'other' : 'other'); };
  r.onend = () => { if (!finished) { stop(); onError('silence'); } };
  try { r.start(); } catch { stop(); onError('other'); }
  return stop;
}
export const ERR_MR = {
  silence: 'आवाज नीट आला नाही, कृपया फोन जवळ धरून परत बोला.',
  denied: 'मायक्रोफोनची परवानगी बंद आहे. सेटिंगमध्ये परवानगी द्या किंवा लिहून सांगा.',
  network: 'इंटरनेट नाही किंवा आवाज ओळखता आला नाही. कृपया लिहून सांगा.',
  unsupported: 'हा ब्राउझर आवाज ओळखत नाही. कृपया Chrome वापरा किंवा लिहून सांगा.',
  other: 'काहीतरी अडचण आली. कृपया परत प्रयत्न करा किंवा लिहून सांगा.',
};
