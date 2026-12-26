/* مشغّل «إذاعة معاني القرآن» (2026-12-24): عنصر صوت واحد يخدم الإذاعة المحسوبة والاستماع الشخصي.
   المنطق نفسه في التطبيق (PlaybackService وSourceGuard وTrueRate): سورة بعد سورة، وانتقال للمصدر الاحتياطي عند العطل أو البطء. */
(function (G) {
  'use strict';
  const STALL = 8000, WINDOW = 180000, BACKOFF = 600000, SETTLED = 60000;
  const mod = (a, n) => ((a % n) + n) % n;

  class Player {
    /* o: {epoch, sources(t) → روابط، onState()، onEnd(t, n, سُمعت؟)، onLost()، onOk()، onTry() مع كل انتظار} */
    constructor(o) {
      Object.assign(this, o);
      const a = this.a = document.createElement('audio');
      a.preload = 'none'; a.setAttribute('playsinline', '');
      this.t = null; this.n = 0; this.live = true; this.want = false; this.rate = 1;
      this.k = 1; this.base = 0; this.pend = -1; this.loading = false; this.lost = false;
      this.src = 0; this.tried = new Set(); this.kept = 0; this.keptTo = 0; this.strikes = 0; this.switched = 0; this.stalls = [];
      this.heard = 0; this.last = -1;
      a.addEventListener('loadedmetadata', () => this.meta());
      a.addEventListener('playing', () => { this.loading = false; this.fresh = false; this.calm(); if (this.lost) this.lost = false; this.onOk(); this.onState(); });
      a.addEventListener('waiting', () => { if (!this.fresh && !this.loading) this.stalled(); this.arm(); this.onState(); });
      a.addEventListener('timeupdate', () => this.count());
      a.addEventListener('ended', () => this.ended());
      a.addEventListener('error', () => { if (a.getAttribute('src')) this.fail(); });
      // إيقاف من خارج الصفحة: مكالمة أو نزع السماعة أو زر النظام
      a.addEventListener('pause', () => { if (this.want && !this.loading && !a.ended) { this.want = false; this.calm(); } this.last = -1; this.onState(); });
      a.addEventListener('play', () => this.onState());
    }

    total(t) { return t.dur.reduce((x, y) => x + y, 0) * 1000; }
    /* الموضع الآن في إذاعة اللغة: جدول ثابت يسمعه الجميع معًا بلا بث */
    spot(t, now = Date.now()) {
      let p = mod(now - this.epoch, this.total(t));
      for (let i = 0; i < 114; i++) { const d = t.dur[i] * 1000; if (p < d) return { n: i + 1, ms: p }; p -= d; }
      return { n: 1, ms: 0 };
    }

    get active() { return this.want; }
    get busy() { return this.want && (this.loading || this.a.readyState < 3); }
    get dur() { return this.t ? this.t.dur[this.n - 1] * 1000 : 0; }

    /* الأذرية والبرتغالية والآسامية معدلها الفعلي أقل من المكتوب في ترويستها 0.23%: المتصفح الذي يحسب القفز من الترويسة يُصحَّح،
       والذي يعرف المدة الحقيقية يبقى كما هو. ويُعرف ذلك من المدة التي يعطيها لملف السورة. */
    get pos() {
      if (this.pend >= 0) return this.pend;
      const c = this.a.currentTime;
      return (this.k === 1 ? c : this.base * this.k + (c - this.base)) * 1000;
    }
    seek(ms) {
      ms = Math.max(0, Math.min(ms, Math.max(0, this.dur - 1500)));
      if (!this.a.readyState) { this.pend = ms; return; }
      this.pend = -1; this.last = -1; this.fresh = true;
      this.base = ms / 1000 / this.k;
      try { this.a.currentTime = this.base; } catch (e) {}
      this.onState();
    }
    meta() {
      const d = this.a.duration, s = this.t && this.t.scale || 1;
      this.k = s !== 1 && isFinite(d) && d > 0 && Math.abs(this.t.dur[this.n - 1] / d - s) < Math.abs(this.t.dur[this.n - 1] / d - 1) ? s : 1;
      this.base = 0;
      if (this.live && this.at) { const x = this.spot(this.t); if (x.n === this.n) this.pend = x.ms; }
      const p = this.pend; this.pend = -1;
      if (p > 0) this.seek(p);
      this.a.playbackRate = this.live ? 1 : this.rate;
    }

    list() { return this.sources(this.t); }
    open(ms) {
      const u = this.list(), pad = String(this.n).padStart(3, '0');
      if (this.src >= u.length) this.src = 0;
      this.pend = ms; this.k = 1; this.base = 0; this.loading = true; this.fresh = true; this.last = -1;
      this.a.src = u[this.src].replace(/\{slugdash\}/g, this.t.slug.replace(/_/g, '-')).replace(/\{slug\}/g, this.t.slug).replace(/\{iso\}/g, this.t.iso).replace(/\{[sn]\}/g, pad);
      this.go();
    }
    go() {
      this.a.playbackRate = this.live ? 1 : this.rate;
      const src = this.a.src, p = this.a.play();
      this.arm();
      if (p) p.catch(e => {
        // المتصفح يشترط لمسة: يبقى الزر «تشغيل». وبقية الأخطاء يصل بها حدث error
        if (e && e.name === 'NotAllowedError' && src === this.a.src) { this.want = false; this.loading = false; this.calm(); this.onOk(); this.onState(); }
      });
      this.onState();
    }

    playLive(t) { const s = this.spot(t); this.start(t, s.n, s.ms, true); }
    start(t, n, ms, live) {
      this.t = t; this.n = n; this.live = !!live; this.at = !!live; this.want = true; this.lost = false; this.heard = 0;
      this.tried.clear();
      this.src = Date.now() < this.keptTo ? this.kept : 0;
      this.open(Math.max(0, Math.min(ms || 0, this.dur - 2000)));
    }
    resume() {
      if (!this.t) return;
      this.want = true;
      if (this.live) return this.playLive(this.t);
      if (this.lost || this.a.error || !this.a.getAttribute('src')) return this.start(this.t, this.n, this.pos, false);
      this.go();
    }
    pause() { this.want = false; this.loading = false; this.calm(); this.a.pause(); this.onState(); }
    /* محاولة جديدة بعد فشل المصادر كلها، أو بدل انتظار بلا إنترنت */
    retry() { if (this.want && (this.lost || this.a.readyState < 3)) { if (this.live) this.playLive(this.t); else this.start(this.t, this.n, this.pos, false); } }
    setRate(r) { this.rate = r; this.a.defaultPlaybackRate = this.live ? 1 : r; if (!this.live) this.a.playbackRate = r; this.onState(); }

    ended() {
      if (!this.want) return;
      const t = this.t, n = this.n, full = this.heard >= t.dur[n - 1] * 900;
      this.n = n % 114 + 1; this.at = false; this.heard = 0; this.tried.clear();
      if (Date.now() >= this.keptTo) this.src = 0;
      this.open(0);
      this.onEnd(t, n, full);
    }
    count() {
      const c = this.a.currentTime, d = c - this.last;
      if (this.last >= 0 && d > 0 && d < 3 * Math.max(1, this.a.playbackRate)) this.heard += d * 1000;
      this.last = c;
    }

    /* ───── الانتقال بين المصادر ───── */
    arm() { this.calm(); if (this.want) { this.timer = setTimeout(() => this.slow(), STALL); this.onTry(); } }
    calm() { clearTimeout(this.timer); }
    stalled() {
      const now = Date.now(); this.stalls.push(now); this.stalls = this.stalls.filter(x => now - x < WINDOW);
      if (this.stalls.length >= 2) this.slow(true);
    }
    slow(soft) {
      if (!this.want) return;
      if (navigator.onLine === false && !soft) return this.gone();
      if (this.src === 0 && this.list().length > 1) return this.move(1);
      // بطء في الاحتياطي أيضًا: نمهله، ثم يُعدّ انقطاعًا إن لم يصل شيء
      if (!soft) this.timer = setTimeout(() => { if (this.want && this.a.readyState < 3) this.gone(); }, STALL * 2);
    }
    fail() {
      if (!this.want) return;
      if (Date.now() - this.switched > SETTLED) this.tried.clear();
      this.tried.add(this.src);
      const next = this.list().findIndex((u, i) => !this.tried.has(i));
      if (next < 0) this.gone(); else this.move(next);
    }
    move(i) {
      const now = Date.now(), p = this.pos;
      if (now - this.switched > 6 * BACKOFF) this.strikes = 0;
      this.tried.add(this.src);
      this.switched = now; this.src = this.kept = i; this.keptTo = now + BACKOFF * Math.pow(2, Math.min(2, this.strikes++)); this.stalls = [];
      this.open(p);
    }
    gone() { this.calm(); this.pend = this.pos; this.loading = false; this.lost = true; this.keptTo = 0; this.src = 0; this.onLost(); this.onState(); }
  }
  G.MaaniPlayer = Player;
})(window);
