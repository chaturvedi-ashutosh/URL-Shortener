const { nanoid } = require('nanoid');

// 7 chars of a 64-char alphabet gives ~3.5 trillion possible slugs —
// collision probability is negligible, but we still handle it (see controller)
// because "negligible" isn't "impossible", and a unique index costs nothing.
const generateSlug = (length = 7) => nanoid(length);

module.exports = generateSlug;
