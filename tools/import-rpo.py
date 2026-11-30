# Одноразовый импорт перечня 76 работ повышенной опасности из docx в src/programs.
# Запуск: python3 -I tools/import-rpo.py <файл.docx>
import zipfile, re, sys, html, json, glob, os
sys.path.insert(0, '')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PROG = os.path.join(ROOT, 'src', 'programs')
POPULAR = {4, 5, 6, 7, 8, 10, 11, 12}  # отдельные страницы

z = zipfile.ZipFile(sys.argv[1]); x = z.read('word/document.xml').decode('utf-8')
T = lambda c: re.sub(r'\s+', ' ', html.unescape(''.join(re.findall(r'<w:t(?:\s[^>]*)?>(.*?)</w:t>', c, re.S)))).strip()
paras = lambda c: [T(p) for p in re.findall(r'<w:p[ >].*?</w:p>', c, re.S) if T(p)]
works = []
for tr in re.findall(r'<w:tr[ >].*?</w:tr>', x, re.S)[1:]:
    cells = [paras(c) for c in re.findall(r'<w:tc>.*?</w:tc>', tr, re.S)]
    num = (cells[0][0] if cells and cells[0] else '').rstrip('.')
    name = ' '.join(cells[1]) if len(cells) > 1 else ''
    var = cells[2] if len(cells) > 2 else []
    if not num.isdigit():  # продолжение предыдущей строки
        works[-1]['varieties'] += var; continue
    works.append({'n': int(num), 'name': name.rstrip('.').strip(), 'varieties': var})

def translit(s):
    m = dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя', ['a','b','v','g','d','e','e','zh','z','i','y','k','l','m','n','o','p','r','s','t','u','f','h','c','ch','sh','sch','','y','','e','yu','ya']))
    s = ''.join(m.get(c, c) for c in s.lower()); s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    if len(s) > 70: s = s[:70].rsplit('-', 1)[0]
    return s

files = {}
for f in glob.glob(os.path.join(PROG, '*.md')):
    s = open(f, encoding='utf-8').read()
    if 'category: "raboty-povyshennoy-opasnosti"' not in s: continue
    m = re.search(r'\(РПО\s*0?(\d+)\)', s.split('\n')[1])
    if m: files.setdefault(int(m.group(1)), f)

def fm_get(s, key):
    m = re.search(rf'^{key}: (.*)$', s, re.M); return json.loads(m.group(1)) if m else None

created, updated = [], []
for w in works:
    n = w['n']; f = files.get(n)
    old = open(f, encoding='utf-8').read() if f else ''
    slug = fm_get(old, 'slug') if f else translit(w['name']) + f'-rpo{n}'
    old_id = fm_get(old, 'old_id') if f else None
    body = old.split('---\n', 2)[2] if f else ''
    front = {
        'title': w['name'], 'slug': slug, 'category': 'raboty-povyshennoy-opasnosti',
        'code': n, 'format': 'Очно / дистанционно',
        'document': 'Протокол проверки знаний, сведения вносятся в реестр Минтруда',
        'list_only': n not in POPULAR, 'featured': False, 'order': n,
    }
    if w['varieties']: front['varieties'] = w['varieties']
    if old_id: front['old_id'] = old_id
    lines = ['---'] + [f'{k}: {json.dumps(v, ensure_ascii=False)}' for k, v in front.items()] + ['---', '']
    path = f or os.path.join(PROG, slug + '.md')
    open(path, 'w', encoding='utf-8').write('\n'.join(lines) + (body.strip() + '\n' if body.strip() else ''))
    (updated if f else created).append(n)

# лишние записи направления без кода (части 1–3 и т.п.) — скрываем
hidden = []
for f in glob.glob(os.path.join(PROG, '*.md')):
    s = open(f, encoding='utf-8').read()
    if 'category: "raboty-povyshennoy-opasnosti"' in s and not re.search(r'^code: ', s, re.M):
        if not re.search(r'^draft: true', s, re.M):
            s = s.replace('\n---\n', '\ndraft: true\n---\n', 1) if s.count('---') >= 2 else s
            s = re.sub(r'^(---\n)(.*?)(\n---\n)', lambda m: m.group(1) + m.group(2) + ('' if 'draft: true' in m.group(2) else '\ndraft: true') + m.group(3), s, count=1, flags=re.S)
            open(f, 'w', encoding='utf-8').write(s)
        hidden.append(os.path.basename(f))
print('works', len(works), 'updated', len(updated), 'created', created, 'hidden', hidden)
