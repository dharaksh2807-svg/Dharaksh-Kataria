'use strict';
const fs = require('node:fs');
const path = require('node:path');
const templates = require('./render_journal.cjs');

function preserveMetadata(html, original) {
  const tags = original.match(/<link rel="canonical"[^>]+>|<meta property="og:url"[^>]+>/g) || [];
  let output = html.replace('</head>',tags.join('')+'</head>');
  for (const name of ['property="og:image"','name="twitter:image"']) {
    const pattern = new RegExp(`<meta ${name} content="[^"]+">`);
    const tag = original.match(pattern)?.[0];
    if (tag) output = output.replace(pattern,tag);
  }
  return output;
}
module.exports = function journalOutputs(root, projects, evidence, kinds) {
  const articles = require(path.join(root,'content/journal.cjs'));
  templates.validate(articles);
  const bodies = new Map(articles.map(article => [article.id,templates.article(article,{root,projects,evidence,kinds})]));
  const site = path.join(root,'site');
  const indexFile = path.join(site,'journal.html');
  const original = fs.readFileSync(indexFile,'utf8');
  const pattern = /<!-- GENERATED JOURNAL START -->[\s\S]*?<!-- GENERATED JOURNAL END -->/;
  if (!pattern.test(original)) throw new Error('Missing generated journal block');
  const published = articles.filter(article => article.status === 'published');
  const outputs = [{file:indexFile,original,html:original.replace(pattern,()=>`<!-- GENERATED JOURNAL START -->\n${templates.index(published)}\n<!-- GENERATED JOURNAL END -->`)}];
  const expected = new Set();
  for (const article of published) {
    const file = path.join(site,'journal',article.id+'.html');
    const previous = fs.existsSync(file) ? fs.readFileSync(file,'utf8') : '';
    if (previous && !previous.includes('<!-- GENERATED JOURNAL ARTICLE -->')) throw new Error(`Preserve unexpected journal file ${file}`);
    const html = templates.document(article.title,bodies.get(article.id));
    outputs.push({file,original:previous,html:preserveMetadata(html,previous)});
    expected.add(file);
  }
  const folder = path.join(site,'journal');
  if (fs.existsSync(folder)) for (const name of fs.readdirSync(folder).filter(name => name.endsWith('.html'))) {
    const file = path.join(folder,name);
    if (expected.has(file)) continue;
    const previous = fs.readFileSync(file,'utf8');
    if (!previous.includes('<!-- GENERATED JOURNAL ARTICLE -->')) throw new Error(`Review unexpected public journal file ${file}`);
    outputs.push({file,original:previous,html:null});
  }
  return outputs;
};

// Review output stays outside site/, the existing production deployment root.
module.exports.preview = function preview(root, projects, evidence, kinds) {
  const articles = require(path.join(root,'content/journal.cjs'));
  templates.validate(articles);
  const folder = path.join(root,'test-results/journal-preview');
  fs.mkdirSync(path.join(folder,'journal'),{recursive:true});
  const scaffold = fs.readFileSync(path.join(root,'site/journal.html'),'utf8');
  const html = scaffold.replace(/<!-- GENERATED JOURNAL START -->[\s\S]*?<!-- GENERATED JOURNAL END -->/,()=>templates.index(articles,true,'http://127.0.0.1:4173/')).replace('</head>','<meta name="robots" content="noindex,nofollow,noarchive"></head>');
  const resume = fs.readFileSync(path.join(root,'site/index.html'),'utf8').match(/<div class="about-actions">[\s\S]*?href="([^"]+\.pdf)"/)[1];
  fs.writeFileSync(path.join(folder,'journal.html'),html);
  fs.copyFileSync(path.join(root,'site/journal.css'),path.join(folder,'journal.css'));
  for (const article of articles) fs.writeFileSync(path.join(folder,'journal',article.id+'.html'),require('./reading_tools.cjs').enhance(templates.document(article.title,templates.article(article,{root,projects,evidence,kinds},true),true), 'http://127.0.0.1:4173/', resume, true));
  console.log('Owner-review journal preview generated outside site/ at test-results/journal-preview.');
};
