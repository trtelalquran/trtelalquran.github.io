# -*- coding: utf-8 -*-
"""يبني prayer/cities.json (قائمة مدن أوقات الصلاة) من قاعدة GeoNames المفتوحة عبر حزمة geonamescache:
كل مدن السعودية، ومدن الدول العربية فوق 40 ألفًا، وبقية العالم فوق 150 ألفًا. التشغيل: pip install geonamescache ثم python prayer/build_cities.py
الصف: [الاسم العربي، الاسم اللاتيني، رمز الدولة، خط العرض، خط الطول، رقم المنطقة الزمنية في tz]"""
import geonamescache as g, json, os, re, unicodedata
ARAB = {'SA', 'AE', 'KW', 'QA', 'BH', 'OM', 'YE', 'EG', 'SD', 'LY', 'TN', 'DZ', 'MA', 'MR', 'JO', 'SY', 'LB', 'IQ', 'PS', 'SO', 'DJ', 'KM'}
AR = re.compile(r'^[ء-يً-ْ \-]+$')
TASHKEEL = re.compile(r'[ً-ْ]')
# أسماء سعودية ناقصة أو تحتاج ضبطًا (بالاسم اللاتيني في GeoNames)
SA_FIX = {
    'Makkah': 'مكة المكرمة', 'Madinah': 'المدينة المنورة', 'Buraydah': 'بريدة', 'Hafar Al-Batin': 'حفر الباطن', 'Unaizah': 'عنيزة',
    'Ad Dawādimī': 'الدوادمي', 'Qal‘at Bīshah': 'بيشة', 'Bariq': 'بارق', 'Rābigh': 'رابغ', 'Al Līth': 'الليث', 'Abū ‘Arīsh': 'أبو عريش',
    'Ţurayf': 'طريف', 'Al Khafjī': 'الخفجي', 'Afif': 'عفيف', 'Raḩīmah': 'رحيمة', 'Taymā’': 'تيماء', 'Ḥawṭah Banī Tamīm': 'حوطة بني تميم',
    'Laylá': 'ليلى (الأفلاج)', 'Al Khurmah': 'الخرمة', 'Badr Ḩunayn': 'بدر', 'Thuwal': 'ثول', 'Şāmitah': 'صامطة', 'Ḩaql': 'حقل',
    'As Sulayyil': 'السليل', 'Mahd adh Dhahab': 'مهد الذهب', 'Khulayş': 'خليص', 'Al Baţţālīyah': 'البطالية', 'Al Munayzilah': 'المنيزلة',
    'Qaisumah': 'القيصومة',
}
# خارج الدول العربية أسماء GeoNames العربية غير موثوقة: نعتمد قائمة يدوية للمدن المشهورة والباقي بالاسم اللاتيني
WORLD = {'Istanbul': 'إسطنبول', 'Ankara': 'أنقرة', 'İzmir': 'إزمير', 'Bursa': 'بورصة', 'Konya': 'قونية', 'Antalya': 'أنطاليا', 'London': 'لندن', 'Birmingham': 'برمنغهام',
    'Manchester': 'مانشستر', 'Paris': 'باريس', 'Marseille': 'مرسيليا', 'Lyon': 'ليون', 'Berlin': 'برلين', 'Munich': 'ميونخ', 'Hamburg': 'هامبورغ', 'Frankfurt am Main': 'فرانكفورت',
    'Madrid': 'مدريد', 'Barcelona': 'برشلونة', 'Rome': 'روما', 'Milan': 'ميلانو', 'Amsterdam': 'أمستردام', 'Brussels': 'بروكسل', 'Vienna': 'فيينا', 'Stockholm': 'ستوكهولم',
    'Oslo': 'أوسلو', 'Copenhagen': 'كوبنهاغن', 'Moscow': 'موسكو', 'Kazan': 'قازان', 'Sarajevo': 'سراييفو', 'New York City': 'نيويورك', 'Los Angeles': 'لوس أنجلوس', 'Chicago': 'شيكاغو',
    'Houston': 'هيوستن', 'Washington': 'واشنطن', 'Toronto': 'تورنتو', 'Montréal': 'مونتريال', 'Sydney': 'سيدني', 'Melbourne': 'ملبورن', 'Jakarta': 'جاكرتا', 'Kuala Lumpur': 'كوالالمبور',
    'Singapore': 'سنغافورة', 'Karachi': 'كراتشي', 'Lahore': 'لاهور', 'Islamabad': 'إسلام آباد', 'Peshawar': 'بيشاور', 'Delhi': 'دلهي', 'Mumbai': 'مومباي', 'Hyderabad': 'حيدر آباد',
    'Dhaka': 'دكا', 'Kabul': 'كابل', 'Tehran': 'طهران', 'Tashkent': 'طشقند', 'Baku': 'باكو', 'Lagos': 'لاغوس', 'Kano': 'كانو', 'Dakar': 'داكار', 'Nairobi': 'نيروبي',
    'Addis Ababa': 'أديس أبابا', 'Dar es Salaam': 'دار السلام', 'Cape Town': 'كيب تاون', 'Johannesburg': 'جوهانسبرغ', 'Tokyo': 'طوكيو', 'Beijing': 'بكين', 'Seoul': 'سيول', 'Bangkok': 'بانكوك',
    'Manila': 'مانيلا', 'Tirana': 'تيرانا', 'Pristina': 'بريشتينا', 'Athens': 'أثينا', 'Zürich': 'زيورخ', 'Geneva': 'جنيف', 'Dublin': 'دبلن', 'Lisbon': 'لشبونة', 'Malé': 'ماليه'}
AR_FIX = {'Alexandria': 'الإسكندرية', 'Cairo': 'القاهرة', 'Giza': 'الجيزة', 'Dubai': 'دبي', 'Amman': 'عمّان', 'Casablanca': 'الدار البيضاء', 'Sharjah': 'الشارقة',
    'Tangier': 'طنجة', 'Ajman': 'عجمان', 'Ajman City': 'عجمان', 'Ismailia': 'الإسماعيلية', 'Luxor': 'الأقصر', 'Qena': 'قنا', 'Kuwait City': 'الكويت', 'Doha': 'الدوحة', 'Manama': 'المنامة',
    'Muscat': 'مسقط', 'Sanaa': 'صنعاء', 'Aden': 'عدن', 'Khartoum': 'الخرطوم', 'Omdurman': 'أم درمان', 'Tripoli': 'طرابلس', 'Benghazi': 'بنغازي', 'Tunis': 'تونس', 'Algiers': 'الجزائر',
    'Oran': 'وهران', 'Damascus': 'دمشق', 'Aleppo': 'حلب', 'Beirut': 'بيروت', 'Baghdad': 'بغداد', 'Basrah': 'البصرة', 'Mosul': 'الموصل', 'Erbil': 'أربيل', 'Jerusalem': 'القدس',
    'East Jerusalem': 'القدس', 'Gaza': 'غزة', 'Mogadishu': 'مقديشو', 'Nouakchott': 'نواكشوط', 'Abu Dhabi': 'أبوظبي', 'Ras Al Khaimah City': 'رأس الخيمة', 'Salalah': 'صلالة', 'Rabat': 'الرباط',
    'Marrakesh': 'مراكش', 'Fès': 'فاس', 'Homs': 'حمص', 'Najaf': 'النجف', 'Karbala': 'كربلاء', 'Port Said': 'بورسعيد', 'Djibouti': 'جيبوتي'}
SA_DROP = {'Sulţānah', 'King Faisal Military City', 'Turaif', 'Turabah'}
# الحرمان: إحداثيات المسجد الحرام والمسجد النبوي
SA_POS = {'Makkah': (21.4225, 39.8262), 'Madinah': (24.4672, 39.6111)}
def ar(v):
    for a in v['alternatenames']:
        if AR.match(a): return TASHKEEL.sub('', a)
    return ''
def lat(n): return unicodedata.normalize('NFKD', n).encode('ascii', 'ignore').decode().replace('`', "'") if any(ord(ch) > 0x17F or ch in 'ţḩşḑ‘’' for ch in n) else n
rows, seen = [], set()
for v in g.GeonamesCache(min_city_population=15000).get_cities().values():
    cc, pop, n = v['countrycode'], v['population'], v['name']
    if not (cc == 'SA' or (cc in ARAB and pop >= 40000) or pop >= 150000): continue
    if cc == 'IL': continue
    a = AR_FIX.get(n) or (ar(v) if cc in ARAB else WORLD.get(n, '')); la, lo = v['latitude'], v['longitude']
    if cc == 'SA':
        if n in SA_DROP: continue
        a = SA_FIX.get(n, a); la, lo = SA_POS.get(n, (la, lo))
        if not a or (a, cc) in seen: continue
    if a: seen.add((a, cc))
    rows.append((cc != 'SA', -pop, [a, lat(n), cc, round(la, 4), round(lo, 4), v['timezone']]))
rows.sort(key=lambda r: (r[0], r[1]))
tz = sorted({r[2][5] for r in rows})
out = {'tz': tz, 'c': [r[2][:5] + [tz.index(r[2][5])] for r in rows]}
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cities.json')
open(p, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print(len(rows), 'cities,', os.path.getsize(p), 'bytes')
