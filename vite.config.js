import { defineConfig } from "vite";
import cesium from "vite-plugin-cesium";

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? "/ngasau3d/" : "/",
  plugins: [cesium()],
  server: { host: "0.0.0.0" },
});
