import { fileURLToPath } from 'node:url';
import { transform } from 'lightningcss';
import { defineConfig, type Plugin } from 'vite';

function inlineCss(): Plugin {
  return {
    name: 'inline-css',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return html;
        const pattern = /<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/g;
        let css = '';
        const output = html.replace(pattern, (_, file: string) => {
          const asset = bundle[file];
          if (!asset || asset.type !== 'asset') return _;
          css += String(asset.source);
          delete bundle[file];
          return '';
        });
        if (!css) return html;
        const { code } = transform({ filename: 'inline.css', code: Buffer.from(css), minify: true });
        const fonts = Object.keys(bundle)
          .filter((file) => file.endsWith('.woff2'))
          .map((file) => `<link rel="preload" href="/${file}" as="font" type="font/woff2" crossorigin>`)
          .join('');
        const runtime = Object.values(bundle).find(
          (chunk) => chunk.type === 'chunk' && chunk.isDynamicEntry && chunk.name === 'rive-runtime',
        );
        const meta = runtime ? `<meta name="rive-runtime" content="/${runtime.fileName}">` : '';
        return output.replace('</head>', `${meta}${fonts}<style>${code.toString()}</style></head>`);
      },
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [inlineCss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
