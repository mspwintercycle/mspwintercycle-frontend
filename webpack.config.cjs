const path = require("node:path");

module.exports = {
  entry: {
    main: "./src/index.js",
    // other: "./src/descriptions.js",
  },
  output: {
    filename: "[name].js",
    path: path.resolve(__dirname, "dist"),
  },
};