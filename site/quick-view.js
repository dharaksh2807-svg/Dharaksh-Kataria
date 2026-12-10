/* Shared Quick View template renderer. Derives every record from window.PORTFOLIO. */
(function (root) {
  'use strict';

  const escape = str =>
    String(str ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));

  const external = url => (url && /^https:\/\//.test(url) ? url : null);

  function safeHref(url) {
    if (!url || typeof url !== 'string') return null;
    if (/^https:\/\//.test(url) || /^mailto:/.test(url) || url.startsWith('#')) return url;
    if (/^(?:assets|projects)\/[a-zA-Z0-9._/#-]+$/.test(url) || url === 'profile.html' || url === 'projects.html') return url;
    return null;
  }

  function safeCertificateHref(evidence) {
    if (!evidence?.url) return null;
    const ext = external(evidence.url);
    if (ext) return ext;
    if (evidence.type === 'certificate' && /^assets\/evidence\/certificates\/[a-z0-9-]+\.pdf$/.test(evidence.url)) {
      return evidence.url;
    }
    return null;
  }

  function directoryGroup(project) {
    const status = String(project.status || '');
    const domain = `${(project.categories || []).join(' ')} ${project.kind || ''}`;
    if (project.category === 'research' || /research|rag/i.test(`${status} ${domain}`)) return 'research';
    if (/live product|live demo|documented deployment/i.test(status)) return 'product';
    return 'prototype';
  }

  function projectDisplayTitle(project, recruiterStories) {
    return recruiterStories.find(story => story.id === project.id)?.title || project.title || project.name;
  }

  function matchProjectsForTools(tools, allProjects, fallbackId) {
    const normalized = value => String(value || '').toLowerCase();
    const tokens = tools.flatMap(tool =>
      normalized(tool)
        .split(/[\/,&·]+/)
        .map(part => part.trim())
        .filter(Boolean)
    );
    const matched = allProjects.filter(project => {
      const haystack = [
        ...(project.technologies || []),
        project.stack || '',
        ...(project.categories || []),
        project.kind || '',
        ...(project.features || []),
        project.architecture || '',
        project.solution || ''
      ]
        .join(' ')
        .toLowerCase();
      return tokens.some(token => {
        if (token.length <= 2) {
          const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(haystack);
        }
        return haystack.includes(token);
      });
    });
    if (!matched.length && fallbackId) {
      const fallback = allProjects.find(project => project.id === fallbackId);
      if (fallback) matched.push(fallback);
    }
    return matched.slice(0, 4);
  }

  function renderFeaturedProjects(data, render) {
    const stories = Array.isArray(data.recruiterStories) ? data.recruiterStories : [];
    const projects = Array.isArray(data.projects) ? data.projects : [];
    return stories
      .map(story => {
        const project = projects.find(item => item.id === story.id);
        if (!project) return '';
        const title = story.title || project.title;
        const live = external(project.link || project.live);
        const source = external(project.source);
        const same = live && live === source;
        const liveLabel = project.category === 'research' ? 'Research report' : 'Live website';
        const showExtraNote = Boolean(project.note) && (!project.impact || project.impact.limitation !== project.note);
        return `
          <article class="quick-view-project" data-qv-project="${escape(project.id)}">
            <div class="quick-view-project-meta">
              <span>${escape((project.categories || []).join(' / '))} · ${escape(project.year)}</span>
              <span class="qv-status-badge">${escape(project.status)}</span>
            </div>
            <h4><a href="${escape(render.detailUrl(project))}">${escape(title)}</a></h4>
            <p class="quick-view-role">${escape(project.role)}</p>
            <dl class="qv-project-brief">
              <div><dt>Problem</dt><dd>${escape(project.problem)}</dd></div>
              <div><dt>Solution</dt><dd>${escape(project.solution)}</dd></div>
              <div><dt>Contribution</dt><dd>${escape(story.value)}</dd></div>
            </dl>
            <ul class="quick-view-tech" aria-label="${escape(title)} technologies">
              ${(project.technologies || []).map(technology => `<li>${escape(technology)}</li>`).join('')}
            </ul>
            ${render.impactSnapshot(project, true)}
            ${showExtraNote ? `<p class="quick-view-note">${escape(project.note)}</p>` : ''}
            <div class="qv-project-actions">
              <a class="quick-view-case" href="${escape(render.detailUrl(project))}#cp-chapter-cp-results" aria-label="Read case study — ${escape(title)}">Read case study</a>
              ${live ? `<a class="qv-project-ext" href="${escape(live)}" target="_blank" rel="noopener noreferrer">${escape(liveLabel)} <span aria-hidden="true">↗</span></a>` : ''}
              ${source && !same ? `<a class="qv-project-ext" href="${escape(source)}" target="_blank" rel="noopener noreferrer">GitHub source <span aria-hidden="true">↗</span></a>` : ''}
            </div>
          </article>`;
      })
      .join('');
  }

  function renderDirectory(data, render) {
    const allProjects = [...(data.projects || []), ...(data.archive || [])];
    const stories = Array.isArray(data.recruiterStories) ? data.recruiterStories : [];
    const featuredIds = new Set(stories.map(story => story.id));
    const counts = { all: allProjects.length, product: 0, research: 0, prototype: 0 };
    const enriched = allProjects.map((project, index) => {
      const group = directoryGroup(project);
      counts[group]++;
      return { project, group, index };
    });

    const rows = enriched
      .map(({ project, group, index }) => {
        const title = projectDisplayTitle(project, stories);
        const num = project.num && project.num !== 'ARCHIVE' ? project.num : String(index + 1).padStart(2, '0');
        const live = external(project.link || project.live);
        const source = external(project.source);
        const same = live && live === source;
        const summary = project.short || project.lead || '';
        const evidenceNote = project.impact
          ? `${project.impact.label}${project.impact.limitation ? ` — ${project.impact.limitation}` : ''}`
          : project.note || project.proof || '';
        const liveLabel = project.category === 'research' || /research/i.test(project.status) ? 'Research' : 'Live website';
        return `
          <article class="qv-dir-item" data-qv-project="${escape(project.id)}" data-qv-group="${escape(group)}">
            <div class="qv-dir-top">
              <span class="qv-dir-num">${escape(num)}</span>
              <span class="qv-dir-status">${escape(project.status)}</span>
              ${featuredIds.has(project.id) ? '<span class="qv-dir-featured">Featured</span>' : ''}
            </div>
            <h4><a href="${escape(render.detailUrl(project))}">${escape(title)}</a></h4>
            <p class="qv-dir-meta">${escape((project.categories || [project.kind]).filter(Boolean).join(' · '))} · ${escape(project.role)}</p>
            <p class="qv-dir-summary">${escape(summary)}</p>
            <ul class="qv-dir-tech" aria-label="${escape(title)} stack">
              ${(project.technologies || []).map(tech => `<li>${escape(tech)}</li>`).join('')}
            </ul>
            ${evidenceNote ? `<p class="qv-dir-evidence">${escape(evidenceNote)}</p>` : ''}
            <div class="qv-dir-links">
              <a class="qv-dir-case" href="${escape(render.detailUrl(project))}">Case study <span aria-hidden="true">↗</span></a>
              ${live ? `<a href="${escape(live)}" target="_blank" rel="noopener noreferrer">${escape(liveLabel)} <span aria-hidden="true">↗</span></a>` : ''}
              ${source && !same ? `<a href="${escape(source)}" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>` : ''}
              ${!live && !source ? '<span class="qv-unlinked-note">Private development — no public demo or repository</span>' : ''}
            </div>
          </article>`;
      })
      .join('');

    return `
      <details class="qv-disclosure" id="qvSectionDirectory">
        <summary>
          <span class="qv-disclosure-heading">
            <span class="qv-section-kicker">02 / COMPLETE PROJECT DIRECTORY</span>
            <strong>All ${allProjects.length} documented projects</strong>
          </span>
          <span class="qv-disclosure-meta">${allProjects.length} records</span>
        </summary>
        <div class="qv-disclosure-body">
          <div class="qv-dir-toolbar">
            <div class="qv-dir-filters" role="group" aria-label="Filter project directory">
              <button type="button" class="qv-filter-btn is-active" data-qv-filter="all" aria-pressed="true">All (${counts.all})</button>
              <button type="button" class="qv-filter-btn" data-qv-filter="product" aria-pressed="false">Products &amp; Apps (${counts.product})</button>
              <button type="button" class="qv-filter-btn" data-qv-filter="research" aria-pressed="false">AI &amp; Research (${counts.research})</button>
              <button type="button" class="qv-filter-btn" data-qv-filter="prototype" aria-pressed="false">Prototypes &amp; 3D (${counts.prototype})</button>
            </div>
            <p class="qv-dir-count" id="qvDirCount" aria-live="polite">Showing ${counts.all} of ${counts.all} documented records</p>
          </div>
          <div class="qv-dir-list" id="qvDirectoryList">${rows}</div>
        </div>
      </details>`;
  }

  function renderSkills(data, render) {
    const allProjects = [...(data.projects || []), ...(data.archive || [])];
    const stories = Array.isArray(data.recruiterStories) ? data.recruiterStories : [];
    const capabilities = Array.isArray(data.capabilities) ? data.capabilities : [];
    const languages = Array.isArray(data.profileMeta?.languages) ? data.profileMeta.languages : [];

    const groups = capabilities.map(cap => ({
      label: cap.label,
      summary: cap.summary,
      tools: cap.tools || [],
      projects: matchProjectsForTools(cap.tools || [], allProjects, cap.project)
    }));

    const coveredTools = new Set(
      capabilities.flatMap(cap => (cap.tools || []).map(tool => String(tool).toLowerCase()))
    );
    const projectExtraTools = allProjects
      .flatMap(project => project.technologies || [])
      .filter(tech => !coveredTools.has(String(tech).toLowerCase()));

    if (languages.length || projectExtraTools.length) {
      const mergedTools = [...new Set([...languages, ...projectExtraTools])];
      groups.push({
        label: 'LANGUAGES & DOCUMENTED PLATFORMS',
        summary: 'Languages and tooling documented across case studies, supporting builds and the résumé.',
        tools: mergedTools,
        projects: matchProjectsForTools(mergedTools, allProjects, 'srmedu')
      });
    }

    const cards = groups
      .map(group => `
        <article class="qv-skill-group">
          <h4>${escape(group.label)}</h4>
          <p>${escape(group.summary)}</p>
          <ul class="qv-skill-tools" aria-label="${escape(group.label)} technologies">
            ${group.tools.map(tool => `<li>${escape(tool)}</li>`).join('')}
          </ul>
          <div class="qv-skill-evidence">
            <span>Applied in</span>
            <ul>
              ${group.projects
                .map(project => `<li><a href="${escape(render.detailUrl(project))}">${escape(projectDisplayTitle(project, stories))}</a></li>`)
                .join('')}
            </ul>
          </div>
        </article>`)
      .join('');

    return `
      <details class="qv-disclosure" id="qvSectionSkills">
        <summary>
          <span class="qv-disclosure-heading">
            <span class="qv-section-kicker">03 / TECHNICAL SKILLS</span>
            <strong>Capabilities &amp; documented technologies</strong>
          </span>
          <span class="qv-disclosure-meta">${groups.length} areas</span>
        </summary>
        <div class="qv-disclosure-body">
          <p class="qv-disclosure-note">Skills are grouped by discipline and linked directly to canonical project evidence without synthetic proficiency scores.</p>
          <div class="qv-skills-grid">${cards}</div>
        </div>
      </details>`;
  }

  function renderCredentials(data) {
    const credentials = Array.isArray(data.credentials) ? data.credentials : [];
    const cards = credentials
      .map(cred => {
        const issuerUrl = external(cred.url);
        const certUrl = safeCertificateHref(cred.evidence);
        const status = cred.evidence?.type === 'certificate' ? 'Certificate PDF' : issuerUrl ? 'Issuer verification' : 'Evidence pending';
        return `
          <article class="qv-record-card">
            <div class="qv-record-meta">
              <span>${escape(cred.code || '')} · ${escape(cred.issuer)}</span>
              <span class="qv-record-status">${escape(status)}</span>
            </div>
            <h4>${escape(cred.name)}</h4>
            ${cred.recipient ? `<p class="qv-record-detail">Issued to ${escape(cred.recipient)}</p>` : ''}
            <p class="qv-record-date">${escape(cred.date || 'Completion date not recorded')}</p>
            ${cred.recordNote ? `<p class="qv-record-note">${escape(cred.recordNote)}</p>` : ''}
            <div class="qv-record-links">
              ${certUrl ? `<a href="${escape(certUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(`${cred.evidence.label || 'View certificate'} — ${cred.name} (PDF, opens in a new tab)`) }">${escape(cred.evidence.label || 'View certificate')} (PDF) <span aria-hidden="true">↗</span></a>` : ''}
              ${issuerUrl ? `<a href="${escape(issuerUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(`Open issuer verification — ${cred.name}`)}">Verify with issuer <span aria-hidden="true">↗</span></a>` : ''}
              ${!certUrl && !issuerUrl ? '<span class="qv-unlinked-note">Verification link unavailable</span>' : ''}
            </div>
          </article>`;
      })
      .join('');

    return `
      <details class="qv-disclosure" id="qvSectionCredentials">
        <summary>
          <span class="qv-disclosure-heading">
            <span class="qv-section-kicker">CREDENTIALS</span>
            <strong>Course &amp; training certificates</strong>
          </span>
          <span class="qv-disclosure-meta">${credentials.length} records</span>
        </summary>
        <div class="qv-disclosure-body">
          <div class="qv-records-list">${cards}</div>
        </div>
      </details>`;
  }

  function renderHackathons(data) {
    const hackathons = Array.isArray(data.hackathons) ? data.hackathons : [];
    const cards = hackathons
      .map((item, index) => {
        const evidenceUrl = safeCertificateHref(item.evidence) || external(item.evidence?.url);
        const isPdf = Boolean(evidenceUrl && /\.pdf$/i.test(evidenceUrl));
        return `
          <article class="qv-record-card">
            <div class="qv-record-meta">
              <span>ENTRY ${escape(item.num || String(index + 1).padStart(2, '0'))}</span>
              <span class="qv-record-status">${escape(item.status)}</span>
            </div>
            <h4>${escape(item.name)}</h4>
            <p class="qv-record-detail">${escape(item.detail)}</p>
            ${item.date ? `<p class="qv-record-date">${escape(item.date)}${item.recipient ? ` · ${escape(item.recipient)}` : ''}</p>` : ''}
            ${item.recordNote ? `<p class="qv-record-note">${escape(item.recordNote)}</p>` : ''}
            <div class="qv-record-links">
              ${evidenceUrl ? `<a href="${escape(evidenceUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(`${item.evidence?.label || 'View evidence'} — ${item.name}${isPdf ? ' (PDF, opens in a new tab)' : ''}`)}">${escape(item.evidence?.label || 'View evidence')}${isPdf ? ' (PDF)' : ''} <span aria-hidden="true">↗</span></a>` : '<span class="qv-unlinked-note">Participation evidence pending</span>'}
            </div>
          </article>`;
      })
      .join('');

    return `
      <details class="qv-disclosure" id="qvSectionHackathons">
        <summary>
          <span class="qv-disclosure-heading">
            <span class="qv-section-kicker">HACKATHONS &amp; CHALLENGES</span>
            <strong>Participation, submissions &amp; prototypes</strong>
          </span>
          <span class="qv-disclosure-meta">${hackathons.length} records</span>
        </summary>
        <div class="qv-disclosure-body">
          <p class="qv-disclosure-note">Participation records are documented with supplied certificates or repositories. Participation is never presented as winning unless verified by an official award record.</p>
          <div class="qv-records-list">${cards}</div>
        </div>
      </details>`;
  }

  function renderResearch(data) {
    const research = Array.isArray(data.research) ? data.research : [];
    const cards = research
      .map((item, index) => {
        const url = external(item.url);
        return `
          <article class="qv-record-card">
            <div class="qv-record-meta">
              <span>RESEARCH / ${String(index + 1).padStart(2, '0')}</span>
              <span class="qv-record-status">${url ? 'Repository linked' : 'Academic work'}</span>
            </div>
            <h4>${escape(item.name)}</h4>
            <p class="qv-record-detail">${escape(item.detail)}</p>
            <div class="qv-record-links">
              ${url ? `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(`View research repository — ${item.name}`)}">View research repository <span aria-hidden="true">↗</span></a>` : '<span class="qv-unlinked-note">Academic work · no public link</span>'}
            </div>
          </article>`;
      })
      .join('');

    return `
      <details class="qv-disclosure" id="qvSectionResearch">
        <summary>
          <span class="qv-disclosure-heading">
            <span class="qv-section-kicker">RESEARCH &amp; WRITING</span>
            <strong>Academic &amp; applied systems work</strong>
          </span>
          <span class="qv-disclosure-meta">${research.length} records</span>
        </summary>
        <div class="qv-disclosure-body">
          <p class="qv-disclosure-note">Academic and applied systems research. Not presented as peer-reviewed publication.</p>
          <div class="qv-records-list">${cards}</div>
        </div>
      </details>`;
  }

  function renderBackground(data) {
    const education = Array.isArray(data.education) ? data.education : [];
    const experience = Array.isArray(data.experience) ? data.experience : [];
    const eduItems = education
      .map(
        edu => `
        <article class="qv-bg-card">
          <div class="qv-record-meta">
            <span>EDUCATION</span>
            <span>${escape(edu.period)}</span>
          </div>
          <h4>${escape(edu.degree)}</h4>
          <p class="qv-record-detail">${escape(edu.institution)} · Specialization: ${escape(edu.specialization)} · ${escape(edu.location)}</p>
          ${edu.note ? `<p class="qv-record-note">${escape(edu.note)}</p>` : ''}
        </article>`
      )
      .join('');

    const expItems = experience
      .map(item => {
        const href = safeHref(item.evidenceHref);
        return `
          <article class="qv-bg-card">
            <div class="qv-record-meta">
              <span>DOCUMENTED EXPERIENCE</span>
              <span>${escape(item.period)}</span>
            </div>
            <h4>${escape(item.role)}</h4>
            <p class="qv-record-detail">${escape(item.context)}</p>
            <p class="qv-record-note">${escape(item.summary)}</p>
            ${href ? `<div class="qv-record-links"><a href="${escape(href)}"${/^https:\/\//.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escape(item.evidenceLabel || 'View record')} <span aria-hidden="true">↗</span></a></div>` : ''}
          </article>`;
      })
      .join('');

    return `
      <details class="qv-disclosure" id="qvSectionBackground">
        <summary>
          <span class="qv-disclosure-heading">
            <span class="qv-section-kicker">05 / BACKGROUND</span>
            <strong>Education &amp; documented experience</strong>
          </span>
          <span class="qv-disclosure-meta">${escape(data.profileMeta?.degree || 'B.Tech CSE · SRMIST')}</span>
        </summary>
        <div class="qv-disclosure-body">
          <div class="qv-background-grid">${eduItems}${expItems}</div>
        </div>
      </details>`;
  }

  function renderQuickViewBody(data, render, links = {}) {
    const meta = data.profileMeta || {};
    const allProjects = [...(data.projects || []), ...(data.archive || [])];
    const credentials = Array.isArray(data.credentials) ? data.credentials : [];
    const hackathons = Array.isArray(data.hackathons) ? data.hackathons : [];
    const research = Array.isArray(data.research) ? data.research : [];

    const resumeHref = safeHref(links.resumeHref) || 'assets/Dharaksh_Kataria_Resume.pdf';
    const emailHref = safeHref(links.emailHref) || 'mailto:dharaksh2807@gmail.com?subject=Project%20inquiry';
    const emailLabel = links.emailLabel || 'dharaksh2807@gmail.com';
    const aboutLinks = Array.isArray(links.aboutLinks) ? links.aboutLinks : [];
    const socialLinks = Array.isArray(links.socialLinks) ? links.socialLinks : [];

    const aboutLinksHtml = aboutLinks
      .map(link => {
        const href = safeHref(link.href);
        if (!href) return '';
        const isPdf = /\.pdf(?:$|\?)/i.test(href);
        return `<a class="qv-btn qv-btn-secondary" href="${escape(href)}"${isPdf ? ' data-resume-download download' : ''} target="_blank" rel="noopener noreferrer">${escape(link.label)}</a>`;
      })
      .join('');

    const profileCards = [
      ...socialLinks.map(link => {
        const clean = link.label.replace(/\s*↗\s*$/, '').trim();
        const named = { GITHUB: 'GitHub', LINKEDIN: 'LinkedIn', LEETCODE: 'LeetCode', HACKERRANK: 'HackerRank' }[clean.toUpperCase()] || clean;
        return {
          label: named,
          detail: link.detail || link.href.replace(/^https?:\/\/(?:www\.)?/, '').replace(/\/$/, ''),
          href: safeHref(link.href),
          external: /^https:\/\//.test(link.href)
        };
      }),
      {
        label: 'Engineering profile',
        detail: 'Static printable brief (profile.html)',
        href: 'profile.html',
        external: false
      },
      {
        label: 'Email',
        detail: emailLabel,
        href: emailHref,
        external: false
      },
      {
        label: 'Résumé PDF',
        detail: 'Download approved curriculum vitae',
        href: resumeHref,
        download: true,
        external: true
      }
    ]
      .filter(item => Boolean(item.href))
      .map(
        item => `
        <a class="qv-profile-item" href="${escape(item.href)}"${item.download ? ' download' : ''}${item.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>
          <strong>${escape(item.label)} <span aria-hidden="true">↗</span></strong>
          <span>${escape(item.detail)}</span>
        </a>`
      )
      .join('');

    return `
      <div class="qv-hero-band">
        <div class="quick-view-intro-grid">
          <section class="quick-view-intro" aria-labelledby="quickViewTitle">
            <p class="quick-view-kicker">SOFTWARE · SYSTEMS · EXPERIENCE</p>
            <h2 id="quickViewTitle">${meta.titleHtml || 'Dharaksh<br><em>Kataria.</em>'}</h2>
            <p id="quickViewSummary">${escape(meta.positioning || 'Computer Science and Engineering undergraduate at SRM Institute of Science and Technology, specializing in software engineering.')}</p>
            <p class="quick-view-focus">${escape(meta.intro || 'Building across education, full-stack applications, LLM systems and interactive graphics.')}</p>
          </section>
          <aside class="qv-identity-aside" aria-label="Profile overview and portfolio counts">
            <dl class="quick-view-facts">
              <div><dt>Based in</dt><dd>${escape(meta.location || 'Chennai, India')}</dd></div>
              <div><dt>Education</dt><dd>${escape(meta.degree || 'B.Tech CSE · SRMIST')}<br>${escape(meta.duration || '2025 — 2029')}</dd></div>
              <div><dt>Specialization</dt><dd>${escape(meta.specialization || 'Software Engineering')}</dd></div>
              <div><dt>Core focus</dt><dd>${escape(meta.focus || 'Full-stack · Applied AI · 3D')}</dd></div>
            </dl>
            <section class="qv-glance" aria-labelledby="qvGlanceTitle">
              <h3 id="qvGlanceTitle" class="qv-glance-heading">Portfolio at a glance</h3>
              <dl class="qv-glance-grid" id="quickViewGlance">
                <div><dt>Projects</dt><dd data-qv-count="projects">${allProjects.length}</dd></div>
                <div><dt>Credentials</dt><dd data-qv-count="credentials">${credentials.length}</dd></div>
                <div><dt>Hackathons &amp; challenges</dt><dd data-qv-count="hackathons">${hackathons.length}</dd></div>
                <div><dt>Research &amp; writing</dt><dd data-qv-count="research">${research.length}</dd></div>
              </dl>
            </section>
          </aside>
        </div>
        <div class="qv-actions-bar">
          <a class="qv-btn qv-btn-primary" data-resume-preview href="${escape(resumeHref)}">Preview résumé</a>
          <nav class="qv-actions-links" id="quickViewLinks" aria-label="Primary profile and résumé links">${aboutLinksHtml}</nav>
          <a class="quick-view-email qv-btn qv-btn-ghost" id="quickViewEmail" href="${escape(emailHref)}">${escape(emailLabel)}</a>
          <a class="quick-view-profile qv-btn qv-btn-ghost" href="profile.html">Engineering profile ↗</a>
        </div>
      </div>

      <div class="qv-body">
        <section class="quick-view-work qv-section" aria-labelledby="quickViewWorkTitle">
          <div class="qv-section-head">
            <p class="qv-section-kicker">01 / SELECTED ENGINEERING</p>
            <h3 id="quickViewWorkTitle">Featured builds &amp; research</h3>
          </div>
          <div id="quickViewProjects" class="qv-featured-list">
            ${renderFeaturedProjects(data, render)}
          </div>
        </section>

        <section class="qv-disclosures" aria-label="Detailed portfolio records">
          ${renderDirectory(data, render)}
          ${renderSkills(data, render)}
          <div class="qv-records-group" id="qvRecordsAnchor">
            <h3 id="qvRecordsHeading" class="qv-records-heading" tabindex="-1">
              <span class="qv-section-kicker">04 / VERIFIED RECORDS &amp; WRITING</span>
              Credentials, hackathons &amp; research
            </h3>
            ${renderCredentials(data)}
            ${renderHackathons(data)}
            ${renderResearch(data)}
          </div>
          ${renderBackground(data)}
        </section>

        <footer class="qv-profiles-footer" id="quickViewProfiles" aria-labelledby="qvProfilesTitle">
          <div class="qv-section-head">
            <p class="qv-section-kicker">06 / CODING &amp; PROFESSIONAL PROFILES</p>
            <h3 id="qvProfilesTitle">External &amp; evaluation links</h3>
          </div>
          <div class="qv-profiles-grid">
            ${profileCards}
          </div>
        </footer>
      </div>`;
  }

  root.PORTFOLIO_QUICK_VIEW = { renderQuickViewBody };
})(typeof module === 'object' ? module.exports : window);
