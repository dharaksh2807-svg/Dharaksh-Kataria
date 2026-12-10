'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname,'..');
const origin = 'https://dharaksh-kataria-site.vercel.app';
assert.equal(JSON.parse(fs.readFileSync('package.json','utf8')).engines.node,'22.x');
assert.equal(JSON.parse(fs.readFileSync('package-lock.json','utf8')).packages[''].engines.node,'22.x');
const run = (args,cwd=root) => {
  const result=spawnSync(args[0],args.slice(1),{cwd,encoding:'utf8'});
  assert.equal(result.status,0,result.stdout+result.stderr);
};
run(['python3','scripts/prepare_deploy.py','--origin',origin,'--output','dist']);
const routes=['index.html','profile.html','projects.html','journal.html',...fs.readdirSync('site/projects').filter(file=>file.endsWith('.html')).map(file=>'projects/'+file)];
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,16);
const pair=crypto.createHash('sha256');
for(const file of ['interaction-system.css','interaction-system.js'])pair.update(file).update('\0').update(fs.readFileSync('site/'+file)).update('\0');
const pairHash=pair.digest('hex').slice(0,16);
for(const route of routes){
  const html=fs.readFileSync('dist/'+route,'utf8');
  assert.equal((html.match(/rel="canonical"/g)||[]).length,1);
  assert(html.includes(`rel="canonical" href="${origin}/${route==='index.html'?'':route}"`));
  for(const tag of ['property="og:image"','name="twitter:image"']){
    const image=html.match(new RegExp(`<meta ${tag} content="([^"]+)"`))?.[1];
    assert(image?.startsWith(origin+'/assets/'));
    assert(fs.existsSync('dist'+new URL(image).pathname));
  }
  for(const match of html.matchAll(/(?:src|href)="([^"?#]+\.(?:css|js))\?v=([^"#]+)"/g)){
    if(match[1].startsWith('https:'))continue;
    const file=path.resolve('dist',path.dirname(route),match[1]);
    assert.equal(match[2],/interaction-system\.(?:css|js)$/.test(file)?pairHash:sha(file));
  }
}
const sitemap=fs.readFileSync('dist/sitemap.xml','utf8');
assert.equal((sitemap.match(/<loc>/g)||[]).length,routes.length);
assert(!sitemap.includes('preview')&&!sitemap.includes('/labs/')&&!sitemap.includes('/journal/'));
assert(fs.readFileSync('dist/robots.txt','utf8').includes('Sitemap: '+origin+'/sitemap.xml'));
for(const file of ['preview-standalone.html','v9-integrated.html','labs/rift-directors-cut.html','labs/v9-experience.js','projects/README.md','assets/media/captures.json'])assert(!fs.existsSync('dist/'+file));
for(const file of ['404.html','labs/rift-directors-cut.js','labs/vendor/three.module.min.js','labs/vendor/three.core.min.js','assets/Dharaksh_Kataria_Resume.pdf'])assert(fs.existsSync('dist/'+file));
const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
assert.equal(config.outputDirectory,'dist');
assert(!config.rewrites&&!config.routes,'Missing routes retain Vercel static 404 semantics');
const headers=Object.fromEntries(config.headers[0].headers.map(h=>[h.key,h.value]));
assert.equal(headers['Cache-Control'],'public, max-age=0, must-revalidate');
assert.equal(headers['X-Content-Type-Options'],'nosniff');
assert.equal(headers['X-Frame-Options'],'DENY');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'dk-v7-generator-'));
try{
  for(const dir of ['site','scripts','content'])fs.cpSync(path.join(root,dir),path.join(temp,dir),{recursive:true});
  fs.copyFileSync(path.join(root,'QA_REPORT.md'),path.join(temp,'QA_REPORT.md'));
  run(['node','scripts/generate_home.cjs','--check'],temp);
  const before = new Map(routes.map(route => [route, fs.readFileSync(path.join(temp,'site',route),'utf8').split('</head>')[1]]));
  fs.appendFileSync(path.join(temp,'site/guide.js'),'\n// Content version regression probe.\n');
  assert.notEqual(spawnSync(process.execPath,['scripts/generate_home.cjs','--check'],{cwd:temp}).status,0);
  const staging = spawnSync('python3',['scripts/prepare_deploy.py','--origin',origin,'--output','dist'],{cwd:temp,encoding:'utf8'});
  assert.notEqual(staging.status,0,'Staging must reject stale generated content');
  assert(staging.stderr.includes('Generated content is stale'));
  assert(!fs.existsSync(path.join(temp,'dist')),'Rejected staging must not publish output');
  run(['node','scripts/generate_home.cjs'],temp);
  run(['node','scripts/generate_home.cjs','--check'],temp);
  for (const route of routes) {
    assert.equal(fs.readFileSync(path.join(temp,'site',route),'utf8').split('</head>')[1],before.get(route),`Asset regeneration changed the body of ${route}`);
  }
  const html=fs.readFileSync(path.join(temp,'site/index.html'),'utf8');
  assert(html.includes('guide.js?v='+sha(path.join(temp,'site/guide.js'))));
  assert(html.includes('interaction-system.js?v='+pairHash));
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log('PASS 16 canonical/social routes, content hashes, sitemap, robots, curated output, header policy, Node LTS, body invariance and stale-content rejection');
