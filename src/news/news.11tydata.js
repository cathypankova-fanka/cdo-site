const { slugify } = require("../../lib/translit.js");

module.exports = {
  layout: "layouts/news.njk",
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/novosti/${data.slug || slugify(data.title)}/`),
  },
};
