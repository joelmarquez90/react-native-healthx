// This entry point stays executable from a GitHub or npm tarball before the
// TypeScript build runs. Expo loads config plugins with Node during prebuild.
const plugin = require('./plugin/index.js')

module.exports = plugin.default ?? plugin
