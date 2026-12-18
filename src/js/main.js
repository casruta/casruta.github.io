(function () {
  var french = document.documentElement.lang === 'fr';
  document.querySelectorAll('.languages a').forEach(function (link) {
    function syncSection() { link.hash = location.hash; }
    syncSection();
    window.addEventListener('hashchange', syncSection);
  });
  'use strict';

  // ── Heading anchor links (§) ──────────────────────────────────────────────
  function addHeadingAnchors() {
    var content = document.querySelector('.post-content');
    if (!content) return;

    content.querySelectorAll('h2, h3, h4').forEach(function (heading) {
      if (!heading.id) {
        heading.id = heading.textContent
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-')
          .trim();
      }
      var a = document.createElement('a');
      a.className = 'heading-anchor';
      a.href = '#' + heading.id;
      a.textContent = '§';
      a.setAttribute('aria-label', (french ? 'Lien vers ' : 'Link to ') + heading.textContent.trim());
      heading.appendChild(a);
    });
  }

  // ── Table of Contents ─────────────────────────────────────────────────────
  function buildTOC() {
    var content = document.querySelector('.post-content');
    if (!content) return;

    var headings = Array.from(content.querySelectorAll('h2, h3'));
    if (headings.length < 2) return;

    var toc = document.createElement('nav');
    toc.className = 'toc';
    toc.setAttribute('aria-label', (french ? 'Table des matières' : 'Table of contents'));

    var title = document.createElement('p');
    title.className = 'toc-title';
    title.textContent = (french ? 'Sommaire' : 'Contents');
    toc.appendChild(title);

    var list = document.createElement('ol');
    var fiveSections = content.querySelectorAll('h2').length === 5;
    var topics;

    headings.forEach(function (heading) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + heading.id;
      // Strip the § anchor character from display text
      a.textContent = heading.textContent.replace(/\s*§\s*$/, '').trim();
      li.appendChild(a);
      if (heading.tagName === 'H3' && fiveSections && list.lastElementChild) {
        if (!topics) {
          topics = document.createElement('ol');
          topics.type = 'a';
          list.lastElementChild.appendChild(topics);
        }
        topics.appendChild(li);
      } else {
        topics = null;
        list.appendChild(li);
      }
    });

    toc.appendChild(list);

    content.prepend(toc);
  }

  // ── Home page post filter ─────────────────────────────────────────────────
  // Each search term matches a word prefix in the title.
  function words(str) {
    return (str || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  }

  function initPostFilter() {
    var input = document.querySelector('.post-filter');
    if (!input) return;

    input.hidden = false;
    var items = Array.from(document.querySelectorAll('.post-directory .post-list li'));
    var empty = document.querySelector('.post-filter-empty');

    input.addEventListener('input', function () {
      var terms = words(input.value);
      var visible = 0;

      items.forEach(function (li) {
        var tokens = words(li.getAttribute('data-search') || li.textContent);
        var match = terms.every(function (term) {
          return tokens.some(function (tok) { return tok.indexOf(term) === 0; });
        });
        li.hidden = !match;
        if (match) visible++;
      });

      if (empty) empty.hidden = visible > 0;
    });
  }

  // ── "/" focuses the search box ────────────────────────────────────────────
  function initSearchShortcut() {
    var input = document.querySelector('.post-filter');
    if (!input) return;

    document.addEventListener('keydown', function (e) {
      if (e.key !== '/') return;
      var t = document.activeElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      e.preventDefault();
      input.focus();
    });
  }

  // ── Share: copy link ──────────────────────────────────────────────────────
  function initShareCopy() {
    document.querySelectorAll('.share-copy').forEach(function (btn) {
      var original = btn.innerHTML;
      btn.addEventListener('click', function () {
        var url = btn.getAttribute('data-url') || window.location.href;
        navigator.clipboard.writeText(url).then(function () {
          btn.classList.add('copied');
          btn.textContent = (french ? 'Copié!' : 'Copied!');
          setTimeout(function () {
            btn.innerHTML = original;
            btn.classList.remove('copied');
          }, 1500);
        });
      });
    });
  }

  // ── Reading progress bar ─────────────────────────────────────────────────
  function initProgressBar() {
    var bar = document.querySelector('.progress-bar');
    if (!bar || !document.querySelector('.post-content')) return;

    window.addEventListener('scroll', function () {
      var scrollTop = window.scrollY;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = Math.min(100, pct) + '%';
    }, { passive: true });
  }

  // ── Copy code button ───────────────────────────────────────────────────
  function initCopyButtons() {
    document.querySelectorAll('pre').forEach(function (pre) {
      var btn = document.createElement('button');
      btn.className = 'copy-btn';
      btn.textContent = (french ? 'Copier' : 'Copy');
      btn.setAttribute('aria-label', (french ? 'Copier le code dans le presse-papiers' : 'Copy code to clipboard'));

      btn.addEventListener('click', function () {
        var code = pre.querySelector('code');
        var text = code ? code.textContent : pre.textContent;
        navigator.clipboard.writeText(text).then(function () {
          btn.textContent = (french ? 'Copié!' : 'Copied!');
          btn.classList.add('copied');
          setTimeout(function () {
            btn.textContent = (french ? 'Copier' : 'Copy');
            btn.classList.remove('copied');
          }, 1500);
        });
      });

      pre.style.position = 'relative';
      pre.appendChild(btn);
    });
  }

  // ── Active TOC highlighting ─────────────────────────────────────────────
  function initTOCHighlight() {
    var toc = document.querySelector('.toc');
    if (!toc || !('IntersectionObserver' in window)) return;

    var links = Array.from(toc.querySelectorAll('a'));
    if (links.length === 0) return;

    var headingEls = links.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    }).filter(Boolean);

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          links.forEach(function (l) { l.classList.remove('toc-active'); });
          var active = toc.querySelector('a[href="#' + entry.target.id + '"]');
          if (active) active.classList.add('toc-active');
        }
      });
    }, { rootMargin: '0px 0px -70% 0px', threshold: 0 });

    headingEls.forEach(function (h) { observer.observe(h); });
  }

  function footnoteContents(ref) {
    var note = document.getElementById(ref.getAttribute('href').slice(1));
    if (!note) return null;

    var clone = note.cloneNode(true);
    clone.querySelectorAll('.footnote-backref').forEach(function (link) { link.remove(); });
    return clone;
  }

  // Place one visual margin note beside the first block that cites it.
  // The original footnotes remain the accessible, linkable references.
  function initSidenotes() {
    var content = document.querySelector('.post-content');
    if (!content) return;

    var seen = new Set();
    var groups = new Map();
    content.querySelectorAll('sup.footnote-ref a').forEach(function (ref) {
      var href = ref.getAttribute('href');
      if (seen.has(href) || ref.closest('.footnotes')) return;

      var note = footnoteContents(ref);
      if (!note) return;

      var block = ref;
      while (block.parentElement !== content) block = block.parentElement;

      var group = groups.get(block);
      if (!group) {
        group = document.createElement('aside');
        group.className = 'sidenotes';
        group.setAttribute('aria-hidden', 'true');
        content.insertBefore(group, block);
        groups.set(block, group);
      }

      var text = document.createElement('p');
      var number = document.createElement('strong');
      number.textContent = ref.textContent.trim() + ' ';
      text.append(number, note.textContent.trim().replace(/\s+/g, ' '));
      group.appendChild(text);
      seen.add(href);
    });
  }

  // ── Footnote hover previews ───────────────────────────────────────────────
  // Hovering (or focusing) a footnote reference shows the note's text in a
  // small tooltip, so readers don't lose their place jumping to the bottom.
  function initFootnotePreviews() {
    var refs = document.querySelectorAll('.post-content sup.footnote-ref a');
    if (refs.length === 0) return;

    var tip = document.createElement('div');
    tip.className = 'footnote-tip';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    document.body.appendChild(tip);

    function show(ref) {
      var clone = footnoteContents(ref);
      if (!clone) return;

      clone.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
      tip.replaceChildren(...clone.childNodes);
      tip.hidden = false;

      var r = ref.getBoundingClientRect();
      var top = r.bottom + window.scrollY + 8;
      var left = r.left + window.scrollX - 140;
      left = Math.max(12, Math.min(left, window.scrollX + document.documentElement.clientWidth - tip.offsetWidth - 12));
      tip.style.top = top + 'px';
      tip.style.left = left + 'px';
    }

    function hide() {
      tip.hidden = true;
    }

    refs.forEach(function (ref) {
      ref.addEventListener('mouseenter', function () { show(ref); });
      ref.addEventListener('mouseleave', hide);
      ref.addEventListener('focus', function () { show(ref); });
      ref.addEventListener('blur', hide);
    });
  }

  // ── Back to top ───────────────────────────────────────────────────────────
  function initBackToTop() {
    if (!document.querySelector('.post-content')) return;

    var btn = document.createElement('button');
    btn.className = 'back-to-top';
    btn.type = 'button';
    btn.setAttribute('aria-label', (french ? 'Haut de page' : 'Back to top'));
    btn.textContent = '↑';
    btn.hidden = true;
    document.body.appendChild(btn);

    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0 });
    });

    window.addEventListener('scroll', function () {
      btn.hidden = window.scrollY < window.innerHeight;
    }, { passive: true });
  }

  // ── Image lightbox ────────────────────────────────────────────────────────
  // Click any chart/image in a post to enlarge it in a full-screen overlay.
  function initLightbox() {
    var images = document.querySelectorAll('.post-content img, .post-hero img');
    if (images.length === 0) return;

    var overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-hidden', 'true');

    var fullImg = document.createElement('img');
    fullImg.className = 'lightbox-img';
    fullImg.alt = '';
    overlay.appendChild(fullImg);
    overlay.setAttribute('tabindex', '-1');
    document.body.appendChild(overlay);

    var lastFocused = null;

    function open(src, alt) {
      lastFocused = document.activeElement;
      fullImg.src = src;
      fullImg.alt = alt || '';
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      overlay.focus();
    }

    function close() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    images.forEach(function (img) {
      img.classList.add('zoomable');
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', (french ? 'Agrandir l’image' : 'Enlarge image') + (img.alt ? ': ' + img.alt : ''));

      function activate() {
        open(img.currentSrc || img.src, img.alt);
      }
      img.addEventListener('click', activate);
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });

    overlay.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) close();
    });
  }

  // ── Init ──────────────────────────────────────────────────────────────────
  document.addEventListener("DOMContentLoaded", async function () {
    if (document.querySelector("[data-report-hash]")) {
      try {
        const { refreshReport } = await import("./refresh-report.js");
        await refreshReport();
      } catch { /* Keep the published copy when GitHub is unavailable. */ }
    }
    addHeadingAnchors();
    buildTOC();
    initPostFilter();
    initSearchShortcut();
    initShareCopy();
    initProgressBar();
    initCopyButtons();
    initTOCHighlight();
    initSidenotes();
    initFootnotePreviews();
    initBackToTop();
    initLightbox();
  });
})();
