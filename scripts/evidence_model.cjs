/* Build-time provenance. Values come from the existing project and media records. */
'use strict';
const kinds = {
  'documented-experiment': 'Documented experiment',
  'repository-fact': 'Repository-backed fact',
  'owner-analytics': 'Owner-reported analytics',
  'project-hosted-result': 'Project-reported hosted result',
  'local-test-result': 'Source-reported local test result',
  'independently-verified': 'Independently verified evidence',
  'conceptual-illustration': 'Conceptual illustration',
  'owner-supplied-capture': 'Owner-supplied capture',
  'reviewed-capture': 'Reviewed interface capture',
  'missing-evidence': 'Missing evidence',
  'known-limitation': 'Known limitation',
  'project-documentation': 'Project documentation'
};
const impactKinds = {
  experimental: 'documented-experiment',
  'documented-scenario': 'project-documentation',
  'repository-structure': 'repository-fact',
  'owner-analytics': 'owner-analytics',
  'repository-audit': 'local-test-result',
  'hosted-verification': 'project-hosted-result'
};
const definitions = {
  'active-users': 'Active-user count as reported in the résumé. The underlying analytics configuration and raw export are unavailable.',
  events: 'Event count as reported in the résumé, for the stated reporting window. Event definitions and raw export are unavailable.',
  'retained-kv-memory': 'Mean retained key/value cache size, full-cache baseline to compressed retention. This is not peak process memory.',
  'all-facts-recall': 'Phase 4 source-reported held-out accuracy: 17/20 distinct cases for both full cache and entity_reserved. The 80 runs include four policies, not 80 independent cases.',
  'prisma-models': 'Number of Prisma model declarations counted in the linked schema revision. This does not measure ranking quality or performance.',
  'configuration-checks': 'Failed captured configuration checks in the hosted synthetic warehouse incident; matched reachability checks passed.',
  'days-of-supply': 'Projected days of usable stock for Facility A / Medicine X in the frozen 6 December 2026 synthetic seed.',
  'redistribution-quantity': 'Eligible units offered by Donor B in the frozen synthetic seed, subject to human approval; no real-world stockout reduction is claimed.',
  'quorum-proposal': 'Observed setting and proposed producer quorum in the published synthetic incident. The recommendation was not applied.',
  'investigation-time': 'Recorded investigation execution time for the single published hosted run.',
  'evaluator-write-status': 'HTTP response recorded when a read-only evaluator attempted a write in the hosted acceptance checks.',
  'app-sql-tests': 'Pass/skip counts reported by the linked focused local application/SQL audit. This is not a production readiness measure.'
};
function metricRecord(metric) {
  const result = {...metric, definition:definitions[metric.id] || null};
  if (['retained-kv-memory','all-facts-recall'].includes(metric.id)) {
    const values = metric.value.match(/\d+(?:\.\d+)?/g)?.map(Number);
    if (values?.length !== 2) throw new Error(`Expected a baseline/compressed pair for ${metric.id}`);
    result.comparison = {baseline:values[0],compressed:values[1],unit:metric.id === 'retained-kv-memory' ? 'MiB' : '%'};
  }
  return result;
}
function revision(href) { return href?.match(/github\.com\/[^/]+\/[^/]+\/blob\/([a-f0-9]{40})\//)?.[1] || null; }
module.exports = function evidenceModel(projects, captures, graphics = {}) {
  return projects.map(project => {
    const records = [];
    const impact = project.impact;
    if (impact) {
      if (!impactKinds[impact.kind]) throw new Error(`Unmapped evidence kind ${impact.kind}`);
      if (impact.metrics.some(metric => !metric.id)) throw new Error(`Missing stable metric ID for ${project.id}`);
      records.push({ id:`${project.id}-impact`, projectId:project.id, kind:impactKinds[impact.kind], label:impact.label,
        source:impact.source, sourceRevision:revision(impact.source.href), period:impact.period,
        conditions:impact.scope, limitation:impact.limitation, verifiedBy:null, verifiedAt:null,
        // Reuse the metric objects, adding definitions only in the generated view.
        metrics:impact.metrics.map(metricRecord),
        section:project.id === 'kv' ? 'cp-experiment' : 'cp-chapter-cp-results' });
    } else {
      const kind = project.evidenceKind || 'project-documentation';
      if (!kinds[kind]) throw new Error(`Unmapped evidence kind ${kind}`);
      records.push({
        id: `${project.id}-documentation`, projectId: project.id, kind,
        source: project.source ? {label:'Project repository',href:project.source} : null,
        sourceRevision: null, period: null,
        conditions: kind === 'documented-experiment' ? project.proof : null,
        limitation: project.note, section: 'cp-implementation'
      });
    }
    records.push({
      id: `${project.id}-concept`, projectId: project.id, kind: 'conceptual-illustration',
      source: null, sourceRevision: null, period: null,
      conditions: 'Original explanatory artwork and simplified component flows. Not screenshots, deployment topology or execution evidence.',
      section: 'cp-architecture-flow'
    });
    records.push({
      id: `${project.id}-limitations`, projectId: project.id, kind: 'known-limitation',
      description: project.note, section: 'cp-limitations'
    });
    for (const [index, source] of (graphics[project.id]?.sources || []).entries()) {
      records.push({id:`${project.id}-architecture-source-${index+1}`,projectId:project.id,
        kind:'project-documentation',source:{label:source.label,href:source.href},
        sourceRevision:revision(source.href),observedAt:source.observedAt || null,
        contentSha256:source.contentSha256 || null,conditions:graphics[project.id].scope,
        section:'cp-architecture-flow'});
    }
    const media = (captures[project.id] || []).filter(item => item.approved === true && item.privacyReviewed === true);
    for (const item of media) {
      records.push({
        id: `${project.id}-${item.file.replace(/\.[^.]+$/,'')}`,
        projectId: project.id, kind: 'reviewed-capture', mediaType: item.type,
        file: `assets/media/${item.file}`, description: item.caption || item.alt,
        source: item.source ? {label:'Recorded public source',href:item.source} : null,
        sourceRevision: null, capturedAt: item.captured, sha256: item.sha256,
        review: {approved:item.approved,privacyReviewed:item.privacyReviewed},
        section: 'cp-chapter-cp-media'
      });
    }
    if (project.preview && !media.some(item => `assets/media/${item.file}` === project.preview.src)) {
      records.push({
        id: `${project.id}-owner-preview`, projectId: project.id,
        kind: 'owner-supplied-capture', mediaType: 'image', file: project.preview.src,
        description: project.preview.alt, period: project.preview.label,
        source: null, sourceRevision: null, capturedAt: null, sha256: null,
        section: 'cp-chapter-cp-media'
      });
    }
    records.push({
      id: `${project.id}-missing`, projectId: project.id, kind: 'missing-evidence',
      description: media.length
        ? 'Capture coverage is limited to the registered views. Unrecorded or authenticated workflows require approved owner evidence.'
        : 'No approved interface capture is registered for this project. Technical descriptions and conceptual artwork are not execution evidence.',
      section: 'cp-chapter-cp-media'
    });
    return {
      id: project.id, route: `projects/${project.id}.html`,
      summary: project.proof, limitation: project.note, records
    };
  });
};
module.exports.kinds = kinds;
