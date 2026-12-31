/* One build-time SVG vocabulary for documented diagrams, measured charts and decorative marks. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const escape = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const palette = {paper:'#eee8dc',ink:'#292722',copper:'#80512f',muted:'#615b51',rule:'#c5baa6'};
function svg(title, description, width, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description"><title id="title">${escape(title)}</title><desc id="description">${escape(description)}</desc><style>text{font-family:Arial,sans-serif;fill:${palette.ink}}.label{font-size:20px}.small{font-size:16px;fill:${palette.muted}}.heading{font-size:26px;font-weight:600}.line{fill:none;stroke:${palette.copper};stroke-width:2}.node{fill:#f8f4ec;stroke:${palette.copper};stroke-width:1.5}</style><rect width="100%" height="100%" fill="${palette.paper}"/>${body}</svg>\n`;
}
function text(x,y,value,className='label') {
  return `<text x="${x}" y="${y}" class="${className}">${escape(value)}</text>`;
}
function wrap(value, length = 35) {
  const words = value.split(' '), lines = [''];
  for (const word of words) {
    const last = lines.length-1;
    if (lines[last] && (lines[last]+' '+word).length > length) lines.push(word);
    else lines[last] += (lines[last] ? ' ' : '')+word;
  }
  return lines;
}
function nodeBox(node,x,y,width,height) {
  return `<g data-node-id="${node.id}" data-assembly-stage="${node.stage}"><rect class="node" x="${x}" y="${y}" width="${width}" height="${height}" rx="5"/>${wrap(node.name,28).map((line,i)=>text(x+18,y+32+i*25,line)).join('')}${wrap(node.layer,34).map((line,i)=>text(x+18,y+height-38+i*21,line,'small')).join('')}</g>`;
}
function blueprint(project, config) {
  const nodes = config.nodes.map(id => {
    const index=project.systemFlow.nodes.findIndex(node=>node.id===id);
    return {...project.systemFlow.nodes[index],id:`${project.id}-node-${id}`,projectNodeId:id,index};
  });
  for (const node of nodes) if (!node.name || !Array.isArray(node.connects)) throw new Error(`Incomplete component record ${project.id}`);
  const edges = nodes.flatMap(node => node.connects.filter(index => nodes.some(target=>target.index===index) && !project.systemFlow.nodes[index].validation).map(index=>({from:node.id,to:`${project.id}-node-${project.systemFlow.nodes[index].id}`})));
  const pending = new Set(nodes);
  while (pending.size) {
    const ready = [...pending].filter(node=>edges.filter(edge=>edge.to===node.id).every(edge=>!pending.has(nodes.find(source=>source.id===edge.from))));
    if (!ready.length) throw new Error(`Cyclic assembly dependencies ${project.id}`);
    for (const node of ready) {
      node.stage = Math.max(-1,...edges.filter(edge=>edge.to===node.id).map(edge=>nodes.find(source=>source.id===edge.from).stage))+1;
      pending.delete(node);
    }
  }
  const lastApplicationStage = Math.max(...nodes.filter(node=>!node.validation).map(node=>node.stage));
  nodes.filter(node=>node.validation).forEach(node=>node.stage=lastApplicationStage+1);
  const branches = project.systemFlow.layout === 'branches';
  const positions = new Map(nodes.map((node,index)=>[node.id,branches && index>0 ? {x:(840-((nodes.length-1)*260-20))/2+(index-1)*260,y:320,width:240,height:150} : {x:120,y:112+index*156,width:600,height:126}]));
  if (branches) positions.set(nodes[0].id,{x:240,y:112,width:360,height:134});
  if (config.positions) nodes.forEach((node,index) => { const [x,y,width,height]=config.positions[index]; positions.set(node.id,{x,y,width,height}); });
  const height = config.height || (branches ? 540 : 112+nodes.length*156);
  const grid = `<defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="${palette.rule}" stroke-width=".5"/></pattern><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8" fill="${palette.copper}"/></marker></defs><rect width="840" height="${height}" fill="url(#grid)" opacity=".45"/>`;
  const paths = edges.map(edge => {
    const from=positions.get(edge.from), to=positions.get(edge.to);
    const horizontal = from.y === to.y;
    const right = to.x > from.x;
    const x1=horizontal ? from.x+(right?from.width:0) : from.x+from.width/2,y1=horizontal?from.y+from.height/2:from.y+from.height,x2=horizontal?to.x+(right?-8:to.width+8):to.x+to.width/2,y2=horizontal?to.y+to.height/2:to.y-8;
    const route=!config.positions?`M${from.x+from.width/2} ${from.y+from.height}V${(from.y+from.height+to.y)/2}H${to.x+to.width/2}V${to.y-8}`:horizontal?`M${x1} ${y1}H${x2}`:`M${x1} ${y1}V${(y1+y2)/2}H${x2}V${y2}`;
    return `<path class="line" data-flow-from="${edge.from}" data-flow-to="${edge.to}" data-assembly-stage="${nodes.find(node=>node.id===edge.to).stage}" d="${route}" marker-end="url(#arrow)"/>`;
  }).join('');
  const boxes = nodes.map(node => {
    const position=positions.get(node.id);
    return `${node.validation ? `<rect x="${position.x-12}" y="${position.y-10}" width="${position.width+24}" height="${position.height+20}" fill="none" stroke="${palette.muted}" stroke-dasharray="5 5"/>` : ''}${nodeBox(node,position.x,position.y,position.width,position.height)}`;
  }).join('');
  const body = grid+text(36,44,project.id.toUpperCase()+' / DOCUMENTED COMPONENTS','heading')+text(36,76,'Arrows follow recorded relationships. Dashed group = separate validation.','small')+paths+boxes;
  return {nodes,edges,svg:svg(`${project.title} documented component blueprint`,config.scope,840,height,body)};
}
function inlineBlueprint(source, projectId) {
  const prefix = `tg-${projectId}-`;
  return source.replace('<svg ', '<svg class="tg-blueprint" ')
    .replace(/\sid="([^"]+)"/g,(_,id)=>` id="${prefix}${id}"`)
    .replace(/url\(#([^)]+)\)/g,(_,id)=>`url(#${prefix}${id})`)
    .replace(/aria-labelledby="([^"]+)"/,(_,ids)=>`aria-labelledby="${ids.split(' ').map(id=>prefix+id).join(' ')}"`)
    .replace(/<style>([\s\S]*?)<\/style>/,(_,css)=>`<style>${css.replace(/(^|})([^{}]+)\{/g,(_,end,selector)=>`${end}.tg-blueprint ${selector}{`)}</style>`);
}
const identityBodies = {
  srmedu:'<path d="M20 30L64 10L108 30L64 50ZM20 50L64 70L108 50M20 70L64 90L108 70M20 90L64 110L108 90"/>',
  kv:'<rect x="12" y="26" width="104" height="76" rx="5"/><path d="M38 26V102M64 26V102M90 26V102M12 64H116"/><path d="M16 30H34V60H16ZM68 68H86V98H68Z" fill="#80512f"/>',
  projectmatch:'<path d="M28 28L64 64L100 28M28 100L64 64L100 100M28 28V100M100 28V100"/><circle cx="28" cy="28" r="10"/><circle cx="100" cy="28" r="10"/><circle cx="64" cy="64" r="12"/><circle cx="28" cy="100" r="10"/><circle cx="100" cy="100" r="10"/>',
  custodian:'<rect x="16" y="16" width="60" height="82" rx="5"/><path d="M28 42H37L44 30L53 55L60 42H65M28 72H57"/><circle cx="85" cy="80" r="22"/><path d="M101 97L117 115"/>',
  medibridge:'<rect x="12" y="16" width="42" height="34" rx="5"/><rect x="74" y="16" width="42" height="34" rx="5"/><rect x="42" y="80" width="44" height="34" rx="5"/><path d="M33 50V64H95V50M64 64V80M28 33H38M33 28V38M90 33H100M95 28V38M59 97H69M64 92V102"/>',
  metro:'<path d="M12 114L48 14M116 114L80 14M46 114L59 14M82 114L69 14M33 96H95M43 66H85M51 42H77"/><path d="M64 90V58M56 66L64 58L72 66"/>',
  oodp:'<path d="M39 18H28V50L16 64L28 78V110H39M89 18H100V50L112 64L100 78V110H89M48 40H80M48 64H72M48 88H80"/>',
  fairshift:'<path d="M64 18V110M24 110H104M18 38H110M30 38L14 78H46ZM98 38L82 78H114Z"/><circle cx="64" cy="24" r="7"/>'
};
function identity(project) {
  const body=`<g fill="none" stroke="${palette.copper}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${identityBodies[project.id]}</g>`;
  return svg(`${project.title} decorative domain identity`,'Decorative engineering-domain mark. It carries no architecture or measurement claim.',128,128,body);
}
function quantity(row, unit) {
  return row.display+' '+(unit==='tests' && row.value===1 ? 'test' : unit);
}
function chartSVG(title, rows, maximum, unit, description, portrait = false) {
  if (portrait) {
    const titleLines=wrap(title,22), top=42+titleLines.length*30;
    const height=top+48+rows.length*130;
    const body='<style>.label{font-size:24px}.small{font-size:22px}</style>'+titleLines.map((line,index)=>text(24,38+index*30,line,'heading')).join('')+
      text(24,top+10,'0','small')+text(230,top+10,maximum+' '+unit,'small')+
      rows.map((row,index)=>{
        const y=top+54+index*130;
        return `<g data-data-id="${row.id}">${text(24,y,row.label)}<rect x="24" y="${y+20}" width="${312*row.value/maximum}" height="30" fill="${index ? palette.copper : palette.ink}"/>${text(24,y+84,quantity(row,unit),'small')}</g>`;
      }).join('');
    return svg(title,description,360,height,body);
  }
  const height = 118+rows.length*100;
  const body=text(30,42,title,'heading')+text(300,76,'0','small')+text(670,76,maximum+' '+unit,'small')+
    `<path d="M300 90V${height-20}M500 90V${height-20}M700 90V${height-20}" fill="none" stroke="${palette.rule}"/>`+
    rows.map((row,index)=>{
      const y=108+index*100;
      return `<g data-data-id="${row.id}">${text(30,y+28,row.label)}<rect x="300" y="${y}" width="${400*row.value/maximum}" height="38" fill="${index ? palette.copper : palette.ink}"/>${text(300,y+65,quantity(row,unit),'small')}</g>`;
    }).join('');
  return svg(title,description,760,height,body);
}
module.exports = function technicalGraphics(site, projects, evidence, registry) {
  const outputs=[], architecture={}, charts={}, dimensions=new Map();
  function asset(name, html) {
    const file=path.join(site,'assets/graphics',name+'.svg');
    outputs.push({file,original:fs.existsSync(file)?fs.readFileSync(file,'utf8'):'',html});
    const url=`assets/graphics/${name}.svg`;
    const size=html.match(/<svg[^>]* width="(\d+)" height="(\d+)"/);
    dimensions.set(url,{width:Number(size[1]),height:Number(size[2])});
    return url;
  }
  function mark(project) {
    const file=asset(`${project.id}-identity`,identity(project));
    return `<div class="tg-heading"><img class="tg-identity" src="../${file}" width="64" height="64" alt=""><p>DOMAIN IDENTITY <span>Decorative engineering motif</span></p></div>`;
  }
  function inspect(file,title,equivalent) {
    return `<div class="tg-actions"><a class="tg-original" data-technical-src="../${file}" data-technical-title="${escape(title)}" data-technical-text="#${equivalent}" href="../${file}" target="_blank" rel="noopener">Open original SVG</a><a href="#${equivalent}">Text and data equivalent</a></div>`;
  }
  function picture(file,title,mobileFile) {
    const size=dimensions.get(file), mobile=dimensions.get(mobileFile);
    const image=`<img src="../${file}" width="${size.width}" height="${size.height}" alt="${escape(title)}. Complete textual equivalent follows." loading="lazy">`;
    return `<div class="tg-scroll" tabindex="0" role="region" aria-label="${mobileFile?'':'Scrollable '}${escape(title)}">${mobileFile?`<picture><source media="(max-width:640px)" width="${mobile.width}" height="${mobile.height}" srcset="../${mobileFile}">${image}</picture>`:image}</div>`;
  }
  for (const project of projects) {
    if (!registry[project.id]) continue;
    const config=registry[project.id], entry=evidence.find(item=>item.id===project.id);
    const identityMarkup=mark(project);
    entry.graphics={identity:{file:`assets/graphics/${project.id}-identity.svg`,kind:'conceptual-illustration'},blueprint:null,charts:[],deferred:config.deferred || null};
    if (config.deferred) {
      architecture[project.id]={identityMarkup,deferred:config.deferred};
      continue;
    }
    const drawing=blueprint(project,config);
    const sourceDescription=[config.scope,...(config.sources || []).map(source=>source.href),...(config.evidenceRefs || []).map(id=>entry.records.find(record=>record.id===id)?.source?.href)].filter(Boolean).join(' ');
    const file=asset(`${project.id}-blueprint`,drawing.svg.replace(/<desc id="description">[\s\S]*?<\/desc>/,()=>`<desc id="description">${escape(sourceDescription)}</desc>`));
    const refs=[...(config.evidenceRefs || []),...entry.records.filter(record=>record.id.includes('-architecture-source-')).map(record=>record.id)];
    for (const id of refs) if (!entry.records.some(record=>record.id===id)) throw new Error(`Missing blueprint evidence ${id}`);
    entry.graphics.blueprint={file,kind:'conceptual-illustration',scope:config.scope,evidenceRefs:refs,nodes:drawing.nodes.map(({id,index,projectNodeId,stage})=>({id,projectNodeIndex:index,projectNodeId,assemblyStage:stage})),edges:drawing.edges};
    const equivalent='cp-architecture-text';
    const motionControls='<div class="tg-motion-controls" role="group" aria-label="Optional diagram motion" hidden><button type="button" data-assembly-replay>Replay assembly</button><button type="button" data-flow-toggle>Play explanatory flow</button><button type="button" data-flow-replay>Replay flow</button><p class="tg-motion-status" role="status"></p></div>';
    const diagram=`<div class="tg-scroll" tabindex="0" role="region" aria-label="Scrollable ${escape(project.title)} component blueprint">${inlineBlueprint(drawing.svg,project.id)}</div>`;
    architecture[project.id]={html:`<figure class="cp-architecture-figure tg-figure" id="cp-architecture-flow">${identityMarkup}${motionControls}${diagram}<figcaption>Documentation-derived component model. ${escape(config.scope)}</figcaption><p class="tg-flow-caption">Explanatory signals follow documented relationships. The diagram is a source-based illustration. Live production traffic is unobserved.</p>${inspect(file,project.title+' component blueprint',equivalent)}<ol class="cp-architecture tg-equivalent" id="${equivalent}">${drawing.nodes.map(node=>`<li data-node-ref="${node.id}"><strong>${escape(node.name)}</strong><p>${escape(node.detail)}</p><p class="tg-relationship">${node.validation ? 'Separate validation scope.' : 'Recorded connections · '+(drawing.edges.filter(edge=>edge.from===node.id).map(edge=>drawing.nodes.find(target=>target.id===edge.to).name).join(' · ') || 'No additional connection asserted.')}</p></li>`).join('')}</ol><p class="tg-sources">${['custodian','medibridge'].includes(project.id) ? (config.sources || []).map(source=>`<a href="${escape(source.href)}" target="_blank" rel="noopener noreferrer">${escape(source.label)} ↗</a>`).join(' · ') : 'Sources'}</p></figure>`};
    const measurement=entry.records.find(record=>record.metrics);
    let definitions=[];
    if (project.id==='kv') definitions=measurement.metrics.map(metric=>({id:metric.id,title:metric.id==='retained-kv-memory'?'Mean retained KV memory':'Phase 4 held-out accuracy',unit:metric.comparison.unit,definition:metric.definition,maximum:metric.comparison.unit==='%'?100:metric.comparison.baseline,
      rows:[{id:'baseline',label:'Full-cache baseline',value:metric.comparison.baseline},{id:'compressed',label:'Compressed retention',value:metric.comparison.compressed}].map(row=>({...row,display:row.value.toFixed(metric.comparison.unit==='%'?1:2)})),
      note:metric.id==='retained-kv-memory' ? 'Retained-cache size is distinct from peak process memory.' : `${(metric.comparison.compressed-metric.comparison.baseline).toFixed(1)} percentage-point change. Both policies: 17/20 correct; 80 runs across four policies.`}));
    if (project.id==='fairshift') {
      const metric=measurement.metrics.find(metric=>metric.id==='app-sql-tests');
      const passed=Number(metric.value.match(/(\d+) passed/)?.[1]), skipped=Number(metric.value.match(/(\d+) skipped/)?.[1]), failed=Number(measurement.conditions.match(/(\d+) failed/)?.[1]);
      if (![passed,skipped,failed].every(Number.isFinite)) throw new Error('Incomplete focused test counts');
      const total=passed+skipped+failed;
      definitions=[{id:metric.id,title:'Focused local app / SQL validation',unit:'tests',maximum:total,definition:metric.definition,note:`Denominator · ${total} tests including SQL subtests. Source-reported local validation.`,rows:[{id:'passed',label:'Passed',value:passed,display:String(passed)},{id:'skipped',label:'Skipped',value:skipped,display:String(skipped)},{id:'failed',label:'Failed',value:failed,display:String(failed)}]}];
    }
    if (definitions.length) {
      const figures=definitions.map(definition=>{
        const description=[definition.definition,measurement.conditions,measurement.period,measurement.limitation,measurement.source.href].join(' ');
        const chartFile=asset(`${project.id}-${definition.id}`,chartSVG(definition.title,definition.rows,definition.maximum,definition.unit,description));
        const mobileFile=asset(`${project.id}-${definition.id}-portrait`,chartSVG(definition.title,definition.rows,definition.maximum,definition.unit,description,true));
        const equivalent=`cp-data-${definition.id}`;
        entry.graphics.charts.push({id:definition.id,file:chartFile,mobileFile,evidenceRefs:[measurement.id],unit:definition.unit,rows:definition.rows.map(({id,value})=>({id,value}))});
        return `<figure class="tg-chart" data-chart-metric="${definition.id}">${picture(chartFile,definition.title,mobileFile)}<figcaption>${escape(definition.title)} · ${escape(definition.definition)}</figcaption>${inspect(chartFile,definition.title,equivalent)}<table id="${equivalent}"><caption>${escape(definition.title)} · source-reported data</caption><thead><tr><th scope="col">Condition</th><th scope="col">${escape(definition.unit)}</th></tr></thead><tbody>${definition.rows.map(row=>`<tr><th scope="row">${escape(row.label)}</th><td data-chart-value="${row.id}">${escape(quantity(row,definition.unit))}</td></tr>`).join('')}</tbody></table><p class="cp-benchmark-note">${escape(definition.note)}</p></figure>`;
      }).join('');
      charts[project.id]=`<section class="cp-benchmark tg-figure" id="cp-research-charts" aria-labelledby="cpChartTitle"><h3 id="cpChartTitle">${project.id==='kv'?'Explore the retained-memory trade-off':'Read the focused validation record'}</h3><p>${escape(measurement.conditions)}</p>${project.id==='kv'?'<div class="cp-benchmark-modes" role="group" aria-label="Choose benchmark metric" hidden><button class="cp-benchmark-mode" type="button" data-select-chart="retained-kv-memory">Retained KV (MiB)</button><button class="cp-benchmark-mode" type="button" data-select-chart="all-facts-recall">Accuracy (%)</button></div>':''}${figures}<p>${escape(measurement.period)}</p><p>${escape(measurement.limitation)}</p><p>Source-reported result. Independent reproduction by this portfolio is unrecorded.</p><a class="tg-source" href="#evidence-${measurement.id}">Measurement source, definitions and limitations</a></section>`;
    }
  }
  return {outputs,architecture,charts};
};
