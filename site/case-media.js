/* Only registered, reviewed captures are rendered. Decorative art stays separate. */
(() => {
  'use strict';
  const mount = document.getElementById('cpCaptures');
  if (!mount) return;
  const id = document.body.dataset.caseId;
  const items = window.V8_MEDIA_MAP?.[id] || [];
  const status = document.getElementById('cpMediaStatus');
  const images = items.filter(item => item.type === 'image');
  const videos = items.filter(item => item.type === 'video');
  status.textContent = items.length
    ? 'Genuine public-interface captures. Each caption records the source and capture date. Authenticated workflows require approved owner media.'
    : 'Approved screenshots and demonstration video are pending owner delivery. The documented implementation and conceptual artwork are available above.';
  if (['custodian','medibridge'].includes(id)) status.textContent = 'Reviewed public-submission captures. Captions distinguish current public UI, retained recording frames and isolated local reproduction.';
  if (id === 'metro') status.textContent = 'Approved owner-recorded gameplay and screenshots are pending. Captures require review for private paths, credentials and source details before publication.';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function mediaURL(file) {
    // All media stays in the reviewed local asset directory.
    return /^[a-zA-Z0-9_-]+\.(png|webp|jpe?g|mp4|webm|vtt)$/.test(file || '')
      ? '../assets/media/' + file : '';
  }
  function provenance(item, parent) {
    parent.append(element('p', 'cp-capture-caption', item.caption || item.alt));
    const meta = element('p', 'cp-capture-provenance', 'Captured ' + (item.captured || 'date unrecorded') + ' · ');
    if (item.source?.startsWith('https://')) {
      const link = element('a', '', 'Public source ↗');
      link.href = item.source;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      meta.append(link);
    } else meta.append('Owner-supplied capture');
    parent.append(meta);
  }

  const previewButton = document.getElementById('cpLoadPreview');
  if (previewButton) previewButton.addEventListener('click', () => {
    const url = previewButton.dataset.url;
    if (!url?.startsWith('https://')) return;
    const area = document.getElementById('cpIframeMount');
    const frame = element('iframe');
    frame.title = 'Live website preview — ' + document.title;
    frame.loading = 'lazy';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = url;
    const fallback = element('p', 'cp-media-status', 'If the application blocks embedding, ');
    const link = element('a', '', 'open the public website in a new tab ↗');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    fallback.append(link);
    const unload = element('button', 'cp-action', 'CLOSE LIVE PREVIEW');
    unload.type = 'button';
    unload.addEventListener('click', () => {
      area.replaceChildren();
      document.getElementById('cpPrompt').hidden = false;
      previewButton.focus();
    });
    area.replaceChildren(frame, fallback, unload);
    document.getElementById('cpPrompt').hidden = true;
    unload.focus();
  });

  const figures = [...document.querySelectorAll('[data-technical-src]')].map(link => ({
    src:link.href,alt:link.dataset.technicalTitle,caption:link.dataset.technicalTitle,
    text:link.dataset.technicalText,link
  }));
  let dialog, largeImage, caption, counter, previous, next, opener, selected = 0;
  if (images.length || figures.length) {
    let viewing = images, inspecting = false, zoom = 1, fitted = 1;
    dialog = element('dialog', 'cp-lightbox');
    dialog.setAttribute('aria-label', 'Project screenshot viewer');
    const close = element('button', '', 'Close screenshot viewer ×');
    close.type = 'button';
    function closeViewer() {
      dialog.close();
      document.documentElement.classList.remove('cp-viewing-image');
      opener?.focus({preventScroll: true});
    }
    close.addEventListener('click', closeViewer);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeViewer();
    });
    largeImage = element('img', 'cp-lightbox-image');
    largeImage.addEventListener('error', () => {
      largeImage.hidden = true;
      caption.textContent = inspecting ? 'This technical figure could not be loaded. The text equivalent remains available.' : 'This screenshot could not be loaded. Close the viewer and try again.';
    });
    caption = element('p');
    caption.id = 'cpLightboxCaption';
    dialog.setAttribute('aria-describedby', caption.id);
    counter = element('p', 'cp-lightbox-count');
    counter.setAttribute('aria-live', 'polite');
    const viewport = element('div', 'cp-inspection-viewport');
    viewport.tabIndex = 0;
    viewport.setAttribute('role','region');
    viewport.setAttribute('aria-label','Technical figure. Arrow keys pan when zoomed. Plus and minus zoom. Home fits. Page Up and Page Down change figures.');
    const stage = element('div','cp-inspection-stage');
    viewport.append(stage);
    viewport.hidden = true;
    const tools = element('div','cp-inspection-tools');
    tools.setAttribute('role','group');tools.setAttribute('aria-label','Figure inspection controls');
    tools.hidden = true;
    function control(label, action) {
      const button=element('button','',label);button.type='button';
      button.addEventListener('click',action);tools.append(button);return button;
    }
    const zoomReadout=element('output','','100% fit');
    zoomReadout.setAttribute('aria-live','polite');
    function size(center = true) {
      if (!inspecting || !largeImage.naturalWidth) return;
      const oldWidth=largeImage.width || largeImage.naturalWidth;
      fitted=Math.min(1,(viewport.clientWidth-16)/largeImage.naturalWidth,(viewport.clientHeight-16)/largeImage.naturalHeight);
      const width=largeImage.naturalWidth*fitted*zoom;
      const ratio=width/oldWidth;
      const x=(viewport.scrollLeft+viewport.clientWidth/2)*ratio-viewport.clientWidth/2;
      const y=(viewport.scrollTop+viewport.clientHeight/2)*ratio-viewport.clientHeight/2;
      largeImage.style.width=width+'px';
      largeImage.style.height=largeImage.naturalHeight*fitted*zoom+'px';
      viewport.scrollLeft=center?x:0;viewport.scrollTop=center?y:0;
      zoomReadout.textContent=Math.round(zoom*100)+'% fit';
    }
    function setZoom(value) {zoom=Math.min(8,Math.max(1,value));size();}
    function fit() {zoom=1;size(false);}
    control('Fit figure',fit);
    control('Zoom in',()=>setZoom(zoom*1.5));
    control('Zoom out',()=>setZoom(zoom/1.5));
    control('Reset view',fit);
    tools.append(zoomReadout);
    function pan(x,y) {viewport.scrollBy({left:x,top:y,behavior:'instant'});}
    control('Pan left',()=>pan(-100,0));control('Pan right',()=>pan(100,0));
    control('Pan up',()=>pan(0,-100));control('Pan down',()=>pan(0,100));
    const original=element('a','','Open original SVG');
    original.target='_blank';original.rel='noopener';
    const equivalent=element('a','','Read text and data');
    equivalent.addEventListener('click',()=>closeViewer());
    tools.append(original,equivalent);
    const hint=element('p','cp-inspection-hint','Drag or use pan controls. Pinch within the figure to zoom. Browser zoom shortcuts remain available.');
    hint.hidden=true;
    largeImage.addEventListener('load',()=>{if(inspecting)fit();});
    const pointers=new Map();let gesture=null;
    function beginGesture() {
      const points=[...pointers.values()];
      gesture=points.length>1 ? {distance:Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y),zoom} : {x:points[0]?.x,y:points[0]?.y,left:viewport.scrollLeft,top:viewport.scrollTop};
    }
    viewport.addEventListener('pointerdown',event=>{
      if (!inspecting || event.button!==0) return;
      event.preventDefault();viewport.focus({preventScroll:true});
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      viewport.setPointerCapture(event.pointerId);beginGesture();
    });
    viewport.addEventListener('pointermove',event=>{
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      const points=[...pointers.values()];
      if (points.length>1 && gesture.distance>0) setZoom(gesture.zoom*Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y)/gesture.distance);
      else if (points.length===1) {viewport.scrollLeft=gesture.left+gesture.x-event.clientX;viewport.scrollTop=gesture.top+gesture.y-event.clientY;}
    });
    function release(event) {pointers.delete(event.pointerId);beginGesture();}
    viewport.addEventListener('pointerup',release);viewport.addEventListener('pointercancel',release);viewport.addEventListener('lostpointercapture',release);
    if ('ResizeObserver' in window) new ResizeObserver(()=>{if(dialog.open && inspecting)size();}).observe(viewport);
    const controls = element('div', 'cp-lightbox-controls');
    previous = element('button', '', '← Previous screenshot');
    next = element('button', '', 'Next screenshot →');
    [previous, next].forEach(button => button.type = 'button');
    controls.append(previous, next);
    dialog.append(close, largeImage, viewport, caption, hint, tools, counter, controls);
    document.body.append(dialog);
    function show(index) {
      selected = (index + viewing.length) % viewing.length;
      const item = viewing[selected];
      largeImage.hidden = false;
      largeImage.alt = item.alt;
      largeImage.removeAttribute('style');
      if (inspecting) stage.append(largeImage);
      else viewport.before(largeImage);
      viewport.hidden=tools.hidden=hint.hidden=!inspecting;
      dialog.classList.toggle('cp-inspecting',inspecting);
      dialog.setAttribute('aria-label',inspecting?'Technical figure inspector':'Project screenshot viewer');
      close.textContent=inspecting?'Close figure inspector ×':'Close screenshot viewer ×';
      previous.textContent=inspecting?'← Previous figure':'← Previous screenshot';
      next.textContent=inspecting?'Next figure →':'Next screenshot →';
      if (inspecting) {original.href=item.src;equivalent.href=item.text;}
      zoom=1;pointers.clear();gesture=null;
      largeImage.src = inspecting ? item.src : mediaURL(item.file);
      caption.textContent = item.caption || item.alt;
      counter.textContent = `${inspecting?'Figure':'Screenshot'} ${selected + 1} of ${viewing.length}`;
      previous.disabled = next.disabled = viewing.length < 2;
      if (inspecting && largeImage.complete) requestAnimationFrame(fit);
    }
    previous.addEventListener('click', () => show(selected - 1));
    next.addEventListener('click', () => show(selected + 1));
    dialog.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'Tab') {
        const buttons = [...dialog.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')].filter(node=>node.getClientRects().length);
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }
      if (inspecting) {
        if (['+','=','-','0','Home'].includes(event.key)) {
          event.preventDefault();
          if (event.key==='0' || event.key==='Home') fit();
          else setZoom(event.key==='-'?zoom/1.5:zoom*1.5);
          return;
        }
        if (zoom>1 && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
          event.preventDefault();pan(event.key==='ArrowLeft'?-100:event.key==='ArrowRight'?100:0,event.key==='ArrowUp'?-100:event.key==='ArrowDown'?100:0);return;
        }
        if (event.key==='PageUp' || event.key==='PageDown') {event.preventDefault();show(selected+(event.key==='PageUp'?-1:1));return;}
      }
      const keys = {ArrowLeft: selected - 1, ArrowRight: selected + 1, Home: 0, End: viewing.length - 1};
      if (event.key in keys) {
        event.preventDefault();
        show(keys[event.key]);
      }
    });
    dialog.addEventListener('click', event => {
      const bounds = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) closeViewer();
    });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('cp-viewing-image');
      largeImage.removeAttribute('src');
      pointers.clear();gesture=null;
      opener?.focus({preventScroll: true});
    });
    const gallery = element('div', 'cp-gallery');
    images.forEach((item, index) => {
      const existing = [...mount.querySelectorAll('.cp-capture[data-media-file]')].find(figure=>figure.dataset.mediaFile===item.file);
      const figure = existing || element('figure', 'cp-capture');
      const button = existing?.querySelector('.cp-gallery-open') || element('button', 'cp-gallery-open');
      if (!existing) button.type = 'button';
      button.setAttribute('aria-label', 'Enlarge screenshot. ' + item.alt);
      button.setAttribute('aria-haspopup', 'dialog');
      const image = existing?.querySelector('.cp-gallery-open img') || element('img');
      image.alt = item.alt;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.width = item.width || 1280;
      image.height = item.height || 800;
      image.src = mediaURL(item.file);
      function failedImage() {
        button.disabled = true;
        button.setAttribute('aria-disabled','true');
        button.replaceChildren(element('span', 'cp-media-error', 'Screenshot unavailable. Please try again later.'));
      }
      image.addEventListener('error', failedImage);
      if (image.complete && !image.naturalWidth) failedImage();
      if (!existing) button.append(image, element('span', 'cp-enlarge-label', 'ENLARGE ↗'));
      button.addEventListener('click', event => {
        if (existing && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
        event.preventDefault();
        if (button.disabled) return;
        opener = button;
        inspecting=false;viewing=images;
        show(index);
        dialog.showModal();
        close.focus();
        document.documentElement.classList.add('cp-viewing-image');
      });
      if (!existing) {
        figure.append(button);
        const description = element('figcaption');
        provenance(item, description);
        figure.append(description);
        gallery.append(figure);
      }
    });
    if (gallery.children.length) mount.append(gallery);
    figures.forEach((item,index)=>{
      const button=element('button','tg-inspect','Inspect figure');
      button.type='button';button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-label','Inspect figure — '+item.alt);
      button.addEventListener('click',()=>{
        opener=button;inspecting=true;viewing=figures;show(index);
        dialog.showModal();fit();close.focus();
        document.documentElement.classList.add('cp-viewing-image');
      });
      item.link.before(button);
    });
  }

  if (!videos.length && !mount.dataset.publicDemo) mount.append(element('p', 'cp-media-status', 'Optional demonstration video pending approved recording.'));
  videos.forEach(item => {
    const figure = element('figure', 'cp-demonstration');
    const load = element('button', 'cp-action cp-action-primary', 'LOAD OPTIONAL VIDEO');
    load.type = 'button';
    const video = element('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
    video.hidden = true;
    video.width = item.width || 1280;
    video.height = item.height || 800;
    video.setAttribute('aria-label', item.caption || 'Project interface walkthrough');
    video.addEventListener('error', () => {
      video.hidden = true;
      figure.append(element('p', 'cp-media-error', 'Video unavailable. The screenshots and public source remain available.'));
    }, {once: true});
    load.addEventListener('click', () => {
      video.src = mediaURL(item.file);
      video.hidden = false;
      load.hidden = true;
      video.load();
      video.focus();
    });
    const description = element('figcaption');
    provenance(item, description);
    figure.append(load, video, description);
    mount.append(figure);
  });
  function pauseVideos() { mount.querySelectorAll('video').forEach(video => video.pause()); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseVideos(); });
  window.addEventListener('pagehide', pauseVideos);
})();
