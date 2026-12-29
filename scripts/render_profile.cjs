/* Build-only editorial view of the same Quick View and project records. */
'use strict';
module.exports = function profile(data, homepage, render) {
  const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  function existing(pattern, label) {
    const match = homepage.match(pattern);
    if (!match) throw new Error(`Missing homepage source ${label}`);
    return match[1];
  }
  const heading = existing(/<h2 id="quickViewTitle">([\s\S]*?)<\/h2>/, 'name');
  const summary = existing(/<p id="quickViewSummary">([\s\S]*?)<\/p>/, 'positioning');
  const focus = existing(/<p class="quick-view-focus">([\s\S]*?)<\/p>/, 'focus');
  const facts = existing(/<dl class="quick-view-facts">([\s\S]*?)<\/dl>/, 'facts');
  const links = existing(/<div class="about-actions">([\s\S]*?)<\/div>/, 'professional links')
    .replace(/ class="[^"]*"/g, '').replace(/<span>↗<\/span>/g, '')
    .replace(/href="([^"]+\.pdf)"/, 'href="$1" download');
  const resume = links.match(/href="([^"]+\.pdf)"/)[1];
  const email = existing(/<a href="(mailto:[^"]+)" class="email-link">/, 'contact');
  return `<header class="profile-header"><a class="profile-mark" href="index.html">D/K</a><a href="index.html">Full cinematic portfolio <span aria-hidden="true">↗</span></a></header>
  <main id="profile">
    <section class="profile-intro" aria-labelledby="profileTitle">
      <div><p class="profile-kicker">SOFTWARE · SYSTEMS · EXPERIENCE</p><h1 id="profileTitle">${heading}</h1></div>
      <div class="profile-position"><p>${summary}</p><p>${focus}</p><dl class="profile-facts">${facts}</dl></div>
    </section>
    <nav class="profile-resources" aria-label="Professional resources">${links}<a data-resume-preview href="${escape(resume)}">Preview résumé</a><a href="${escape(email)}">${escape(email.slice(7).split('?')[0])}</a><a href="index.html?guide=about#about">Explore with Kio</a></nav>
    <section class="profile-stories" aria-labelledby="storiesTitle">
      <div class="profile-section-heading"><p class="profile-kicker">SELECTED ENGINEERING</p><h2 id="storiesTitle">Selected engineering work.</h2></div>
      ${data.recruiterStories.map((story, i) => {
        const project = data.projects.find(p => p.id === story.id);
        if (!project) throw new Error(`Missing recruiter project ${story.id}`);
        return `<article class="profile-story" data-project="${escape(project.id)}">
          <header><p class="profile-kicker">0${i + 1} / ${escape(project.categories.join(' · '))}</p><h3>${escape(story.title || project.title)}</h3><p class="profile-status">${escape(project.status)}</p><p class="profile-role">${escape(project.role)}</p></header>
          <div class="profile-story-body"><p class="profile-contribution">${escape(story.value)}</p><p class="profile-stack"><span>STACK</span> ${escape(project.technologies.join(' · '))}</p>
          ${render.impactSnapshot(project)}
          <p class="profile-note">${escape(project.note)}</p>
          <a class="profile-case" href="${render.detailUrl(project)}">Read complete case study <span aria-hidden="true">↗</span></a></div>
        </article>`;
      }).join('\n')}
    </section>
    <footer class="profile-footer"><p>For software projects, collaboration and engineering opportunities.</p><a href="${escape(email)}">Get in touch</a><a href="projects.html">Browse all project records</a><a href="projects.html#continue-reading">Local reading settings</a><a href="index.html">Explore the full cinematic portfolio <span aria-hidden="true">↗</span></a></footer>
  </main>`;
};
