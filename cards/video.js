/* فيديو البطاقة بالتلاوة، يُصنع كله في المتصفح (2027-01-02).
   الطريق الأول: WebCodecs (H.264 وAAC) في ملف mp4 بمكتبة mp4-muxer، أسرع من زمن التلاوة.
   الثاني: تسجيل المتصفح (MediaRecorder) بزمن التلاوة، لسفاري الذي لا يرمّز الصوت وحده.
   الثالث: الأول مع صوت Opus، لمتصفح بلا AAC. الصوت من ملف القارئ كما هو بلا تعديل. */
(function () {
  'use strict';
  const FPS = 25, GAP = .1, TAIL = 1, FADE = .4, RATE = 48000, wait = ms => new Promise(r => setTimeout(r, ms));
  const pick = async (C, list, base) => { for (const codec of list) { try { const s = await C.isConfigSupported({ ...base, codec }); if (s.supported) return { ...base, codec }; } catch (e) {} } return null; };
  const rec = t => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t) ? t : '';
  async function plan(H) {
    const v = window.VideoEncoder && window.AudioEncoder !== undefined ? await pick(VideoEncoder, ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f'], { width: 1080, height: H, bitrate: 4e6, framerate: FPS }) : null;
    const A = l => pick(AudioEncoder, l, { sampleRate: RATE, numberOfChannels: 2, bitrate: 128000 });
    const aac = v && await A(['mp4a.40.2']); if (aac) return { k: 'codec', v, a: aac, mux: 'aac', ext: 'mp4', type: 'video/mp4' };
    const m = rec('video/mp4;codecs=avc1.42E01E,mp4a.40.2') || rec('video/mp4;codecs=avc1.640028,mp4a.40.2'); if (m) return { k: 'rec', mime: m, ext: 'mp4', type: 'video/mp4' };
    const op = v && await A(['opus']); if (op) return { k: 'codec', v, a: op, mux: 'opus', ext: 'mp4', type: 'video/mp4' };
    const w = rec('video/webm;codecs=vp9,opus') || rec('video/webm'); return w ? { k: 'rec', mime: w, ext: 'webm', type: 'video/webm' } : null;
  }
  const can = () => !!(window.OfflineAudioContext && ((window.VideoEncoder && window.AudioEncoder) || (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream)));

  /* o: {H, look, layers: [canvas لكل مقطع], files: [[روابط المقطع الصوتي]...], footer(x), max, ctx, signal:{stop}, step(0..1)} */
  async function make(o) {
    const P = await plan(o.H); if (!P) throw new Error('support');
    const live = () => { if (o.signal.stop) throw new Error('stop'); };
    // الصوت
    const dec = new OfflineAudioContext(2, 1, RATE), bufs = []; let got = 0;
    for (const urls of o.files) {
      let b = null;
      for (const u of urls) { live(); try { const r = await fetch(u); if (!r.ok) continue; b = await dec.decodeAudioData(await r.arrayBuffer()); break; } catch (e) {} }
      if (!b) throw new Error('audio'); bufs.push(b); o.step(.15 * ++got / o.files.length);
    }
    let t = .5; const at = bufs.map(b => { const s = t; t += b.duration + GAP; return s; }), total = t - GAP + TAIL;
    if (total > o.max) throw new Error('long');
    live();
    const mix = new OfflineAudioContext(2, Math.ceil(total * RATE), RATE); bufs.forEach((b, i) => { const s = mix.createBufferSource(); s.buffer = b; s.connect(mix.destination); s.start(at[i]); });
    const pcm = await mix.startRendering(); live();
    // الصورة: خلفية تتحرك ببطء شديد، وفوقها نص المقطع الجاري
    const big = Cards.canvas(Math.round(1080 * 1.08), Math.round(o.H * 1.08)), bx = big.getContext('2d'); bx.scale(1.08, 1.08); Cards.LOOKS[o.look].bg(bx, o.H);
    const still = ['emerald', 'navy', 'mushaf', 'white', 'black'].includes(Cards.LOOKS[o.look].id);   // ما له إطار لا يتحرك
    const c = Cards.canvas(1080, o.H), x = c.getContext('2d', { alpha: false });
    const paint = s => {
      const z = still ? 0 : .5 - .5 * Math.cos(Math.PI * Math.min(1, s / total)), w = big.width - (big.width - 1080) * z, h = big.height - (big.height - o.H) * z;
      x.globalAlpha = 1; x.drawImage(big, (big.width - w) / 2, (big.height - h) / 2, w, h, 0, 0, 1080, o.H);
      let i = at.length - 1; while (i > 0 && s < at[i] - GAP) i--;
      const from = i ? at[i] - GAP : 0, to = i < at.length - 1 ? at[i + 1] - GAP : Infinity;
      x.globalAlpha = Math.max(0, Math.min(1, i ? (s - from) / FADE : 1, (to - s) / (FADE * .6))); x.drawImage(o.layers[i], 0, 0); x.globalAlpha = 1; o.footer(x);
    };
    return (P.k === 'codec' ? codec : record)(P, o, c, paint, pcm, total, live);
  }
  async function codec(P, o, c, paint, pcm, total, live) {
    const M = window.Mp4Muxer, target = new M.ArrayBufferTarget(); let bad = null;
    const mux = new M.Muxer({ target, fastStart: 'in-memory', firstTimestampBehavior: 'offset', video: { codec: 'avc', width: 1080, height: o.H, frameRate: FPS }, audio: { codec: P.mux, sampleRate: RATE, numberOfChannels: 2 } });
    const V = new VideoEncoder({ output: (k, m) => mux.addVideoChunk(k, m), error: e => { bad = e; } }), A = new AudioEncoder({ output: (k, m) => mux.addAudioChunk(k, m), error: e => { bad = e; } });
    try {
      V.configure({ ...P.v, avc: { format: 'avc' } }); A.configure(P.a);
      const L = pcm.getChannelData(0), R = pcm.getChannelData(1), N = 4800;
      for (let i = 0; i < L.length; i += N) { const n = Math.min(N, L.length - i), d = new Float32Array(2 * n); d.set(L.subarray(i, i + n)); d.set(R.subarray(i, i + n), n); const a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / RATE * 1e6), data: d }); A.encode(a); a.close(); }
      const F = Math.ceil(total * FPS);
      for (let f = 0; f < F; f++) {
        paint(f / FPS); const v = new VideoFrame(c, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); V.encode(v, { keyFrame: f % (FPS * 2) === 0 }); v.close();
        while (V.encodeQueueSize > 6) { await wait(4); live(); if (bad) throw bad; }
        if (f % 10 === 0) { o.step(.15 + .84 * f / F); await wait(0); live(); if (bad) throw bad; }
      }
      await Promise.all([V.flush(), A.flush()]); if (bad) throw bad; mux.finalize();
    } finally { try { V.close(); } catch (e) {} try { A.close(); } catch (e) {} }
    return { blob: new Blob([target.buffer], { type: P.type }), ext: P.ext, secs: total };
  }
  async function record(P, o, c, paint, pcm, total, live) {
    const X = o.ctx; await X.resume(); paint(0);
    const dst = X.createMediaStreamDestination(), s = X.createBufferSource(); s.buffer = pcm; s.connect(dst);
    const R = new MediaRecorder(new MediaStream([...c.captureStream(FPS).getVideoTracks(), ...dst.stream.getAudioTracks()]), { mimeType: P.mime, videoBitsPerSecond: 4e6, audioBitsPerSecond: 128000 }), parts = [];
    const end = new Promise((ok, no) => { R.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; R.onstop = ok; R.onerror = no; });
    R.start(1000); const t0 = X.currentTime; s.start(t0);
    try { for (let t; (t = X.currentTime - t0) < total;) { live(); paint(t); o.step(.15 + .84 * t / total); await new Promise(r => document.hidden ? setTimeout(r, 100) : requestAnimationFrame(r)); } } finally { try { s.stop(); } catch (e) {} R.stop(); }
    await end; return { blob: new Blob(parts, { type: P.type }), ext: P.ext, secs: total };
  }
  window.CardVideo = { make, can, plan };
})();
