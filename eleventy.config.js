const { HtmlBasePlugin } = require("@11ty/eleventy");
const { slugify } = require("./lib/translit.js");
const markdownIt = require("markdown-it");
const seo = require("./lib/seo.js");

const md = markdownIt({ html: true, linkify: true, typographer: false });

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.setLibrary("md", md);

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/uploads": "uploads" });
  eleventyConfig.addPassthroughCopy({ "src/.nojekyll": ".nojekyll" });

  // ---------- Коллекции ----------
  const byOrder = (a, b) => (a.data.order ?? 9999) - (b.data.order ?? 9999) || a.data.title.localeCompare(b.data.title, "ru");
  const visible = (i) => !i.data.draft;
  // programs — программы с отдельной страницей; programList — все, включая строки «только в списке»
  eleventyConfig.addCollection("programList", (api) => api.getFilteredByGlob("src/programs/*.md").filter(visible).sort(byOrder));
  eleventyConfig.addCollection("programs", (api) => api.getFilteredByGlob("src/programs/*.md").filter((i) => visible(i) && !i.data.list_only).sort(byOrder));
  // Набор групп: скрытые и прошедшие (после даты окончания) не показываются
  eleventyConfig.addCollection("groups", (api) => {
    const today = new Date(new Date().toISOString().slice(0, 10));
    return api.getFilteredByGlob("src/groups/*.md")
      .filter((i) => visible(i) && (!i.data.end_date || new Date(i.data.end_date) >= today))
      .sort((a, b) => new Date(a.data.end_date || "2999-01-01") - new Date(b.data.end_date || "2999-01-01"));
  });
  eleventyConfig.addCollection("offers", (api) => api.getFilteredByGlob("src/offers/*.md").filter(visible).sort(byOrder));
  eleventyConfig.addCollection("categories", (api) => api.getFilteredByGlob("src/categories/*.md").sort(byOrder));
  eleventyConfig.addCollection("svedeniya", (api) => api.getFilteredByGlob("src/svedeniya/*.md").filter(visible).sort(byOrder));
  eleventyConfig.addCollection("news", (api) =>
    api.getFilteredByGlob("src/news/*.md").filter(visible).sort((a, b) => b.date - a.date)
  );

  // ---------- Фильтры ----------
  eleventyConfig.addFilter("slug", (s) => slugify(s));
  eleventyConfig.addFilter("cleanTitle", (s) => seo.cleanTitle(s));
  eleventyConfig.addFilter("md", (s) => (s ? md.render(String(s)) : ""));
  eleventyConfig.addFilter("mdInline", (s) => (s ? md.renderInline(String(s)) : ""));
  eleventyConfig.addFilter("striptags", (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  eleventyConfig.addFilter("truncate", (s, n = 160) => {
    s = String(s || "").replace(/\s+/g, " ").trim();
    if (s.length <= n) return s;
    const cut = s.slice(0, n);
    return cut.slice(0, cut.lastIndexOf(" ")) + "…";
  });
  eleventyConfig.addFilter("where", (arr, key, val) => (arr || []).filter((i) => (i.data ? i.data[key] : i[key]) === val));
  // Программы по списку адресов (slug), в заданном порядке
  eleventyConfig.addFilter("bySlugs", (arr, slugs) => {
    const list = Array.isArray(slugs) ? slugs : slugs ? [slugs] : [];
    return list.map((s) => (arr || []).find((i) => i.url && i.url.endsWith(`/${s}/`))).filter(Boolean);
  });
  eleventyConfig.addFilter("exceptUrl", (arr, url) => (arr || []).filter((i) => i.url !== url));
  eleventyConfig.addFilter("featuredFirst", (arr) => [...(arr || [])].sort((a, b) => (b.data.featured ? 1 : 0) - (a.data.featured ? 1 : 0)));
  // адрес программы: своя страница или строка в таблице на странице направления
  eleventyConfig.addFilter("programHref", (item) => item.url || `/napravleniya/${item.data.category}/#rpo-${item.data.code || item.fileSlug}`);
  eleventyConfig.addFilter("limit", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("dateRu", (d) => {
    const date = new Date(d);
    return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  });
  eleventyConfig.addFilter("dateIso", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("tel", (s) => {
    let d = String(s || "").replace(/\D/g, "");
    if (d.length === 10) d = "7" + d;
    if (d.length === 11 && d[0] === "8") d = "7" + d.slice(1);
    return "+" + d;
  });
  eleventyConfig.addFilter("plural", (n, one, few, many) => {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  });
  // Абсолютный адрес с учётом подпапки (GitHub Pages) — для canonical, sitemap, Open Graph
  eleventyConfig.addFilter("abs", (url, base) => {
    const prefix = (process.env.PATH_PREFIX || "/").replace(/\/$/, "");
    if (/^https?:/.test(url)) return url;
    return String(process.env.SITE_URL || base).replace(/\/$/, "") + prefix + url;
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    pathPrefix: process.env.PATH_PREFIX || "/",
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
  };
};
