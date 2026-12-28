# -*- coding: utf-8 -*-
"""يربط بوت تليجرام بالـWorker بعد النشر، ويكتب الأوامر والوصف بكل اللغات (2026-12-28). يشغّله bot-worker.yml.
الاستعمال: TELEGRAM_BOT_TOKEN=… python3 worker/bot/setup.py <رابط الـWorker> [--texts]. لا يطبع المفتاح.
--texts يكتب الأوامر والوصف، وهو بطيء (135 طلبًا وتليجرام يحدّها)، فلا يُطلب إلا إذا تغيرت النصوص."""
import hashlib, json, os, sys, time, urllib.error, urllib.request
TOKEN, URL = os.environ['TELEGRAM_BOT_TOKEN'].strip(), sys.argv[1].rstrip('/')
TX = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'i18n', 'bot.json'), encoding='utf-8'))


def call(method, **body):
    for _ in range(5):
        req = urllib.request.Request(f'https://api.telegram.org/bot{TOKEN}/{method}', json.dumps(body).encode(), {'Content-Type': 'application/json'})
        try:
            return json.load(urllib.request.urlopen(req, timeout=30))['result']
        except urllib.error.HTTPError as e:
            r = json.loads(e.read() or b'{}')
            if e.code != 429:
                sys.exit(f'::error::{method}: {r.get("description")}')
            time.sleep(r.get('parameters', {}).get('retry_after', 5) + 1)
        except (OSError, ValueError):  # انقطاع عابر (URLError من OSError)
            time.sleep(5)
    sys.exit(f'::error::{method}: تكرر الرفض')


call('setWebhook', url=URL + '/hook', secret_token=hashlib.sha256(('webhook:' + TOKEN).encode()).hexdigest(),
     allowed_updates=['message', 'callback_query', 'inline_query', 'channel_post', 'edited_channel_post', 'my_chat_member'])
get = lambda c, k: TX.get(c, {}).get(k) or TX['en'][k]
for code in ['', *TX] if '--texts' in sys.argv else []:  # الفارغة هي الأصل لمن لغته ليست عندنا: الإنجليزية
    c = code or 'en'
    call('setMyCommands', language_code=code, commands=[{'command': n, 'description': get(c, k)[:256]} for n, k in (('start', 'c_start'), ('wird', 'c_wird'), ('random', 'c_random'), ('channel', 'ch_btn'), ('privacy', 'c_privacy'))])
    call('setMyDescription', language_code=code, description=get(c, 'about')[:512])
    call('setMyShortDescription', language_code=code, short_description=get(c, 'about_short')[:120])
me = call('getMe')
print(f"::notice::@{me['username']} جاهز، المشاركة داخل المحادثات: {'مفعّلة' if me.get('supports_inline_queries') else 'غير مفعّلة (BotFather: /setinline)'}")
