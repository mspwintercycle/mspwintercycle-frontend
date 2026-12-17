const path = require("node:path");
const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  entry: {
    main: "./src/index.js",
    // other: "./src/descriptions.js",
  },
  output: {
    filename: "[name].[contenthash:8].js",
    path: path.resolve(__dirname, "dist"),
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: "./src/submitroute.html",
      filename: "submitroute.html",
      chunks: ["main"],
      inject: "body",
      scriptLoading: "blocking",
      minify: false,
    }),
  ],
};