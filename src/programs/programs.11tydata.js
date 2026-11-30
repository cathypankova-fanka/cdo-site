const { slugify } = require("../../lib/translit.js");

module.exports = {
  layout: "layouts/program.njk",
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/programmy/${data.slug || slugify(data.title)}/`),
  },
};
