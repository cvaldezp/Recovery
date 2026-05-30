import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    fs: {
      allow: [".."]
    },
    proxy: {
      '/auth-api': {
        target: 'https://wsidentity.usfq.edu.ec',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/auth-api/, '')
      },
      '/mail-api': {
        target: 'https://wsmail.usfq.edu.ec',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/mail-api/, '')
      }
    }
  },
  resolve: {
    dedupe: [
      "react",
      "react-dom",
      "@mui/material",
      "@mui/system",
      "@mui/icons-material",
      "@emotion/react",
      "@emotion/styled",
    ],
    preserveSymlinks: false
  },
  optimizeDeps: {},
  build: {
    commonjsOptions: {
      include: [/node_modules/]
    },
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          mui: [
            "@mui/material",
            "@mui/system",
            "@mui/icons-material"
          ],
          emotion: ["@emotion/react", "@emotion/styled"]
        }
      }
    }
  }
});
