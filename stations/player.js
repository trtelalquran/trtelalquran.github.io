/* مشغّل المحطات (2026-12-28): عنصر صوت واحد، وموضع كل محطة يُحسب من الساعة فيسمع الجميع الشيء نفسه بلا بث.
   الانتقال بين المصادر بقاعدة مشغّل إذاعة المعاني: انتظار 8 ثوانٍ أو توقفان خلال 3 دقائق ينقل من الأول إلى التالي، والخطأ ينقل لما لم يُجرَّب. */
(function (G) {
  'use strict';
  const STALL = 8000, WINDOW = 180000, BACKOFF = 600000, LAG = 180000, TRIES = [3000, 10000, 30000, 60000];

  /* جدول محطة: items عناصرها ومدة كل منها d بالثواني، وepoch بداية الدورة */
  class Schedule {
    constructor(items, epoch) { this.items = items; this.epoch = epoch; let s = 0; this.cum = items.map(i => { const x = s; s += i.d * 1000; return x; }); this.total = s; }
    at(now = Date.now()) {
      const p = ((now - this.epoch) % this.total + this.total) % this.total, c = this.cum;
      let lo = 0, hi = c.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m] <= p) lo = m; else hi = m - 1; }
      return { i: lo, ms: p - c[lo] };
    }
  }

  class Player {
    /* o: {urls(item) → روابطه بالترتيب، onState()} */
    constructor(o) {
      Object.assign(this, o);
      const a = this.a = document.createElement('audio');
      a.preload = 'none'; a.setAttribute('playsinline', ''); a.id = 'au'; document.body.appendChild(a);   // في الصفحة، ليراه مشغّل الموقع حين تكون المحطات تبويبًا فيه
      this.sch = null; this.i = 0; this.want = false; this.loading = false; this.lost = false;
      this.src = 0; this.tried = new Set(); this.offUntil = 0; this.strikes = 0; this.stalls = []; this.fails = 0;
      a.addEventListener('loadedmetadata', () => this.meta());
      a.addEventListener('playing', () => { this.loading = this.fresh = this.lost = false; this.fails = 0; this.calm(); this.onState(); });
      a.addEventListener('waiting', () => { if (this.want && !this.fresh && !this.loading) this.stalled(); this.arm(); this.onState(); });
      a.addEventListener('ended', () => this.ended());
      a.addEventListener('error', () => { if (this.want && a.getAttribute('src')) this.fail(); });
      // إيقاف من خارج الصفحة: مكالمة أو نزع السماعة أو زر النظام
      a.addEventListener('pause', () => { if (this.want && !this.loading && !a.ended) { this.want = false; this.calm(); } this.onState(); });
      addEventListener('online', () => { if (this.want && (this.lost || a.readyState < 3)) this.live(); });
    }
    get item() { return this.sch ? this.sch.items[this.i] : null; }
    get busy() { return this.want && (this.loading || this.a.readyState < 3); }
    /* موضع التلاوة الجارية: من الصوت إن كان يعمل، وإلا فمن الساعة */
    get pos() { return this.a.readyState && !this.loading ? this.a.currentTime * this.k * 1000 : this.sch ? this.sch.at().ms : 0; }

    play(sch) { this.sch = sch; this.want = true; this.fails = 0; this.live(); }
    live() { const p = this.sch.at(); this.i = p.i; this.lost = false; this.tried.clear(); this.src = 0; this.open(true); }
    stop() { this.want = this.loading = false; this.calm(); this.a.pause(); this.onState(); }

    /* sync: يبدأ من موضع الساعة. وإلا فمن أول التلاوة */
    open(sync, ms) {
      const u = this.urls(this.item);
      if (!this.src && Date.now() < this.offUntil && u.length > 1) this.src = 1;
      if (this.src >= u.length) this.src = 0;
      this.sync = sync; this.from = ms || 0; this.k = 1; this.loading = this.fresh = true;
      this.a.src = u[this.src]; this.arm();
      const src = this.a.src, p = this.a.play();
      if (p) p.catch(e => { if (e && e.name === 'NotAllowedError' && src === this.a.src) this.stop(); });   // المتصفح يشترط لمسة
      this.onState();
    }
    meta() {
      const it = this.item, d = this.a.duration, s = it.k;
      // ترجمات معدلها الفعلي أقل من المكتوب في ترويستها: يُصحَّح القفز في المتصفح الذي يحسب من الترويسة وحده
      this.k = s && isFinite(d) && Math.abs(it.d / d - s) < Math.abs(it.d / d - 1) ? s : 1;
      let ms = this.from;
      if (this.sync) { const p = this.sch.at(); if (p.i === this.i) ms = p.ms; }
      const max = (isFinite(d) ? d * this.k : it.d) * 1000 - 500;
      if (ms > 1500) try { this.a.currentTime = Math.max(0, Math.min(ms, max)) / 1000 / this.k; } catch (e) {}
    }
    ended() {
      if (!this.want) return;
      // التالية من أولها بلا قطع، والقفز لموضع الساعة فقط إن كبر التأخر عنها
      const n = (this.i + 1) % this.sch.items.length, p = this.sch.at();
      this.tried.clear(); this.src = 0;
      if (p.i === this.i || (p.i === n && p.ms <= LAG)) { this.i = n; this.open(false); } else { this.i = p.i; this.open(true); }
    }

    arm() { this.calm(); if (this.want) this.timer = setTimeout(() => this.slow(), STALL); }
    calm() { clearTimeout(this.timer); }
    stalled() { const t = Date.now(); this.stalls = this.stalls.filter(x => t - x < WINDOW); this.stalls.push(t); if (this.stalls.length >= 2) this.slow(true); }
    slow(soft) {
      if (!this.want) return;
      if (navigator.onLine === false) { if (!soft) this.gone(); return; }
      if (this.src === 0 && this.urls(this.item).length > 1) return this.move(1);
      if (!soft) this.timer = setTimeout(() => { if (this.want && this.a.readyState < 3) this.fail(); }, STALL * 2);
    }
    fail() {
      this.tried.add(this.src);
      const n = this.urls(this.item).findIndex((u, i) => !this.tried.has(i));
      if (n < 0 || navigator.onLine === false) this.gone(); else this.move(n);
    }
    move(n) {
      const ms = this.loading ? this.from : this.pos;
      if (this.src === 0) this.offUntil = Date.now() + BACKOFF * Math.pow(2, Math.min(2, this.strikes++));
      this.tried.add(this.src); this.src = n; this.stalls = [];
      this.open(this.sync && this.loading, ms);
    }
    /* فشلت المصادر كلها أو انقطع الإنترنت: نعيد المحاولة على فترات متباعدة، ورجوع الإنترنت يعيدها فورًا */
    gone() {
      this.calm(); this.loading = false; this.lost = true; this.offUntil = 0; this.onState();
      this.timer = setTimeout(() => { if (this.want) this.live(); }, TRIES[Math.min(this.fails++, TRIES.length - 1)]);
    }
  }
  G.Stations = { Schedule, Player };
})(typeof window === 'undefined' ? globalThis : window);
