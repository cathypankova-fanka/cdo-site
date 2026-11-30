const { slugify } = require("../../lib/translit.js");
const seo = require("../../lib/seo.js");

module.exports = {
  layout: "layouts/program.njk",
  eleventyComputed: {
    permalink: (data) => (data.draft || data.list_only ? false : `/programmy/${data.slug || slugify(data.title)}/`),
    // Название без служебных пометок Moodle — для заголовка страницы и карточек
    display_title: (data) => seo.cleanTitle(data.title),
    // Если в админке SEO-поля пустые — формируем автоматически
    seo_title: (data) => data.seo_title || seo.seoTitle(data),
    seo_description: (data) => data.seo_description || seo.seoDescription(data),
  },
};
