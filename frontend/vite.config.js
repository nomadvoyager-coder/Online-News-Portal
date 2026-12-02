import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function preloadInstrumentSerif() {
  return {
    name: 'preload-instrument-serif',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx?.bundle) return html;
        const fontAsset = Object.keys(ctx.bundle).find(
          (name) => name.includes('instrument-serif-latin-400-normal') && name.endsWith('.woff2'),
        );
        if (!fontAsset) return html;
        const tag = `    <link rel="preload" as="font" type="font/woff2" href="/${fontAsset}" crossorigin />\n`;
        return html.replace('  </head>', `${tag}  </head>`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), preloadInstrumentSerif()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
