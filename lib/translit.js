// Транслитерация кириллицы в латиницу для адресов страниц (ЧПУ).
const map = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i",
  й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "",
  э: "e", ю: "yu", я: "ya",
};

function slugify(str, maxLen = 80) {
  let out = String(str || "")
    .toLowerCase()
    .split("")
    .map((ch) => (map[ch] !== undefined ? map[ch] : ch))
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (out.length > maxLen) {
    out = out.slice(0, maxLen);
    const cut = out.lastIndexOf("-");
    if (cut > 30) out = out.slice(0, cut);
  }
  return out;
}

module.exports = { slugify };
