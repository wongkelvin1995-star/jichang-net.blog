import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jichang-net.blog',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
});
