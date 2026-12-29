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
  /* داخل تطبيق أندرويد (2026-12-29): المحطة يشغّلها مشغّل التطبيق نفسه، فتكمل والشاشة مطفأة وتظهر في الإشعار والسيارة، وهنا تُعرض حالته فقط.
     العنصر au بلا صوت: واجهة يقرؤها الشريط السفلي في الموقع كعنصر الصوت المعتاد. o: {urls، onState، send(id)، pause()، key(رابط)، onStation(id)} */
  class AppPlayer {
    constructor(o) {
      Object.assign(this, o);
      this.sch = this.id = null; this.i = 0; this.want = this.loading = this.lost = false; this.n = null; this.sentAt = this.at = 0;
      const me = this, a = this.a = document.createElement('audio'); a.id = 'au';
      const get = (k, f) => Object.defineProperty(a, k, { get: f, configurable: true });
      get('paused', () => !me.want); get('src', () => me.item ? me.urls(me.item)[0] : ''); get('currentTime', () => me.pos / 1000); get('duration', () => me.item ? me.item.d : NaN);
      a.play = () => { if (me.sch) me.play(me.sch, me.id); return Promise.resolve(); }; a.pause = () => me.stop();
      document.body.appendChild(a);
    }
    get item() { return this.sch ? this.sch.items[this.i] : null; }
    get busy() { return this.want && this.loading; }
    get pos() { const n = this.n; if (!n || !n.d) return this.sch ? this.sch.at().ms : 0; return (n.t + (n.playing ? (Date.now() - this.at) / 1000 : 0)) * 1000; }
    fire(t) { this.a.dispatchEvent(new Event(t)); }
    play(sch, id) { this.sch = sch; this.id = id; this.i = sch.at().i; this.n = null; this.want = this.loading = true; this.lost = false; this.sentAt = Date.now(); this.send(id); this.onState(); this.fire('play'); }
    stop() { if (this.want) { this.want = this.loading = false; this.pause(); this.fire('pause'); } this.onState(); }
    /* حالة المشغّل من التطبيق: n.stn معرّف المحطة الجارية، وn.k مفتاح ملفها */
    state(n) {
      if (!n) return;
      const was = this.want, i0 = this.i, id0 = this.id;
      if (n.stn && n.stn !== this.id && Date.now() - this.sentAt > 4000 && n.pw) { const s = this.onStation(n.stn); if (s) { this.sch = s; this.id = n.stn; } }   // بُدّلت من السيارة أو الإشعار
      if (!n.stn || n.stn !== this.id || !this.sch) {
        // ما زالت الحالة القديمة تصل قبل أن تبدأ المحطة
        if (!this.want || Date.now() - this.sentAt < 4000) return;
        this.want = this.loading = false; this.n = null; this.fire('pause'); return this.onState();
      }
      if (!n.pw && was && Date.now() - this.sentAt < 1500) return;
      this.n = n; this.at = Date.now(); this.want = !!n.pw; this.loading = !!n.buf; this.lost = !!(n.err && n.pw);
      const its = this.sch.items, p = this.sch.at().i, L = its.length, is = j => this.key(this.urls(its[(j + L) % L])[0]) === n.k;
      const d = [0, -1, 1, -2, 2].find(x => is(p + x)); this.i = d === undefined ? p : (p + d + L) % L; if (d === undefined) this.n = null;   // البث المباشر بلا مفتاح: الموضع من الساعة
      this.onState();
      if (this.want !== was) this.fire(this.want ? 'play' : 'pause'); else if (i0 !== this.i || id0 !== this.id) this.fire('durationchange');
      this.fire('timeupdate');
    }
  }
  G.Stations = { Schedule, Player, AppPlayer };
})(typeof window === 'undefined' ? globalThis : window);
