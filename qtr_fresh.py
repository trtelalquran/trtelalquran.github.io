# حارس المولّدات (2027-01-02): نسخة quran-tr المحلية القديمة تعيد نصوصًا قديمة إلى الصفحات (مثل إخفاء السور 14 إلى 35 بالكورية) دون أن يلاحظ أحد،
# فيتوقف التوليد إن كان ينقصها آخر ما في main. النسخة التي ليست git، أو عند تعذّر الاتصال، تُكمل مع تنبيه.
import os, subprocess, sys

def _git(d, *a):
    return subprocess.run(['git', '-C', d, *a], capture_output=True, text=True, timeout=40)

def check(d):
    if not os.path.isdir(d): return
    if not os.path.exists(os.path.join(d, '.git')):
        print('WARNING: quran-tr is not a git checkout; cannot tell if it is current:', d, file=sys.stderr); return
    try:
        r = _git(d, 'ls-remote', 'origin', 'refs/heads/main')
        sha = r.stdout.split()[0] if r.returncode == 0 and r.stdout.strip() else ''
    except (OSError, subprocess.SubprocessError): sha = ''
    if not sha:
        print('WARNING: could not reach quran-tr on GitHub; the local copy may be old:', d, file=sys.stderr); return
    if _git(d, 'merge-base', '--is-ancestor', sha, 'HEAD').returncode:
        sys.exit(f'ERROR: quran-tr is behind its main branch ({sha[:8]}); update it first: git -C "{os.path.abspath(d)}" pull origin main')
