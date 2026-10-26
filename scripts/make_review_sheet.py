"""
Builds the doctor review workbook (docs/ডাক্তারের-রিভিউ-শিট.xlsx) from the app's own data files — re-run after the
seed, knowledge map or drug index change. No formulas: it is a review form. Hidden ID columns let a returned review
be matched back to the data. Needs openpyxl (pip install openpyxl).

    python3 scripts/make_review_sheet.py . "docs/ডাক্তারের-রিভিউ-শিট.xlsx"
"""
import json
import re
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(sys.argv[1])
OUT = Path(sys.argv[2])

seed = json.loads((ROOT / 'seeds/bd_medicines.json').read_text())
lexicon = json.loads((ROOT / 'seeds/indication_lexicon.json').read_text())
index = json.loads((ROOT / 'public/medex-index.json').read_text())

BANGLA = re.compile(r'[ঀ-৿]')
TEAL, INPUT_FILL, EXAMPLE_FILL = '0F766E', 'FFF2CC', 'F1F5F9'
thin = Side(style='thin', color='CBD5E1')
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
HEADER_FILL = PatternFill('solid', fgColor=TEAL)
YELLOW = PatternFill('solid', fgColor=INPUT_FILL)
GREY = PatternFill('solid', fgColor=EXAMPLE_FILL)

OK_CHOICES = '"✓ ঠিক,✗ ভুল,? নিশ্চিত নই"'
TIER_CHOICES = '"প্রথম পছন্দ,বিকল্প,সহায়ক,বাদ দিন"'
TIER_BN = {'primary': 'প্রথম পছন্দ', 'secondary': 'বিকল্প', 'supportive': 'সহায়ক', 3: 'প্রথম পছন্দ', 2: 'বিকল্প', 1: 'সহায়ক'}
UNIT_BN = {'tsf': 'চামচ', 'puff': 'চাপ', 'drop': 'ফোঁটা', 'sachet': 'প্যাকেট', 'application': 'বার'}


def font_for(value, size=10, **kw):
    """Arial for English, Nirmala UI (ships with Windows) where the cell holds Bangla."""
    return Font(name='Nirmala UI' if isinstance(value, str) and BANGLA.search(value) else 'Arial', size=size, **kw)


def build_sheet(wb, title, legend, columns, rows, *, inputs, hidden, validations, example=None):
    """columns: [(header, width)]; inputs: header names the doctor fills; hidden: ID headers; validations: {header: list}."""
    ws = wb.create_sheet(title)
    headers = [h for h, _ in columns]
    ws.cell(row=1, column=1, value=legend).font = font_for(legend, bold=True, color=TEAL)
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=len([h for h in headers if h not in hidden]))
    ws.row_dimensions[1].height = 34
    ws.cell(row=1, column=1).alignment = Alignment(wrap_text=True, vertical='center')
    for c, (h, w) in enumerate(columns, start=1):
        cell = ws.cell(row=2, column=c, value=h)
        cell.font = font_for(h, bold=True, color='FFFFFF')
        cell.fill = HEADER_FILL if h not in inputs else PatternFill('solid', fgColor='B45309')
        cell.alignment = Alignment(wrap_text=True, vertical='center')
        cell.border = BORDER
        ws.column_dimensions[get_column_letter(c)].width = w
        if h in hidden:
            ws.column_dimensions[get_column_letter(c)].hidden = True
    all_rows = ([example] if example else []) + rows
    for r, row in enumerate(all_rows, start=3):
        is_example = example is not None and r == 3
        for c, h in enumerate(headers, start=1):
            v = row.get(h, '')
            cell = ws.cell(row=r, column=c, value=v)
            cell.font = font_for(v, italic=is_example, color='64748B' if is_example else None)
            cell.alignment = Alignment(wrap_text=True, vertical='top')
            cell.border = BORDER
            if is_example:
                cell.fill = GREY
            elif h in inputs:
                cell.fill = YELLOW
    last = 2 + len(all_rows)
    for h, choices in validations.items():
        col = get_column_letter(headers.index(h) + 1)
        dv = DataValidation(type='list', formula1=choices, allow_blank=True, showDropDown=False)
        dv.error, dv.errorTitle = 'তালিকা থেকে বেছে নিন', 'ভুল মান'
        ws.add_data_validation(dv)
        dv.add(f'{col}{4 if example else 3}:{col}{max(last, 3)}')
    ws.freeze_panes = 'A3'
    visible_last = get_column_letter(len([h for h in headers if h not in hidden]))
    ws.auto_filter.ref = f'A2:{visible_last}{max(last, 3)}'
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.fitToWidth, ws.page_setup.fitToHeight = 1, 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_title_rows = '2:2'
    return ws


wb = Workbook()
wb.properties.creator = wb.properties.lastModifiedBy = 'Smart Rx BD'
wb.properties.title = 'Smart Rx BD — ডাক্তারের রিভিউ শিট'
guide = wb.active
guide.title = '০ নির্দেশনা'

# ---------- 1. condition cards ----------
meds = {m['id']: m for m in seed['medicines']}
conds = {c['id']: c for c in seed['conditions']}
rows1 = []
for r in seed['condition_medicine_map']:
    c, m = conds[r['disease_id']], meds[r['medicine_id']]
    unit = UNIT_BN.get(m.get('unit', ''), '')
    dose = r.get('frequency') or m['default_frequency']
    rows1.append({
        'রোগ': c['name'], 'বাংলা নাম': c['bangla_aliases'][0] if c['bangla_aliases'] else '', 'স্তর': TIER_BN[r['priority']],
        'ব্র্যান্ড': m['brand_name'], 'জেনেরিক': m['generic_name'], 'শক্তি': m['strength'], 'ধরন': m['dosage_form'], 'কোম্পানি': m['company'],
        'ডোজ': f'{dose} ({unit})' if unit else dose, 'সময়কাল': r.get('duration') or m['default_duration'],
        'নির্দেশনা': r.get('instruction') or m['instruction'], 'নোট': r.get('note', ''),
        'condition_id': c['id'], 'medicine_id': m['id'],
    })
REVIEW = [('ঠিক আছে?', 13), ('সংশোধন (ভুল হলে সঠিকটা লিখুন)', 30), ('মন্তব্য', 30)]
example1 = {
    'রোগ': 'উদাহরণ → Acute Bronchitis', 'বাংলা নাম': 'কাশি', 'স্তর': 'প্রথম পছন্দ', 'ব্র্যান্ড': 'Adovas', 'জেনেরিক': 'Adhatoda vasica',
    'শক্তি': 'Herbal', 'ধরন': 'Syrup', 'কোম্পানি': 'Square', 'ডোজ': '2+2+2 (চামচ)', 'সময়কাল': '7 days', 'নির্দেশনা': 'খাবারের পর',
    'ঠিক আছে?': '✗ ভুল', 'সংশোধন (ভুল হলে সঠিকটা লিখুন)': 'সময়কাল ৫ দিন', 'মন্তব্য': '১২ বছরের কম বয়সে ১ চামচ করে',
    'condition_id': 'EXAMPLE', 'medicine_id': 'EXAMPLE',
}
build_sheet(
    wb, '১ কন্ডিশন কার্ড',
    'সবচেয়ে জরুরি: ৩৫টি রোগের তৈরি তালিকা — এই ডোজ, সময়কাল ও নির্দেশনাই প্রেসক্রিপশনে বসে যায়। হলুদ কলাম পূরণ করুন; ধূসর সারিটি উদাহরণ।',
    [('রোগ', 28), ('বাংলা নাম', 16), ('স্তর', 12), ('ব্র্যান্ড', 16), ('জেনেরিক', 24), ('শক্তি', 14), ('ধরন', 12), ('কোম্পানি', 11),
     ('ডোজ', 14), ('সময়কাল', 11), ('নির্দেশনা', 28), ('নোট', 18), *REVIEW, ('condition_id', 10), ('medicine_id', 10)],
    rows1, inputs={h for h, _ in REVIEW}, hidden={'condition_id', 'medicine_id'}, validations={'ঠিক আছে?': OK_CHOICES}, example=example1,
)

# ---------- 2. advice / tests / red flags ----------
rows2 = []
for c in seed['conditions']:
    for kind, label in (('advice', 'উপদেশ (প্রেসক্রিপশনে ছাপা হয়)'), ('investigations', 'পরীক্ষা'), ('red_flags', 'সতর্কতা (শুধু ডাক্তার দেখেন)')):
        for i, text in enumerate(c[kind]):
            rows2.append({'রোগ': c['name'], 'ধরন': label, 'লেখা': text, 'condition_id': c['id'], 'kind': kind, 'index': i})
build_sheet(
    wb, '২ উপদেশ ও সতর্কতা',
    'প্রতিটি রোগের উপদেশ (রোগীর প্রেসক্রিপশনে বাংলায় ছাপা হয়), প্রস্তাবিত পরীক্ষা এবং ডাক্তারের জন্য সতর্কতা। ভাষা ও তথ্য দুটোই দেখুন।',
    [('রোগ', 28), ('ধরন', 22), ('লেখা', 60), *REVIEW, ('condition_id', 10), ('kind', 10), ('index', 6)],
    rows2, inputs={h for h, _ in REVIEW}, hidden={'condition_id', 'kind', 'index'}, validations={'ঠিক আছে?': OK_CHOICES},
)

# ---------- 3. safety alert rules (as implemented in src/lib/cds.ts) ----------
RULES = [
    ('dup-generic', 'একই জেনেরিক দুবার', 'একই জেনেরিকের দুটি ব্র্যান্ড একসাথে লেখা হলে', 'বিপজ্জনক', 'Duplicate generic (Omeprazole): Seclo 20 + Losectil 20'),
    ('dup-class', 'একই শ্রেণির দুটি ওষুধ', 'একই শ্রেণির দুটি আলাদা জেনেরিক (ভিটামিন/ORS বাদে); NSAID বা PPI হলে বিপজ্জনক, অন্যথায় সতর্কতা', 'বিপজ্জনক / সতর্কতা', 'Two drugs from the same class (PPI): Seclo 20 + Maxpro 20'),
    ('dengue', 'ডেঙ্গুতে ব্যথানাশক / রক্ত পাতলা', 'রোগনির্ণয়ে ডেঙ্গু + কোনো NSAID, অ্যান্টিপ্লাটিলেট বা অ্যান্টিকোয়াগুলেন্ট', 'বিপজ্জনক', 'NSAID / blood thinner in dengue (bleeding risk): … Use paracetamol only.'),
    ('nsaid-gi', 'গ্যাস্ট্রিক/আলসারে NSAID', 'রোগনির্ণয়ে GERD বা পেপটিক আলসার + NSAID', 'সতর্কতা', 'NSAID with GERD / peptic ulcer: … Prefer paracetamol or add PPI cover.'),
    ('nsaid-ppi', 'NSAID কিন্তু PPI নেই', 'NSAID আছে কিন্তু কোনো PPI নেই', 'তথ্য', 'NSAID prescribed without gastroprotection — consider adding a PPI.'),
    ('nsaid-antithrombotic', 'NSAID + রক্ত পাতলা', 'NSAID এর সাথে অ্যান্টিপ্লাটিলেট বা অ্যান্টিকোয়াগুলেন্ট', 'সতর্কতা', 'NSAID + antiplatelet/anticoagulant increases bleeding risk: …'),
    ('anticoag-antiplatelet', 'অ্যান্টিকোয়াগুলেন্ট + অ্যান্টিপ্লাটিলেট', 'দুই ধরনের রক্ত পাতলা করার ওষুধ একসাথে', 'সতর্কতা', 'Anticoagulant + antiplatelet — high bleeding risk, confirm the indication: …'),
    ('asthma', 'হাঁপানিতে NSAID / বিটা ব্লকার', 'রোগনির্ণয়ে হাঁপানি + NSAID বা বিটা ব্লকার; অথবা অভিযোগে হাঁপানি/COPD + বিটা ব্লকার', 'বিপজ্জনক', 'Avoid in asthma: …'),
    ('fq-child', '১৮ বছরের কমে ফ্লুরোকুইনোলোন', 'বয়স ১৮-র কম + সিপ্রোফ্লক্সাসিন জাতীয় ওষুধ', 'সতর্কতা', 'Fluoroquinolone in patient under 18: …'),
    ('pregnancy', 'গর্ভাবস্থায় এড়িয়ে চলার ওষুধ', 'রোগী নারী, "গর্ভবতী" টিক দেওয়া + গর্ভাবস্থায় এড়িয়ে চলার তালিকার ওষুধ (শিট ৪)', 'বিপজ্জনক', 'Avoid / use with caution in pregnancy: …'),
    ('sedatives', 'একাধিক ঘুমের/ঝিমুনির ওষুধ', 'দুই বা ততোধিক ঘুম আনে এমন ওষুধ', 'সতর্কতা', 'Multiple sedating drugs: … Warn about drowsiness.'),
    ('sedative-elderly', 'বয়স্কদের ঘুমের ওষুধ', 'বয়স ৬৫ বা বেশি + ঘুম আনে এমন ওষুধ (পড়ে যাওয়ার ঝুঁকি)', 'সতর্কতা', 'Sedating drug in elderly patient (fall risk): …'),
    ('alcohol', 'মেট্রোনিডাজল ও অ্যালকোহল', 'মেট্রোনিডাজল জাতীয় ওষুধ থাকলে', 'তথ্য', 'Metronidazole: advise no alcohol during and 48 h after the course.'),
    ('controlled', 'নিয়ন্ত্রিত ওষুধ', 'বেনজোডায়াজেপিন / ওপিওয়েড', 'তথ্য', 'Controlled drug (benzodiazepine): keep course short; record in register.'),
    ('allergy', 'অ্যালার্জি মিল', 'রোগীর অ্যালার্জির ঘরে লেখা ওষুধ/শ্রেণির সাথে প্রেসক্রিপশনের ওষুধ মিললে (যেমন Penicillin → Amoxicillin)', 'বিপজ্জনক', 'Allergy alert: patient reports "Penicillin" — Moxaclav 625 (…)'),
    ('pen-ceph', 'পেনিসিলিন অ্যালার্জি + সেফালোস্পোরিন', 'পেনিসিলিন অ্যালার্জি + কোনো সেফালোস্পোরিন', 'সতর্কতা', 'Penicillin allergy: possible cross-reactivity with …'),
    ('red-flags', 'রোগের সতর্ক চিহ্ন', 'তৈরি তালিকার রোগ বেছে নিলে তার সতর্কতাগুলো (শিট ২) নোট হিসেবে দেখায়', 'তথ্য', 'Dengue Fever: Warning signs: abdominal pain, persistent vomiting, …'),
]
build_sheet(
    wb, '৩ সেফটি অ্যালার্ট',
    'সফটওয়্যার এই নিয়মে সতর্কবার্তা দেখায়। কোনো নিয়ম ভুল হলে বা নতুন নিয়ম দরকার হলে শেষের খালি সারিতে লিখুন।',
    [('নিয়ম', 30), ('কখন দেখায়', 50), ('মাত্রা', 16), ('সফটওয়্যারে বার্তা (উদাহরণ)', 48), *REVIEW, ('rule_id', 10)],
    [{'নিয়ম': n, 'কখন দেখায়': w, 'মাত্রা': s, 'সফটওয়্যারে বার্তা (উদাহরণ)': e, 'rule_id': i} for i, n, w, s, e in RULES]
    + [{'নিয়ম': 'নতুন নিয়ম (প্রস্তাব)', 'rule_id': f'NEW-{k}'} for k in range(1, 6)],
    inputs={h for h, _ in REVIEW}, hidden={'rule_id'}, validations={'ঠিক আছে?': OK_CHOICES},
)

# ---------- 4. safety tags per generic ----------
FLAGS = [('nsaid', 'NSAID'), ('antiplatelet', 'অ্যান্টিপ্লাটিলেট'), ('anticoagulant', 'অ্যান্টিকোয়াগুলেন্ট'), ('pregnancy_avoid', 'গর্ভাবস্থায় এড়িয়ে চলুন'),
         ('sedative', 'ঘুম আনে'), ('beta_blocker', 'বিটা ব্লকার'), ('fluoroquinolone', 'ফ্লুরোকুইনোলোন'), ('controlled', 'নিয়ন্ত্রিত'), ('hypoglycemia', 'সুগার কমায়')]
rows4 = []
for g in sorted(index['generics'], key=lambda g: (-g['brandCount'], g['name'])):
    if not set(g['flags']) & {f for f, _ in FLAGS}:
        continue
    row = {'জেনেরিক': g['name'], 'শ্রেণি': g['cls'], 'ব্র্যান্ড সংখ্যা': g['brandCount'], 'generic_id': g['id']}
    row.update({label: ('✓' if f in g['flags'] else '') for f, label in FLAGS})
    rows4.append(row)
build_sheet(
    wb, '৪ ওষুধের ঝুঁকি-ট্যাগ',
    'এই ট্যাগ দেখে সতর্কবার্তা চলে (শিট ৩)। কোনো ✓ ভুল বা কোনোটি বাদ পড়লে সংশোধন কলামে লিখুন। বেশি ব্র্যান্ডের ওষুধ উপরে।',
    [('জেনেরিক', 34), ('শ্রেণি', 30), ('ব্র্যান্ড সংখ্যা', 9), *[(label, 11) for _, label in FLAGS], *REVIEW, ('generic_id', 10)],
    rows4, inputs={h for h, _ in REVIEW}, hidden={'generic_id'}, validations={'ঠিক আছে?': OK_CHOICES},
)

# ---------- 5. disease → generic tiers (single-ingredient; combinations inherit) ----------
brand_name = {b[0]: b[1] for b in index['brands']}
generics = {g['id']: g for g in index['generics']}
terms = {t['id']: t for t in lexicon['terms']}
rows5 = []
for ind in index['indications']:
    t = terms.get(ind['id'], {})
    for gid, score, *rest in ind['generics']:
        g = generics.get(gid)
        if not g or ' + ' in g['name']:
            continue
        tier = rest[0] if rest else 2
        group = next((k for k in ('oral', 'liquid', 'inhal', 'topical', 'eye', 'inj') if g['top'].get(k)), next(iter(g['top']), None))
        brands = ', '.join(dict.fromkeys(brand_name[b] for b in g['top'].get(group, [])[:4] if b in brand_name))
        rows5.append({
            'রোগ': ind['term'], 'বাংলা নাম': (t.get('bangla') or [''])[0], 'স্তর': TIER_BN[tier], 'জেনেরিক': g['name'], 'শ্রেণি': g['cls'],
            'উদাহরণ ব্র্যান্ড': brands, 'term_id': ind['id'], 'generic_id': gid, '_order': (ind['term'], -tier, -score),
        })
rows5.sort(key=lambda r: r.pop('_order'))
REVIEW5 = [('ঠিক আছে?', 13), ('সঠিক স্তর', 14), ('মন্তব্য', 30)]
example5 = {'রোগ': 'উদাহরণ → Sinusitis', 'বাংলা নাম': 'সাইনোসাইটিস', 'স্তর': 'প্রথম পছন্দ', 'জেনেরিক': 'Cefaclor', 'শ্রেণি': 'Cephalosporin (2nd gen)',
            'উদাহরণ ব্র্যান্ড': 'Oticlor, Cefticlor', 'ঠিক আছে?': '✗ ভুল', 'সঠিক স্তর': 'বিকল্প', 'মন্তব্য': 'প্রথম পছন্দ অ্যামোক্সিসিলিন-ক্লাভুলানেট',
            'term_id': 'EXAMPLE', 'generic_id': 'EXAMPLE'}
build_sheet(
    wb, '৫ রোগ-ওষুধ তালিকা',
    'প্রতিটি রোগে কোন জেনেরিক প্রথম পছন্দ / বিকল্প / সহায়ক। আপনার বিভাগের রোগগুলো ফিল্টার করে দেখুন (রোগ কলামের ▼)। কম্বিনেশন ওষুধ তাদের উপাদান থেকে স্তর পায়, তাই এখানে নেই।',
    [('রোগ', 30), ('বাংলা নাম', 16), ('স্তর', 12), ('জেনেরিক', 30), ('শ্রেণি', 30), ('উদাহরণ ব্র্যান্ড', 34), *REVIEW5, ('term_id', 10), ('generic_id', 10)],
    rows5, inputs={h for h, _ in REVIEW5}, hidden={'term_id', 'generic_id'},
    validations={'ঠিক আছে?': OK_CHOICES, 'সঠিক স্তর': TIER_CHOICES}, example=example5,
)

# ---------- 0. guide ----------
sheets = [
    ('১ কন্ডিশন কার্ড', len(rows1), 'ডোজ, সময়কাল, খাবারের আগে/পরে — এগুলোই প্রেসক্রিপশনে বসে যায়', 'সবার আগে'),
    ('২ উপদেশ ও সতর্কতা', len(rows2), 'রোগীর জন্য বাংলা উপদেশ, পরীক্ষা, সতর্ক চিহ্ন', 'এরপর'),
    ('৩ সেফটি অ্যালার্ট', len(RULES), 'কখন সফটওয়্যার সতর্ক করে — নিয়ম ঠিক আছে কি না, কী বাদ পড়েছে', 'এরপর'),
    ('৪ ওষুধের ঝুঁকি-ট্যাগ', len(rows4), 'কোন ওষুধ NSAID / রক্ত পাতলা / গর্ভাবস্থায় নিষেধ ইত্যাদি', 'সময় থাকলে'),
    ('৫ রোগ-ওষুধ তালিকা', len(rows5), 'রোগ অনুযায়ী প্রথম পছন্দ / বিকল্প — নিজের বিভাগের রোগ বেছে দেখুন', 'নিজের বিভাগ'),
]
guide.column_dimensions['A'].width, guide.column_dimensions['B'].width = 26, 12
guide.column_dimensions['C'].width, guide.column_dimensions['D'].width = 70, 14
lines = [
    ('Smart Rx BD — ডাক্তারের রিভিউ শিট', dict(bold=True, size=16, color=TEAL)),
    ('সফটওয়্যারটি রোগীর কাছে যাওয়ার আগে এর চিকিৎসা-তথ্য একজন চিকিৎসকের যাচাই দরকার। এই ফাইলে সফটওয়্যারের আসল তথ্য আছে — কোনো রোগীর তথ্য নেই।', {}),
    ('', {}),
    ('কীভাবে পূরণ করবেন', dict(bold=True, size=12, color=TEAL)),
    ('১. শুধু হলুদ কলামগুলো পূরণ করবেন: "ঠিক আছে?" (▼ থেকে বেছে নিন), "সংশোধন" এবং "মন্তব্য"। বাকি কলাম বদলাবেন না।', {}),
    ('২. ঠিক থাকলে "✓ ঠিক"; ভুল হলে "✗ ভুল" বেছে সংশোধন কলামে সঠিকটা লিখুন; নিশ্চিত না হলে "? নিশ্চিত নই"।', {}),
    ('৩. প্রতিটি শিটের ধূসর প্রথম সারিটি উদাহরণ — দেখে নিন কীভাবে লিখতে হয়।', {}),
    ('৪. সব সারি দেখা জরুরি নয়। নিচের ক্রমে যতটুকু সম্ভব দেখুন; খালি রাখা সারি "দেখা হয়নি" হিসেবে ধরা হবে।', {}),
    ('৫. লুকানো কলাম (ID) মুছবেন না — ফেরত পেলে আপনার সংশোধন এগুলো দিয়েই সফটওয়্যারে বসানো হবে।', {}),
    ('৬. শেষ হলে ফাইলটি সেভ করে ফেরত পাঠান।', {}),
    ('', {}),
    ('কোন শিটে কী আছে', dict(bold=True, size=12, color=TEAL)),
]
for r, (text, style) in enumerate(lines, start=1):
    cell = guide.cell(row=r, column=1, value=text)
    cell.font = font_for(text, **style) if text else Font(name='Arial')
    cell.alignment = Alignment(wrap_text=True, vertical='top')
    guide.merge_cells(start_row=r, start_column=1, end_row=r, end_column=4)
    guide.row_dimensions[r].height = 30 if style.get('size', 10) >= 12 else (36 if len(text) > 90 else 20)
top = len(lines) + 1
for c, h in enumerate(('শিট', 'সারি', 'কী দেখবেন', 'অগ্রাধিকার'), start=1):
    cell = guide.cell(row=top, column=c, value=h)
    cell.font, cell.fill, cell.border = font_for(h, bold=True, color='FFFFFF'), HEADER_FILL, BORDER
for r, row in enumerate(sheets, start=top + 1):
    for c, v in enumerate(row, start=1):
        cell = guide.cell(row=r, column=c, value=v)
        cell.font, cell.border = font_for(v), BORDER
        cell.alignment = Alignment(wrap_text=True, vertical='top')
legend_row = top + len(sheets) + 2
guide.cell(row=legend_row, column=1, value='রঙের মানে').font = font_for('রঙের মানে', bold=True, color=TEAL)
for i, (fill, text) in enumerate(((YELLOW, 'হলুদ ঘর = আপনি পূরণ করবেন'), (GREY, 'ধূসর সারি = উদাহরণ, পূরণ করবেন না'))):
    cell = guide.cell(row=legend_row + 1 + i, column=1, value=text)
    cell.fill, cell.font, cell.border = fill, font_for(text), BORDER
guide.sheet_view.showGridLines = False

wb.save(OUT)
print(f'✓ {OUT}')
for s in wb.worksheets:
    print(f'  {s.title}: {s.max_row} rows × {s.max_column} cols')
