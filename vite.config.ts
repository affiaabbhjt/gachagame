import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('characters-arknights.json')) return 'data-arknights';
          if (id.includes('characters-genshin.json')) return 'data-genshin';
          if (id.includes('characters-hsr.json')) return 'data-hsr';
          if (id.includes('characters-wuwa.json')) return 'data-wuwa';
          if (id.includes('banners.json')) return 'data-banners';
          if (id.includes('node_modules')) return 'vendor';
          return undefined;
        },
      },
    },
  },
});
