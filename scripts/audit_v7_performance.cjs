'use strict';
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const {chromium}=require('playwright');
const folder='test-results/v7/lighthouse';
fs.mkdirSync(folder,{recursive:true});
const runs=[
  ['production','https://dharaksh-kataria-site.vercel.app'],
  ['local-before','http://127.0.0.1:4176'],
  ['local-after','http://127.0.0.1:4175']
];
const metrics=fs.existsSync(folder+'/summary.json')?JSON.parse(fs.readFileSync(folder+'/summary.json','utf8')):[];
for(const [label,origin]of runs){
  if(process.env.V7_PERF_LABEL&&!process.env.V7_PERF_LABEL.split(',').includes(label))continue;
  const samples=label==='local-before'?[['home-mobile','/','mobile'],['home-desktop','/','desktop']]:[
    ['home-mobile','/','mobile'],['home-desktop','/','desktop'],['profile','/profile.html','mobile'],['directory','/projects.html','mobile'],['journal','/journal.html','mobile'],['case-kv','/projects/kv.html','mobile']
  ];
  for(const [name,route,form]of samples){
    if(process.env.V7_PERF_NAME&&!process.env.V7_PERF_NAME.split(',').includes(name))continue;
    const prior=metrics.findIndex(metric=>metric.label===label&&metric.name===name);
    if(prior!==-1)metrics.splice(prior,1);
    const output=`${folder}/${label}-${name}`;
    const args=['--yes','--package','lighthouse@13.6.0','lighthouse',origin+route,'--quiet','--output=json','--output=html','--output-path='+output,'--chrome-flags=--headless=new --no-sandbox'];
    if(form==='desktop')args.push('--preset=desktop');
    const result=spawnSync('npx',args,{env:{...process.env,CHROME_PATH:chromium.executablePath()},encoding:'utf8',timeout:180000});
    if(result.status!==0){metrics.push({label,name,error:result.stderr||result.error?.message});}
    else{
      const report=JSON.parse(fs.readFileSync(output+'.report.json','utf8'));
      const values=Object.fromEntries(['first-contentful-paint','largest-contentful-paint','speed-index','total-blocking-time','cumulative-layout-shift','interactive','total-byte-weight','mainthread-work-breakdown','bootup-time'].map(id=>[id,report.audits[id]?.numericValue]));
      metrics.push({label,name,url:report.finalDisplayedUrl,lighthouseVersion:report.lighthouseVersion,scores:Object.fromEntries(Object.entries(report.categories).map(([id,c])=>[id,c.score])),values,warnings:report.runWarnings});
    }
    fs.writeFileSync(folder+'/summary.json',JSON.stringify(metrics,null,2));
    console.log(JSON.stringify(metrics.at(-1)));
  }
}
