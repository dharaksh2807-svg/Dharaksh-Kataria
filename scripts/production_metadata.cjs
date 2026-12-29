'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

module.exports = function productionMetadata(root, outputs, interactionVersion) {
  const configFile = path.join(root, 'content/deployment.json');
  if (!fs.existsSync(configFile)) return;
  const { origin } = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  const url = new URL(origin);
  if (url.protocol !== 'https:' || url.origin !== origin) throw new Error('Deployment origin must be an HTTPS origin without a path');
  const site = path.join(root, 'site');
  const generated = new Map(outputs.map(output => [output.file, output.html]));
  const hash = file => crypto.createHash('sha256').update(generated.has(file) ? generated.get(file) : fs.readFileSync(file)).digest('hex').slice(0, 16);
  const routes = [];
  for (const output of outputs) {
    if (!output.html || !output.file.endsWith('.html')) continue;
    const route = path.relative(site, output.file).split(path.sep).join('/');
    const canonical = origin + '/' + (route === 'index.html' ? '' : route);
    const projectImage = 'assets/og/' + path.basename(route, '.html') + '.png';
    const hasProjectImage = route.startsWith('projects/') && fs.existsSync(path.join(site, projectImage));
    const image = origin + '/' + (hasProjectImage ? projectImage : 'assets/og-cover.png');
    if (route !== 'index.html') {
      const prefix = route.startsWith('projects/') ? '../' : '';
      output.html = output.html.replace(/<link rel="stylesheet" href="(?:\.\.\/)?guide\.css[^"]*">|<script defer src="(?:\.\.\/)?guide\.js[^"]*"><\/script>/g, '');
      output.html = output.html.replace('</head>', `<link rel="stylesheet" href="${prefix}guide.css"><script defer src="${prefix}guide.js"></script></head>`);
    }
    output.html = output.html.replace(/<link rel="canonical"[^>]+>|<meta property="og:url"[^>]+>/g, '')
      .replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]+("[^>]*>)/g, (_, before, after) => before + image + after)
      .replace('</head>', `<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}"></head>`);
    output.html = output.html.replace(/((?:src|href)="|srcset=")([^"?#]+\.(?:css|js))(?:\?[^"#]*)?"/g, (tag, before, asset) => {
      if (/^(?:https?:)?\/\//.test(asset)) return tag;
      const file = path.resolve(path.dirname(output.file), asset);
      if (!file.startsWith(site + path.sep) || !fs.existsSync(file)) throw new Error(`Missing versioned asset ${asset} in ${route}`);
      const version = /interaction-system\.(?:css|js)$/.test(asset) ? interactionVersion : hash(file);
      return `${before}${asset}?v=${version}"`;
    });
    routes.push(canonical);
  }
  const addOutput = (name, html) => {
    const file = path.join(site, name);
    outputs.push({ file, original: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '', html });
  };
  addOutput('sitemap.xml', '<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + routes.map(route => `  <url><loc>${route}</loc></url>`).join('\n') + '\n</urlset>\n');
  addOutput('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
};
