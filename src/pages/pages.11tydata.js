const { slugify } = require("../../lib/translit.js");

module.exports = {
  layout: "layouts/page.njk",
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/${data.slug || slugify(data.title)}/`),
  },
};
