'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const escape = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
module.exports = function walkthroughs(site, captures, evidence, records) {
  const outputs = {};
  for (const [id, walkthrough] of Object.entries(records)) {
    const project = evidence.find(project=>project.id===id);
    if (!project) throw new Error(`Unknown walkthrough project ${id}`);
    const images=(captures[id] || []).filter(item=>item.type==='image' && item.approved===true && item.privacyReviewed===true);
    const stepIds=new Set(), mediaFiles=new Set();
    function references(refs) {
      return [...new Set(refs)].map(ref=>{
        const source=project.records.find(record=>record.id===ref);
        if (!source) throw new Error(`Missing walkthrough source ${ref}`);
        if (!source.file && !source.id.includes('-capture-') && id !== 'oodp') return `<a href="#evidence-${ref}">${escape(source.source?.label || source.kind)}</a>`;
        return '';
      }).filter(Boolean).join(' · ');
    }
    function sourceParagraph(refs) {
      const links = references(refs);
      return links ? `<p class="cp-walk-sources">${links}</p>` : '';
    }
    const steps=walkthrough.steps.map(step=>{
      const media=images.find(item=>item.file===step.media);
      if (!media || media.sha256!==step.reviewedSha256 || crypto.createHash('sha256').update(fs.readFileSync(path.join(site,'assets/media',step.media))).digest('hex')!==step.reviewedSha256) throw new Error(`Walkthrough capture needs review ${id}/${step.media}`);
      if (!/^[a-z][a-z0-9-]*$/.test(step.id) || stepIds.has(step.id) || mediaFiles.has(step.media)) throw new Error(`Duplicate walkthrough step ${id}`);
      stepIds.add(step.id);mediaFiles.add(step.media);
      const annotationIds=new Set();
      for (const annotation of step.annotations) {
        if (!/^[a-z][a-z0-9-]*$/.test(annotation.id) || annotationIds.has(annotation.id) || ![annotation.x,annotation.y].every(value=>Number.isFinite(value)&&value>=0&&value<=1)) throw new Error(`Invalid annotation ${id}/${annotation.id}`);
        annotationIds.add(annotation.id);
      }
      return {...step,captureId:`cp-capture-${step.media.replace(/\.[^.]+$/,'')}`,mediaEvidenceRef:`${id}-${step.media.replace(/\.[^.]+$/,'')}`};
    });
    project.walkthrough={scope:walkthrough.scope,limitation:walkthrough.limitation,steps};
    const timeline=`<details class="cp-walkthrough" id="cp-walkthrough"><summary>Recorded interface walkthrough <span>${steps.length} frames</span></summary><p>${escape(walkthrough.scope)}</p><p>${escape(walkthrough.limitation)}</p><div class="cp-walk-controls" hidden><button type="button" data-walk-previous>Previous step</button><p class="cp-walk-progress" role="status"></p><button type="button" data-walk-next>Next step</button><button type="button" data-walk-reset>Show all recorded frames</button></div><ol class="cp-walk-steps">${steps.map((step,index)=>`<li><a href="#${step.captureId}" data-walk-step="${index}">${escape(step.action)}</a><p>${escape(step.explanation)}</p>${sourceParagraph([step.mediaEvidenceRef,...step.evidenceRefs])}</li>`).join('')}</ol></details>`;
    const gallery=`<div class="cp-gallery">${images.map(media=>{
      const step=steps.find(step=>step.media===media.file);
      const captureId=step?.captureId || `cp-capture-${media.file.replace(/\.[^.]+$/,'')}`;
      const notesId=captureId+'-annotations';
      const points=step ? `<div class="cp-hotspot-layer" hidden>${step.annotations.map((annotation,index)=>`<button class="cp-hotspot" type="button" tabindex="-1" data-hotspot="${index}" data-source-x="${annotation.x}" data-source-y="${annotation.y}" aria-label="${index+1}. ${escape(annotation.label)}" aria-pressed="false" aria-controls="${captureId}-${annotation.id}"><span aria-hidden="true">${index+1}</span></button>`).join('')}</div>` : '';
      const notes=step ? `<button class="cp-hotspot-toggle" type="button" aria-pressed="false" aria-controls="${captureId}-points" hidden>Show technical hotspots</button><p class="cp-hotspot-status" role="status"></p><details class="cp-capture-notes" id="${notesId}"><summary>Technical annotations <span>${step.annotations.length}</span></summary><ol>${step.annotations.map(annotation=>`<li id="${captureId}-${annotation.id}" data-annotation-note><strong>${escape(annotation.label)}</strong><p>${escape(annotation.explanation)}</p>${sourceParagraph([step.mediaEvidenceRef,...annotation.evidenceRefs])}</li>`).join('')}</ol></details>` : '';
      return `<figure class="cp-capture" id="${captureId}" data-media-file="${media.file}"><div class="cp-annotated-frame"><a class="cp-gallery-open" href="../assets/media/${media.file}" target="_blank" rel="noopener" aria-label="Open screenshot. ${escape(media.alt)}"><img src="../assets/media/${media.file}" alt="${escape(media.alt)}" width="${media.width}" height="${media.height}" loading="lazy" decoding="async"><span class="cp-enlarge-label">ENLARGE ↗</span></a>${points.replace('<div class="cp-hotspot-layer"',`<div id="${captureId}-points" class="cp-hotspot-layer"`)}</div><figcaption><p class="cp-capture-caption">${escape(media.caption || media.alt)}</p><p class="cp-capture-provenance">Captured ${escape(media.captured || 'date unrecorded')} · <a href="${escape(media.source)}" target="_blank" rel="noopener noreferrer">Public source</a></p></figcaption>${notes}</figure>`;
    }).join('')}</div>`;
    const json=JSON.stringify(project.walkthrough).replace(/</g,'\\u003c');
    outputs[id]=`<!-- GENERATED WALKTHROUGH START -->\n${timeline}${gallery}<script type="application/json" id="cp-walkthrough-data">${json}</script>\n<!-- GENERATED WALKTHROUGH END -->`;
  }
  return outputs;
};
