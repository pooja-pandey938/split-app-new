import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/api/now/x_split": {
        target: "http://localhost:8080",
        changeOrigin: true,
        auth: "admin:admin",
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        entryFileNames: "split-app-bundle.js",
      },
    },
  },
});
