# -*- coding: utf-8 -*-
"""طبقة مشتركة لمهام ترتيل التلقائية التي تستعمل Anthropic API (الترجمة، فحص قبل النشر، التقرير اليومي).

- المفتاح من متغير البيئة ANTHROPIC_API_KEY فقط (سرّ GitHub أو /etc/trtel-ai/anthropic.env). لا يُكتب في أي ملف.
- بدون مفتاح تعمل السكربتات في وضع «فحص فقط» ولا تستدعي أي نموذج.
- كل استدعاء يُسجّل عدد الرموز وتكلفته التقريبية، ويتوقف السكربت إن تجاوز سقف الجولة (TRTEL_AI_MAX_USD، الافتراضي 3$).
"""
import json, os, sys

MODEL = os.environ.get('TRTEL_AI_MODEL', 'claude-opus-5-5')
# دولار لكل مليون رمز (إدخال، إخراج) حسب أسعار Anthropic المنشورة 2026-11
PRICE = {'claude-opus-5-5': (4.0, 20.0), 'claude-sonnet-5-5': (2.0, 10.0), 'claude-haiku-5-5': (0.10, 0.50)}
MAX_USD = float(os.environ.get('TRTEL_AI_MAX_USD', '3'))

_client = None
spent = {'in': 0, 'out': 0, 'usd': 0.0, 'calls': 0}


class BudgetExceeded(RuntimeError):
    pass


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
    spent['in'] += i; spent['out'] += o; spent['calls'] += 1
    spent['usd'] += i / 1e6 * pi + o / 1e6 * po


def ask_json(system, user, schema, effort='medium', max_tokens=16000):
    """يرسل طلبًا ويعيد JSON مطابقًا للمخطط. يعيد None إن رفض النموذج (refusal)، فيُترك البند للمراجعة اليدوية."""
    if spent['usd'] >= MAX_USD:
        raise BudgetExceeded(f'تجاوز سقف الجولة {MAX_USD}$')
    import anthropic
    kw = dict(model=MODEL, max_tokens=max_tokens, system=system,
              messages=[{'role': 'user', 'content': user}],
              output_config={'effort': effort, 'format': {'type': 'json_schema', 'schema': schema}})
    c = client()
    try:
        # عند رفض النموذج يعيد الخادم المحاولة بنموذج بديل تلقائيًا (server-side fallback)
        r = c.beta.messages.create(betas=['server-side-fallback-2026-07-01'], fallbacks='default', **kw)
    except anthropic.BadRequestError:
        r = c.messages.create(**kw)
    _account(r.usage)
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
