const { slugify } = require("../../lib/translit.js");

module.exports = {
  layout: "layouts/svedeniya.njk",
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/svedeniya/${data.slug || slugify(data.title)}/`),
    seo_description: (data) =>
      data.seo_description ||
      `${data.title} — раздел «Сведения об образовательной организации» ЧУ ДПО «Центр делового образования Южно-Уральской ТПП», г. Челябинск.`,
  },
};
