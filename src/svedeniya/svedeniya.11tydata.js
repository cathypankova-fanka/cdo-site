const { slugify } = require("../../lib/translit.js");

module.exports = {
  layout: "layouts/svedeniya.njk",
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/svedeniya/${data.slug || slugify(data.title)}/`),
  },
};
