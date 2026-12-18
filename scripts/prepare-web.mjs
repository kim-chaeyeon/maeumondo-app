import { readFileSync, writeFileSync } from 'node:fs';

const path = new URL('../dist/index.html', import.meta.url);
const html = readFileSync(path, 'utf8');
const tags = '<link rel="apple-touch-icon" href="/apple-touch-icon.png"/><meta name="theme-color" content="#FA7959"/>';
writeFileSync(path, html.replace('</head>', `${tags}</head>`));
