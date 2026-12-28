# -*- coding: utf-8 -*-
"""طبقة مشتركة لمهام ترتيل التلقائية التي تستعمل Anthropic API (الترجمة، فحص قبل النشر، التقرير اليومي).

- المفتاح من متغير البيئة ANTHROPIC_API_KEY فقط (سرّ GitHub أو /etc/trtel-ai/anthropic.env). لا يُكتب في أي ملف.
- بدون مفتاح تعمل السكربتات في وضع «فحص فقط» ولا تستدعي أي نموذج.
- كل استدعاء يُسجّل عدد الرموز وتكلفته التقريبية، ويتوقف السكربت إن تجاوز سقف الجولة (TRTEL_AI_MAX_USD، الافتراضي 3$)
  أو حد الدورة الشهرية لكل الجولات معًا (budget.json، ودفتره في ai_store.py)، أو نفد الرصيد نفسه.
"""
import atexit, json, os, sys, threading
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ai_store

MODEL = os.environ.get('TRTEL_AI_MODEL', 'claude-opus-5-5')
# دولار لكل مليون رمز (إدخال، إخراج) حسب أسعار Anthropic المنشورة 2026-11
PRICE = {'claude-opus-5-5': (4.0, 20.0), 'claude-sonnet-5-5': (2.0, 10.0), 'claude-haiku-5-5': (0.10, 0.50)}
MAX_USD = float(os.environ.get('TRTEL_AI_MAX_USD', '3'))

KIND = os.environ.get('TRTEL_AI_KIND', 'translate')  # translate أو review: لكل نوع حده في budget.json

_client = None
_store = None
_lock = threading.Lock()
_inflight = 0
_finished = False
stopped = ''  # month أو credit: سبب يحتاج قرار المالك، فيُنبَّه
spent = {'in': 0, 'out': 0, 'usd': 0.0, 'calls': 0}


class BudgetExceeded(RuntimeError):
    pass


def store():
    global _store
    with _lock:
        if _store is None:
            _store = ai_store.Store(KIND)
            atexit.register(finish)   # ولو توقف السكربت بخطأ
    return _store


def _start(closing=False):
    """يحجز مكان طلب قبل إرساله، ويحسب الطلبات الجارية وتكملة هذا الطلب (مراجعته) حتى لا يُتجاوز الحد.
    closing: مراجعة ترجمة دُفع ثمنها؛ لا يوقفها إلا نفاد الرصيد، وإلا ضاعت الترجمة وأُعيد دفع ثمنها."""
    global _inflight, stopped
    st = store()
    if not st.saved:
        st.flush(force=True)   # لا صرف قبل التأكد أن الدفتر يُكتب فيه
    with _lock:
        if stopped == 'credit':
            raise BudgetExceeded('نفد رصيد Claude')
        if closing:
            _inflight += 1; return
        pending = 2 * (_inflight + 1) * max(0.05, spent['usd'] / max(spent['calls'], 1))
        if spent['usd'] + pending >= MAX_USD:
            raise BudgetExceeded(f'تجاوز سقف الجولة {MAX_USD}$')
        if st.spent() + pending >= st.limit:
            stopped = 'month'
            raise BudgetExceeded(f'بلغ الصرف حد الدورة {st.limit:g}$ (منذ {st.cycle})، ولا يُستأنف إلا برفع المالك للحد أو ببداية الدورة التالية')
        _inflight += 1


def finish():
    """يحفظ الدفتر والذاكرة في آخر الجولة، ويخرج سبب التوقف لخطوة التنبيه."""
    global _finished
    if _store is None or not _store.saved or _finished:
        return
    _finished = True
    try:
        _store.flush(force=True)
    except ai_store.StoreError as e:   # لا يُفشل الجولة فتضيع نتيجتها
        print(f'::error::تعذر حفظ دفتر الصرف في آخر الجولة ({spent["usd"]:.2f}$): {e}', flush=True)
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
            f.write(f'stopped={stopped}\nlimit={_store.limit:g}\nspent={_store.spent():.2f}\ncycle={_store.cycle}\n')


def available():
    return bool(os.environ.get('ANTHROPIC_API_KEY'))


def client():
    global _client
    if _client is None:
        import anthropic
        _client = anthropic.Anthropic(max_retries=3, timeout=300)
    return _client


def _account(usage):
    pi, po = PRICE.get(MODEL, PRICE['claude-opus-5-5'])
    i = (usage.input_tokens or 0) + (getattr(usage, 'cache_creation_input_tokens', 0) or 0) + (getattr(usage, 'cache_read_input_tokens', 0) or 0)
    o = usage.output_tokens or 0
    usd = i / 1e6 * pi + o / 1e6 * po
    with _lock:
        spent['in'] += i; spent['out'] += o; spent['calls'] += 1
        spent['usd'] += usd
        _store.usd += usd


def ask_json(system, user, schema, effort='medium', max_tokens=16000, closing=False):
    """يرسل طلبًا ويعيد JSON مطابقًا للمخطط. يعيد None إن رفض النموذج (refusal)، فيُترك البند للمراجعة اليدوية."""
    global _inflight, stopped
    import anthropic
    kw = dict(model=MODEL, max_tokens=max_tokens, system=system,
              messages=[{'role': 'user', 'content': user}],
              output_config={'effort': effort, 'format': {'type': 'json_schema', 'schema': schema}})
    c = client()
    _start(closing)
    try:
        try:
            # عند رفض النموذج يعيد الخادم المحاولة بنموذج بديل تلقائيًا (server-side fallback)
            r = c.beta.messages.create(betas=['server-side-fallback-2026-07-01'], fallbacks='default', **kw)
        except anthropic.BadRequestError as e:
            if 'credit balance' in str(e):
                raise
            r = c.messages.create(**kw)
        _account(r.usage)
    except anthropic.BadRequestError as e:
        if 'credit balance' not in str(e):
            raise
        stopped = 'credit'
        raise BudgetExceeded('نفد رصيد Claude') from e
    finally:
        with _lock: _inflight -= 1
    try:
        _store.flush()
    except ai_store.StoreError as e:   # يُعاد في الحفظ التالي، وفي آخر الجولة يُعد فشله خطأ
        log('تعذر حفظ الدفتر مؤقتًا:', e)
    if r.stop_reason == 'refusal':
        return None
    if r.stop_reason == 'max_tokens':
        raise RuntimeError('انقطع الرد عند حد الرموز')
    text = next(b.text for b in r.content if b.type == 'text')
    return json.loads(text)


def summary():
    return f"{spent['calls']} استدعاء، {spent['in']:,} رمز إدخال و{spent['out']:,} إخراج، نحو {spent['usd']:.2f}$"


def log(*a):
    print(*a, file=sys.stderr, flush=True)
