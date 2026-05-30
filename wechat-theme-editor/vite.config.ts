import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('/react/') || id.includes('/react-dom/')) return 'vendor-react';
          if (id.includes('/mermaid/') || id.includes('/cytoscape/') || id.includes('/dagre')) return 'vendor-diagrams';
          if (id.includes('/marked/') || id.includes('/turndown/') || id.includes('/cheerio/')) return 'vendor-markdown';
          return 'vendor';
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
      '/wechat-exports': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
      },
    },
  },
});
