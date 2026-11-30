// Одноразовый перенос контента со старого сайта (Moodle) в Markdown-файлы.
// Запуск: node tools/migrate.cjs <папка-с-выгрузкой>
const fs = require("fs");
const path = require("path");
const TurndownService = require("turndown");
const { gfm } = require("turndown-plugin-gfm");
const { slugify } = require("../lib/translit.js");

const SRC = process.argv[2];
const ROOT = path.join(__dirname, "..", "src");
if (!SRC) throw new Error("Укажите папку с выгрузкой");

const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", emDelimiter: "*" });
td.use(gfm);

const decode = (s) =>
  s.replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<")
   .replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&laquo;/g, "«").replace(/&raquo;/g, "»");

const yamlStr = (s) => JSON.stringify(String(s ?? ""));

// ---------- Направления ----------
const categories = [
  { id: 3, slug: "ohrana-truda", title: "Охрана труда", icon: "helmet",
    description: "Обучение по охране труда для руководителей, специалистов и рабочих по новым правилам (Постановление Правительства РФ № 2464): общие вопросы, СИЗ, первая помощь, работы с вредными и опасными факторами." },
  { id: 4, slug: "pozharnaya-bezopasnost", title: "Пожарная безопасность", icon: "fire",
    description: "Обучение мерам пожарной безопасности по приказу МЧС № 1120: повышение квалификации (40 ч.) и профессиональная переподготовка «Специалист по пожарной профилактике» (256 ч.) с внесением в ФИС ФРДО." },
  { id: 20, slug: "promyshlennaya-i-elektrobezopasnost", title: "Промышленная и электробезопасность", icon: "bolt",
    description: "Подготовка к аттестации по промышленной безопасности и электробезопасности: ОПО, подъёмные сооружения, сосуды под давлением, тепловые энергоустановки, группы допуска по электробезопасности." },
  { id: 24, slug: "raboty-povyshennoy-opasnosti", title: "Работы повышенной опасности", icon: "warning",
    description: "Обучение безопасным методам и приёмам выполнения работ повышенной опасности: работы на высоте, в ограниченных и замкнутых пространствах, с грузоподъёмными механизмами и другие." },
  { id: 21, slug: "rabochie-professii", title: "Рабочие профессии", icon: "wrench",
    description: "Профессиональное обучение, переподготовка и повышение квалификации по рабочим профессиям с присвоением разряда: стропальщик, сварщик, машинист крана, слесарь, электромонтёр и ещё более 150 профессий." },
  { id: 19, slug: "transportnaya-bezopasnost", title: "Транспортная безопасность и БДД", icon: "truck",
    description: "Подготовка специалистов, ответственных за обеспечение безопасности дорожного движения, контролёров технического состояния ТС, обучение ДОПОГ и транспортной безопасности." },
  { id: 18, slug: "stroitelnaya-bezopasnost", title: "Строительная безопасность", icon: "crane",
    description: "Программы для строительных организаций: безопасность строительства, работы на высоте, монтаж лесов и подмостей, охрана труда на строительной площадке." },
  { id: 17, slug: "grazhdanskaya-oborona-i-antiterror", title: "Гражданская оборона и антитеррор", icon: "shield",
    description: "Обучение по гражданской обороне, защите от чрезвычайных ситуаций и антитеррористической защищённости объектов, первая помощь при поражении от БПЛА и ракетных атак." },
  { id: 16, slug: "ekologiya", title: "Экология", icon: "leaf",
    description: "Обучение в области охраны окружающей среды и обращения с отходами I–IV класса опасности, экологическая безопасность для руководителей и специалистов." },
  { id: 23, slug: "radiacionnaya-bezopasnost", title: "Радиационная безопасность", icon: "atom",
    description: "Обучение по радиационной безопасности для персонала, работающего с источниками ионизирующего излучения." },
  { id: 22, slug: "specialnye-kursy", title: "Специальные курсы", icon: "star",
    description: "Специальные и отраслевые программы повышения квалификации и профессиональной переподготовки для специалистов разных отраслей." },
  { id: 2, slug: "delovye-programmy", title: "Деловые программы: ВЭД, СМК, патенты", icon: "briefcase",
    description: "Эксклюзивные очные и онлайн-программы ЦДО ЮУТПП: декларант (ВЭД), патентоведение, системы менеджмента качества ГОСТ Р ИСО 9001, закупки по 44-ФЗ и 223-ФЗ, кадровое делопроизводство." },
];

fs.mkdirSync(path.join(ROOT, "categories"), { recursive: true });
categories.forEach((c, i) => {
  fs.writeFileSync(
    path.join(ROOT, "categories", `${c.slug}.md`),
    `---\ntitle: ${yamlStr(c.title)}\nslug: ${c.slug}\norder: ${(i + 1) * 10}\nicon: ${c.icon}\ndescription: ${yamlStr(c.description)}\n---\n`
  );
});

// ---------- Страницы Moodle ----------
function readPage(id) {
  const f = path.join(SRC, "pages", `${id}.html`);
  if (!fs.existsSync(f)) return null;
  const s = fs.readFileSync(f, "utf8");
  const start = s.indexOf('<span id="maincontent"></span>');
  if (start < 0) return null;
  const h2 = s.slice(start).match(/<h2>([\s\S]*?)<\/h2>/);
  const bodyStart = s.indexOf('<div class="no-overflow">', start);
  let bodyEnd = s.indexOf('<div class="modified">', bodyStart);
  if (bodyEnd < 0) bodyEnd = s.indexOf('<aside id="block-region-below-content"', bodyStart);
  if (bodyStart < 0 || bodyEnd < 0) return null;
  let html = s.slice(bodyStart + '<div class="no-overflow">'.length, bodyEnd).replace(/(<\/div>\s*)+$/, "");
  const mod = s.slice(bodyEnd).match(/Последнее изменение:\s*([^<]+)/);
  return { title: decode(h2 ? h2[1].replace(/<[^>]+>/g, "").trim() : ""), html, modified: mod ? mod[1].trim() : "" };
}

const months = { январь: 1, февраль: 2, март: 3, апрель: 4, май: 5, июнь: 6, июль: 7, август: 8, сентябрь: 9, октябрь: 10, ноябрь: 11, декабрь: 12 };
function parseDate(s) {
  const m = s.match(/(\d{1,2})\s+([А-Яа-я]+)\s+(\d{4})/);
  if (!m) return "2026-11-01";
  const mm = months[m[2].toLowerCase()] || 1;
  return `${m[3]}-${String(mm).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

// Карта старых адресов -> новые (для перенаправлений)
const redirects = { page: {}, course: {}, category: {} };
categories.forEach((c) => (redirects.category[c.id] = `/napravleniya/${c.slug}/`));

const imgMap = {
  "Scan.jpg": "/uploads/migrated/dopog-scan.jpg",
  "%D0%9B%D0%B8%D1%86%D0%B5%D0%BD%D0%B7%D0%B8%D1%8F_%D1%81%D1%82%D1%80.%201.JPG": "/uploads/migrated/license-1.jpg",
  "%D0%9B%D0%B8%D1%86%D0%B5%D0%BD%D0%B7%D0%B8%D1%8F_%D1%81%D1%82%D1%80.%202.JPG": "/uploads/migrated/license-2.jpg",
  "%D0%9B%D0%B8%D1%86%D0%B5%D0%BD%D0%B7%D0%B8%D1%8F_%D1%81%D1%82%D1%80.%203.JPG": "/uploads/migrated/license-3.jpg",
};

function cleanHtml(html) {
  return html
    .replace(/<a[^>]*class="autolink"[^>]*>([\s\S]*?)<\/a>/gi, "$1")
    .replace(/<(\/?)b(\s[^>]*)?>/gi, "<$1strong>")
    .replace(/<strong>\s*<strong>/gi, "<strong>").replace(/<\/strong>\s*<\/strong>/gi, "</strong>")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "")
    .replace(/\s(style|dir|class|id|width|height|align|target|rel|lang|title)="[^"]*"/gi, "")
    .replace(/<\/?(span|font|o:p|u)[^>]*>/gi, "")
    .replace(/<a[^>]+href="[^"]*\.MOV"[^>]*>[\s\S]*?<\/a>/gi, "")
    .replace(/<video[\s\S]*?<\/video>/gi, "")
    .replace(/(src|href)="https:\/\/cdo-chel\.ru\/pluginfile\.php\/[^"]*\/([^"/]+)"/gi, (m, attr, file) =>
      imgMap[file] ? `${attr}="${imgMap[file]}"` : m)
    .replace(/href="https:\/\/cdo-chel\.ru\/mod\/page\/view\.php\?id=(\d+)[^"]*"/gi, (m, id) => `href="@@page${id}@@"`)
    .replace(/href="mailto:smk@uralreg\.ru">([^<]+)</gi, (m, t) => `href="mailto:${t.trim()}">${t.trim()}<`)
    .replace(/\s(cellpadding|cellspacing|valign|border)="[^"]*"/gi, "")
    .replace(/<colgroup>[\s\S]*?<\/colgroup>/gi, "")
    .replace(/<tr>\s*<\/tr>/gi, "")
    .replace(/<(td|th)>([\s\S]*?)<\/\1>/gi, (m, t, inner) => `<${t}>${inner.replace(/<\/?p>|<br\s*\/?>/gi, " ").replace(/&nbsp;/g, " ").trim()}</${t}>`)
    .replace(/<tr>(\s*<td>\s*<\/td>)+\s*<\/tr>/gi, "")
    .replace(/<tbody>\s*<tr>([\s\S]*?)<\/tr>/i, (m, r) => `<thead><tr>${r.replace(/<(\/?)td>/g, "<$1th>")}</tr></thead><tbody>`)
    .replace(/&nbsp;/g, " ")
    // склеиваем разорванные Word-ом выделения
    .replace(/<\/strong>(\s*)<strong>/gi, "$1")
    .replace(/<\/strong>(\s*)<strong>/gi, "$1")
    .replace(/<strong>([\s(),.:;*\-–—]*)<\/strong>/gi, "$1")
    .replace(/<(strong|em|i)>(\s+)/gi, "$2<$1>")
    .replace(/(\s+)<\/(strong|em|i)>/gi, "</$2>$1")
    .replace(/<p>\s*<\/p>/gi, "");
}

function toMarkdown(html) {
  let md = td.turndown(cleanHtml(html));
  md = md.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  md = md
    .replace(/\*{3,}/g, "**")
    .replace(/^\*\*\s*$/gm, "")
    .replace(/^\\- /gm, "— ")
    .replace(/\*\*\\- /g, "**— ")
    .replace(/^-\s{2,}/gm, "- ")
    .replace(/^(\d+)\.\s{2,}/gm, "$1. ")
    .replace(/\n{3,}/g, "\n\n");
  // убираем строки с контактами в начале текста — контакты выводятся в карточке программы
  const paras = md.split("\n\n");
  while (paras.length && /^[*\s]*(контакты|эл\.\s*почта|тел\.)/i.test(paras[0])) paras.shift();
  md = paras.join("\n\n");
  // склеиваем переносы строк внутри абзацев, оставшиеся от Word
  md = md.split("\n\n").map((p) => (/^(\||- |\d+\. |#|!\[|>)/.test(p) ? p : p.replace(/([^\s])\n(?=[^\s-#|])/g, "$1 "))).join("\n\n");
  return md;
}

const pageFixups = []; // [file, content] — дописываем ссылки после построения карты

function writeMd(dir, slug, front, body) {
  const fm = Object.entries(front)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => (typeof v === "string" ? `${k}: ${yamlStr(v)}` : `${k}: ${JSON.stringify(v)}`))
    .join("\n");
  const file = path.join(ROOT, dir, `${slug}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  pageFixups.push([file, `---\n${fm}\n---\n\n${body || ""}\n`]);
}

// ---------- Программы из каталога ----------
const seen = new Set();
const programsByCourse = {};
const skip = new Set([262, 237]);
const formatHint = (t) => (/\(О\)|очн/i.test(t) ? "Очно" : /онлайн/i.test(t) ? "Очно / онлайн" : "Очно / дистанционно");

for (const c of categories) {
  const f = path.join(SRC, "cats", `${c.id}.html`);
  const s = fs.readFileSync(f, "utf8");
  const re = /course\/view\.php\?id=(\d+)"><h5>([\s\S]*?)<\/h5>/g;
  let m;
  let order = 0;
  while ((m = re.exec(s))) {
    const id = Number(m[1]);
    if (seen.has(id) || skip.has(id)) continue;
    seen.add(id);
    const title = decode(m[2].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
    let slug = slugify(title.replace(/\((О|Н)\)/gi, ""));
    let n = 2;
    while (Object.values(programsByCourse).some((p) => p.slug === slug)) slug = `${slugify(title)}-${n++}`;
    programsByCourse[id] = { id, title, slug, category: c.slug, order: (order += 10), format: formatHint(title) };
  }
}

// Подробные описания для ключевых программ (страницы Moodle -> курсы)
const detailed = {
  15: { page: 30, hours: 172, duration: "2 месяца", document: "Удостоверение о повышении квалификации", format: "Очно", featured: true,
        excerpt: "Подготовка специалистов по таможенным операциям (декларантов): 172 часа, 2 месяца очного обучения у практиков ВЭД." },
  16: { page: 31, hours: 72, document: "Удостоверение о повышении квалификации", format: "Очно / онлайн", featured: true,
        excerpt: "Патентоведение: правовые основы охраны, защиты и коммерциализации объектов интеллектуальной собственности, 72 часа." },
  17: { page: 32, document: "Удостоверение о повышении квалификации", format: "Очно / онлайн", featured: true,
        excerpt: "Разработка, внедрение и внутренний аудит СМК по ГОСТ Р ИСО 9001-2015, ГОСТ РВ 0015-002-2020 и ГОСТ Р ИСО 19011-2021." },
  222: { page: 33, document: "Свидетельство ДОПОГ (после экзамена)", format: "Очно / вебинар", featured: true,
        excerpt: "Подготовка водителей к экзамену ДОПОГ: базовый курс (28 ч.), цистерны, классы 1 и 7. Удостоверение на 5 лет." },
};

for (const [cid, d] of Object.entries(detailed)) {
  const p = programsByCourse[cid];
  const pg = readPage(d.page);
  if (!p || !pg) continue;
  Object.assign(p, d, { body: toMarkdown(pg.html) });
  redirects.page[d.page] = `/programmy/${p.slug}/`;
}

const firstHelp = Object.values(programsByCourse).find((p) => /^Оказание первой помощи пострадавшим/.test(p.title));
if (firstHelp) Object.assign(firstHelp, { featured: true, format: "Очно", excerpt: "Практические занятия по оказанию первой помощи с тренажёрами — не менее 50% времени практики по ПП РФ № 2464." });

for (const p of Object.values(programsByCourse)) {
  redirects.course[p.id] = `/programmy/${p.slug}/`;
  writeMd("programs", p.slug, {
    title: p.title, slug: p.slug, category: p.category, format: p.format,
    hours: p.hours, duration: p.duration, price: p.price, document: p.document,
    excerpt: p.excerpt, featured: p.featured || false, order: p.order, old_id: p.id,
  }, p.body || "");
}

// ---------- Новости / статьи ----------
const news = [
  { page: 1673, date: "2026-11-25", slug: "nabor-gruppy-smk-iso-9001", badge: "Набор группы • 14–15 декабря", home: true,
    excerpt: "2 дня очного обучения (09:00–16:30). Стоимость 25 000 руб., членам ЮУТПП и от 2 человек — скидка 10%." },
  { page: 1656, date: "2026-11-12", slug: "novye-pravila-attestacii-bdd-2026", badge: "БДД • 304-ФЗ и Приказ Минтранса № 221", home: true,
    excerpt: "Если в организации есть хотя бы один автомобиль, в штате обязательно должны быть аттестованные специалисты по БДД и контролёр технического состояния ТС." },
  { page: 1657, date: "2026-10-20", slug: "pervaya-pomosch-pri-porazhenii-bpla", badge: "Очный практикум • ПП РФ № 2464", home: true,
    excerpt: "Практикум ведут инструкторы: сотрудник МЧС, бригада скорой помощи или аккредитованный преподаватель. 1 000 руб./чел." },
  { page: 1654, date: "2026-11-18", slug: "novyy-profstandart-specialist-po-ohrane-truda", badge: "С 1 марта 2027 • Приказ № 324н", home: true,
    excerpt: "Меняются требования к образованию, стажу, работе с микротравмами и цифровыми платформами." },
  { page: 1672, date: "2026-11-05", slug: "sudebnaya-praktika-git-karta-profriskov", badge: "Судебная практика ГИТ", home: false,
    excerpt: "Суд оставил в силе штраф ГИТ: в карте профрисков не указали угрозу пожара и взрыва, ссылки на подрядчика отклонили." },
  { page: 1655, date: "2026-10-01", slug: "obuchenie-po-pozharnoy-bezopasnosti-prikaz-mchs-1120", badge: "Пожарная безопасность • Приказ МЧС № 1120", home: true,
    excerpt: "Кто обязан проходить обучение мерам пожарной безопасности, программы повышения квалификации ПК 1, ПК 3, ПК 4 и переподготовка на 256 часов." },
];
for (const n of news) {
  const pg = readPage(n.page);
  if (!pg) continue;
  redirects.page[n.page] = `/novosti/${n.slug}/`;
  writeMd("news", n.slug, {
    title: pg.title, slug: n.slug, date: n.date || parseDate(pg.modified), badge: n.badge, excerpt: n.excerpt,
    show_on_home: n.home,
  }, toMarkdown(pg.html));
}

// ---------- Сведения об образовательной организации и правовые страницы ----------
const info = [
  { page: 47, slug: "osnovnye-svedeniya", title: "Основные сведения", order: 10 },
  { page: 48, slug: "struktura-i-organy-upravleniya", title: "Структура и органы управления образовательной организацией", order: 20 },
  { page: 57, slug: "dokumenty", title: "Документы", order: 30 },
  { page: 49, slug: "obrazovanie", title: "Образование", order: 40 },
  { page: 50, slug: "rukovodstvo-i-pedagogicheskiy-sostav", title: "Руководство. Педагогический состав", order: 50 },
  { page: 51, slug: "materialno-tehnicheskoe-obespechenie", title: "Материально-техническое обеспечение и оснащённость образовательного процесса", order: 60 },
  { page: 52, slug: "platnye-obrazovatelnye-uslugi", title: "Платные образовательные услуги", order: 70 },
  { page: 55, slug: "finansovo-hozyaystvennaya-deyatelnost", title: "Финансово-хозяйственная деятельность", order: 80 },
  { page: 53, slug: "vakantnye-mesta", title: "Вакантные места для приёма (перевода) обучающихся", order: 90 },
  { page: 54, slug: "stipendii-i-mery-podderzhki", title: "Стипендии и меры поддержки обучающихся", order: 100 },
  { page: 43, slug: "licenziya", title: "Лицензия на образовательную деятельность", order: 110 },
];
redirects.page[34] = "/svedeniya/";
redirects.page[35] = "/svedeniya/";
for (const i of info) {
  const pg = readPage(i.page);
  if (!pg) continue;
  redirects.page[i.page] = `/svedeniya/${i.slug}/`;
  writeMd("svedeniya", i.slug, { title: i.title, slug: i.slug, order: i.order }, toMarkdown(pg.html) || "Раздел заполняется.");
}

const legal = [
  { page: 37, slug: "politika-konfidencialnosti", title: "Политика в отношении обработки персональных данных" },
  { page: 36, slug: "soglasie-na-obrabotku-dannyh", title: "Согласие на обработку персональных данных" },
];
for (const l of legal) {
  const pg = readPage(l.page);
  if (!pg) continue;
  redirects.page[l.page] = `/${l.slug}/`;
  writeMd("pages", l.slug, { title: l.title, slug: l.slug }, toMarkdown(pg.html));
}
redirects.page[1082] = redirects.course[15];
redirects.page[1087] = redirects.course[307] || "/napravleniya/delovye-programmy/";

// Заменяем внутренние ссылки на новые адреса и записываем файлы
for (const [file, content] of pageFixups) {
  const fixed = content.replace(/@@page(\d+)@@/g, (m, id) => redirects.page[id] || "/svedeniya/");
  fs.writeFileSync(file, fixed);
}
fs.writeFileSync(path.join(ROOT, "_data", "redirects.json"), JSON.stringify(redirects, null, 2));

console.log("Программ:", Object.keys(programsByCourse).length, "Новостей:", news.length, "Сведений:", info.length);
