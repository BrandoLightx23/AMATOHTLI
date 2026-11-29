import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxy = { "/api": { target: env.BACKEND_URL || "http://127.0.0.1:3000", changeOrigin: true } };
  return {
    // Los assets binarios (imágenes/fuentes) viven en amatohtli/public tras el merge.
    publicDir: "amatohtli/public",
    server: {
      host: "0.0.0.0",
      allowedHosts: true,
      port: 5173,
      strictPort: true,
      watch: { ignored: ["**/node_modules/**", "**/.taste-skill/**"] },
      proxy,
    },
    preview: { host: "0.0.0.0", allowedHosts: true, proxy },
  };
});
