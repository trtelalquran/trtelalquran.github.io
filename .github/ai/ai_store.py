# -*- coding: utf-8 -*-
"""دفتر الصرف وذاكرة الترجمة المشتركة بين كل الفروع والجولات (2026-12-28).

يُحفظان في مرجع git مستقل (refs/trtel/ai) في المستودع نفسه: ليس فرعًا، فلا يبني نشرًا ولا يظهر في طلبات الدمج،
ويراه كل فرع قبل الدمج. كل جولة تكتب ملفيها وحدها فلا تتعارض الجولات المتزامنة:
  spend/<بداية الدورة>/<الجولة>.json   ما صُرف في الجولة
  tm/<الجولة>.json                     ما تُرجم (t) وما تركه المراجع (h)

ويُحفظ أثناء الجولة لا في آخرها، فلا يضيع ما دُفع ثمنه إن تعطلت أو رُفض دفع نتيجتها.
إن تعذرت قراءة الدفتر يتوقف الصرف (StoreError) بدل أن يستمر بلا حد.
"""
import datetime, json, os, subprocess, sys, tempfile, threading, time

REF = 'refs/trtel/ai'
FLUSH_EVERY = 45
CYCLE_DAY = 23  # يوم تجدد الرصيد
HERE = os.path.dirname(os.path.abspath(__file__))


class StoreError(RuntimeError):
    pass


def cycle(now=None):
    """بداية دورة الرصيد الحالية بتوقيت الرياض، مثل 2026-12-23."""
    d = (now or datetime.datetime.now(datetime.timezone.utc)).astimezone(datetime.timezone(datetime.timedelta(hours=3))).date()
    if d.day < CYCLE_DAY:
        d = d.replace(day=1) - datetime.timedelta(days=1)
    return d.replace(day=CYCLE_DAY).isoformat()


def git(*a, stdin=None, env=None, check=True):
    r = subprocess.run(['git', *a], input=stdin, capture_output=True, env={**os.environ, **(env or {})})
    if check and r.returncode:
        raise StoreError(f'git {a[0]}: {r.stderr.decode("utf-8", "replace").strip()[-200:]}')
    return r.stdout


class Store:
    def __init__(self, kind='translate', run=None):
        self.kind = kind
        self.run = run or '-'.join([os.environ.get('GITHUB_RUN_ID') or f'local{int(time.time())}{os.getpid()}',
                                    os.environ.get('GITHUB_RUN_ATTEMPT', '1')])
        self.cycle = cycle()
        self.usd = 0.0
        self.saved = False   # صار true بعد أول حفظ ناجح
        self.new_t, self.new_h = [], []
        self.lock, self.io = threading.Lock(), threading.Lock()
        self.files, self.blobs, self.head = {}, {}, None
        self._pull()
        self.limit, self.before = self._limit()
        self.last = time.time()

    # ------------------------------------------------ القراءة
    def _pull(self):
        """يقرأ آخر حالة من المستودع. غياب المرجع أول مرة ليس خطأ، أما تعذر الاتصال فخطأ."""
        remote = git('ls-remote', 'origin', REF).split()
        if not remote:
            self.head, self.files = None, {}
            return
        git('fetch', '-q', '--no-tags', 'origin', f'+{REF}:{REF}')
        head = git('rev-parse', REF).decode().strip()
        if head == self.head:
            return
        files = {}
        for row in git('ls-tree', '-r', '-z', '--full-tree', head).decode('utf-8').split('\0'):
            if not row: continue
            meta, name = row.split('\t', 1); sha = meta.split()[2]
            if sha not in self.blobs:
                self.blobs[sha] = json.loads(git('cat-file', 'blob', sha))
            files[name] = self.blobs[sha]
        self.files, self.head = files, head

    def _limit(self):
        """الحد من main لا من الفرع. النسخة المحلية تُقرأ فقط إن لم يصل الملف إلى main بعد."""
        # النسخة الضحلة (checkout في GitHub) تكفيها لقطة واحدة؛ بلا ذلك يُنزّل تاريخ الموقع كله
        depth = ['--depth=1'] if git('rev-parse', '--is-shallow-repository').strip() == b'true' else []
        git('fetch', '-q', '--no-tags', *depth, 'origin', '+refs/heads/main:refs/trtel/main')
        raw = git('show', 'refs/trtel/main:.github/ai/budget.json', check=False)
        b = json.loads(raw) if raw else json.load(open(os.path.join(HERE, 'budget.json'), encoding='utf-8'))
        key = self.kind + '_usd'
        return (float(b.get('raise', {}).get(self.cycle, {}).get(key, b[key])),
                float(b.get('spent_before', {}).get(self.cycle, {}).get(key, 0)))

    def spent(self):
        """صرف الدورة كله لهذا النوع: كل الجولات وهذه الجولة."""
        mine = f'spend/{self.cycle}/{self.run}.json'
        others = sum(v['usd'] for n, v in self.files.items()
                     if n.startswith(f'spend/{self.cycle}/') and n != mine and v['kind'] == self.kind)
        return self.before + others + self.usd

    def memory(self):
        """(الترجمات، المتروك): {(لغة، عربي، إنجليزي): نص} و{...: (السبب، المقترح)}."""
        t, h = {}, {}
        runs = [v for n, v in sorted(self.files.items()) if n.startswith('tm/')]
        with self.lock:
            runs.append({'t': list(self.new_t), 'h': list(self.new_h)})
        for v in runs:
            t.update({(c, a, e): x for c, a, e, x in v['t']})
            h.update({(c, a, e): (r, x) for c, a, e, r, x in v['h']})
        return t, h

    # ------------------------------------------------ الكتابة
    def add(self, done=(), held=()):
        with self.lock:
            self.new_t += done; self.new_h += held

    def flush(self, force=False):
        if not force and time.time() - self.last < FLUSH_EVERY:
            return
        if not self.io.acquire(blocking=force):
            return  # خيط آخر يحفظ الآن
        try:
            with self.lock:
                out = {f'spend/{self.cycle}/{self.run}.json': {
                    'kind': self.kind, 'usd': round(self.usd, 4), 'branch': os.environ.get('GITHUB_HEAD_REF') or os.environ.get('GITHUB_REF_NAME', ''),
                    'at': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ')}}
                if self.new_t or self.new_h:
                    out[f'tm/{self.run}.json'] = {'t': list(self.new_t), 'h': list(self.new_h)}
            for i in range(8):
                try:
                    self._pull(); self._push(out); break
                except StoreError:
                    if i == 7: raise
                    time.sleep(min(2 ** i, 15))
            self.last = time.time()
        finally:
            self.io.release()

    def _push(self, out):
        with tempfile.TemporaryDirectory() as d:
            env = {'GIT_INDEX_FILE': os.path.join(d, 'index')}
            who = {k: 'trtel-ai' if k.endswith('NAME') else 'trtel-ai@users.noreply.github.com'
                   for k in ('GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL')}
            git('read-tree', *([self.head] if self.head else ['--empty']), env=env)
            for name, v in out.items():
                blob = git('hash-object', '-w', '--stdin', stdin=json.dumps(v, ensure_ascii=False, separators=(',', ':')).encode()).decode().strip()
                git('update-index', '--add', '--cacheinfo', f'100644,{blob},{name}', env=env)
            tree = git('write-tree', env=env).decode().strip()
            c = git('commit-tree', tree, *(['-p', self.head] if self.head else []), '-m', f'{self.kind} {self.run}', env=who).decode().strip()
            git('push', '-q', 'origin', f'{c}:{REF}')  # بلا إجبار: إن سبقتنا جولة يُرفض فنعيد القراءة
            git('update-ref', REF, c)
        self.files, self.head, self.saved = {**self.files, **out}, c, True
