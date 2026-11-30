// Автоматические SEO-заголовки и описания для программ.
// Срабатывают, только если в админке не заполнены поля «SEO: заголовок» / «SEO: описание».
const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");

const CITY = "Челябинске";

// Данные направлений (читаем один раз из src/categories/*.md)
let catCache = null;
function categories() {
  if (catCache) return catCache;
  const dir = path.join(__dirname, "..", "src", "categories");
  catCache = {};
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".md")) continue;
    const { data } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
    if (data.slug) catCache[data.slug] = data;
  }
  return catCache;
}

// Убирает служебные пометки Moodle и приводит название к читаемому виду
function cleanTitle(title) {
  let t = String(title || "").trim();
  t = t.replace(/\s*\((О|Н|о|н)\)\s*/g, " ");
  t = t.replace(/^ДО\s+/, "").replace(/^ДПППК\s+/, "");
  t = t.replace(/^\((ПК\d)\)\s*/, "$1: ");
  t = t.replace(/Доп\. прог\. пов\. квал\./g, "Повышение квалификации");
  t = t.replace(/пож\.\s*безоп(асности|\.)?/g, "пожарной безопасности");
  // "прямые" кавычки -> «ёлочки»
  t = t.replace(/"([^"]+)"/g, "«$1»");
  // убираем одиночные/непарные кавычки по краям
  t = t.replace(/^["«]+(?=[^"«»]*$)/, "").replace(/["»]+$/, (m) => ((t.match(/["«]/g) || []).length > (t.match(/["»]/g) || []).length - m.length ? m : ""));
  // ВСЁ ЗАГЛАВНЫМИ -> обычный регистр (аббревиатуры до 5 букв сохраняем)
  const letters = t.replace(/[^A-Za-zА-Яа-яЁё]/g, "");
  if (letters.length > 8 && letters === letters.toUpperCase()) {
    t = t.toLowerCase().replace(/(^|[.!?]\s+|«|")([а-яёa-z])/g, (m, p, c) => p + c.toUpperCase());
    t = t.replace(/\b(смк|гост|исо|бдд|допог|го|чс|рпо|пк)\b/giu, (m) => m.toUpperCase());
  }
  return t.replace(/\s{2,}/g, " ").trim();
}

function cut(s, max) {
  if (s.length <= max) return s;
  const c = s.slice(0, max);
  return c.slice(0, c.lastIndexOf(" ")).replace(/[,.:;(«"-]+$/, "") + "…";
}

const startsAsAction = /^(обучение|курс|подготовка|переподготовка|повышение|предаттестационная|программа|дополнительная|семинар|практикум|профессиональная|очный|онлайн|пк\d)/i;

// Короткое название для заголовка: без «Курс "…"», «Очный/онлайн курс» и т.п.
function shortName(title) {
  let n = cleanTitle(title);
  n = n.replace(/^(очный\/онлайн курс|очный курс|онлайн курс|курс)\s+/i, "");
  const q = n.match(/^«([^»]+)»$/);
  if (q) n = q[1];
  return n.charAt(0).toUpperCase() + n.slice(1);
}

function seoTitle(data) {
  const name = shortName(data.title);
  const cat = data.category;
  const action = startsAsAction.test(name);
  if (name.length <= 45 && !action) {
    if (cat === "rabochie-professii") return `${name}: обучение профессии в ${CITY}`;
    if (cat === "raboty-povyshennoy-opasnosti") return `${name}: обучение безопасным методам в ${CITY}`;
    return `${name}: обучение в ${CITY}`;
  }
  if (name.length <= 60 && action) return `${name} в ${CITY}`;
  // при обрезке сохраняем код в конце названия (РПО26, ПК 1 и т.п.), чтобы заголовки не совпадали
  const code = (name.match(/(\([^()]{1,12}\)|— часть \d+)\s*$/) || [])[0] || "";
  const base = code ? name.slice(0, -code.length).trim() : name;
  return `${cut(base, 66 - code.length)}${code ? " " + code : ""}, Челябинск`;
}

function seoDescription(data) {
  const name = shortName(data.title);
  const cat = categories()[data.category] || {};
  const fmt = (data.format || "Очно / дистанционно").toLowerCase().replace(" / ", " или ");
  const doc = data.document ? ` Документ: ${data.document.charAt(0).toLowerCase() + data.document.slice(1)}.` : " Документ установленного образца.";
  const price = data.price ? ` Стоимость: ${data.price}.` : "";
  // собираем описание из частей, пока укладываемся в ~200 символов
  const first = data.excerpt ? data.excerpt.replace(/\.$/, "") + "." : `${name}: ${cat.program_lead || "обучение в лицензированном учебном центре Южно-Уральской ТПП"}.`;
  const parts = [` Формат: ${fmt}, выезд на предприятие.`, doc, price, " ЦДО ЮУТПП, Челябинск."].filter(Boolean);
  let out = cut(first, 200);
  for (const part of parts) if ((out + part).length <= 210) out += part;
  return out;
}

module.exports = { cleanTitle, shortName, seoTitle, seoDescription, categories };
