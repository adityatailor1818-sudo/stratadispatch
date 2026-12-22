(function () {
  const html = document.documentElement;
  const lang = html.getAttribute('lang') || 'en';

  const esc = (str = '') => String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const safeHref = (url = '') => (url.startsWith('/') ? esc(url) : '#');
  const safeImg = (url = '') => (/^(https?:\/\/|\/assets\/)/i.test(url) ? esc(url) : '/assets/covers/fallback.svg');

  const trackEvent = (name, params = {}) => {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, { edition: lang, ...params });
      }
    } catch (_) {}
  };

  // Live Relative Timestamps ("Just now", "15 mins ago", "2 hrs ago")
  const formatRelativeTime = (iso) => {
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts)) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return lang === 'hi' ? 'अभी' : 'Just now';
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return lang === 'hi' ? `${mins} मिनट पहले` : `${mins} min${mins === 1 ? '' : 's'} ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return lang === 'hi' ? `${hrs} घंटे पहले` : `${hrs} hr${hrs === 1 ? '' : 's'} ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return lang === 'hi' ? `${days} दिन पहले` : `${days} day${days === 1 ? '' : 's'} ago`;
    return '';
  };

  const refreshTimestamps = () => {
    document.querySelectorAll('time[data-relative]').forEach((el) => {
      const iso = el.getAttribute('datetime');
      const rel = formatRelativeTime(iso);
      if (rel) {
        if (!el.getAttribute('title')) el.setAttribute('title', el.textContent.trim());
        el.textContent = rel;
      }
    });
  };
  refreshTimestamps();
  setInterval(() => {
    if (!document.hidden) refreshTimestamps();
  }, 60000);

  // Settings Menu & Preferences (Theme, Font Size, Layout Density, Breaking Bar)
  const settingsBtn = document.getElementById('settings-btn');
  const settingsPanel = document.getElementById('settings-panel');

  const applyPref = (attr, key, val) => {
    if (attr === 'data-theme') {
      const resolved = val === 'auto'
        ? (window.matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')
        : val;
      html.setAttribute('data-theme', resolved);
    } else {
      html.setAttribute(attr, val);
    }
    try { localStorage.setItem(key, val); } catch (_) {}
    document.querySelectorAll(`[data-pref="${key}"]`).forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-val') === val);
    });
  };

  try {
    applyPref('data-theme', 'sd_theme_mode', localStorage.getItem('sd_theme_mode') || 'light');
    applyPref('data-font', 'sd_font', localStorage.getItem('sd_font') || 'md');
    applyPref('data-density', 'sd_density', localStorage.getItem('sd_density') || 'comfortable');
    applyPref('data-ticker', 'sd_ticker', localStorage.getItem('sd_ticker') || 'show');
  } catch (_) {}

  document.querySelectorAll('[data-pref]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-pref');
      const val = btn.getAttribute('data-val');
      const attrMap = { sd_theme_mode: 'data-theme', sd_font: 'data-font', sd_density: 'data-density', sd_ticker: 'data-ticker' };
      applyPref(attrMap[key], key, val);
    });
  });

  if (settingsBtn && settingsPanel) {
    settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = settingsPanel.classList.toggle('open');
      settingsBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!settingsPanel.contains(e.target) && !settingsBtn.contains(e.target)) {
        settingsPanel.classList.remove('open');
        settingsBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Persist Manual Native Language Switch Choice & Clear Translate Cookie
  const clearTranslateCookie = () => {
    document.cookie = 'googtrans=; path=/; max-age=0';
    document.cookie = `googtrans=; domain=${location.hostname}; path=/; max-age=0`;
    try { localStorage.removeItem('sd_world_lang'); } catch (_) {}
  };

  document.querySelectorAll('[data-set-lang]').forEach((link) => {
    link.addEventListener('click', () => {
      const targetLang = link.getAttribute('data-set-lang');
      clearTranslateCookie();
      try {
        localStorage.setItem('sd_lang', targetLang);
        document.cookie = `sd_lang=${targetLang}; path=/; max-age=2592000; SameSite=Lax`;
      } catch (_) {}
      trackEvent('language_switch', { target_language: targetLang });
    });
  });

  // World Languages Selector (Native EN/HI + Live DOM Batch Translator for All 16+ Global Languages)
  const worldLangSelect = document.getElementById('world-lang-select');
  const RTL_LANGS = new Set(['ar', 'ur', 'fa', 'he']);
  const originalTextMap = new WeakMap();

  const collectTranslatableNodes = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CODE' || tag === 'PRE' || tag === 'OPTION' || tag === 'SELECT') {
          return NodeFilter.FILTER_REJECT;
        }
        const txt = node.nodeValue;
        if (!txt || !txt.trim() || txt.trim().length < 2) return NodeFilter.FILTER_REJECT;
        if (/^[\d\s·•|/\\:;.,!?@#%^&*()_+=\-]+$/.test(txt.trim())) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    let cur;
    while ((cur = walker.nextNode())) {
      if (!originalTextMap.has(cur)) originalTextMap.set(cur, cur.nodeValue);
      nodes.push(cur);
    }
    return nodes;
  };

  const translateTextBatch = async (texts, targetCode) => {
    const sep = '\n@@SD@@\n';
    const joined = texts.join(sep);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(lang)}&tl=${encodeURIComponent(targetCode)}&dt=t&q=${encodeURIComponent(joined)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const fullTranslated = Array.isArray(data?.[0]) ? data[0].map((p) => p[0] || '').join('') : '';
    return fullTranslated.split(/\s*@@SD@@\s*/);
  };

  let translateStatusEl = null;
  if (worldLangSelect && worldLangSelect.parentElement) {
    translateStatusEl = document.createElement('p');
    translateStatusEl.id = 'world-lang-status';
    translateStatusEl.style.cssText = 'margin:6px 0 0;font-size:12px;color:var(--ink-muted);';
    worldLangSelect.parentElement.appendChild(translateStatusEl);
  }

  const applyWorldTranslation = async (targetCode) => {
    if (!targetCode || targetCode === 'en' || targetCode === 'hi') return;
    document.documentElement.lang = targetCode;
    document.documentElement.dir = RTL_LANGS.has(targetCode) ? 'rtl' : 'ltr';
    if (translateStatusEl) translateStatusEl.textContent = `Translating to ${targetCode}...`;

    const nodes = collectTranslatableNodes();
    const uniqueTexts = [];
    const seen = new Set();
    for (const node of nodes) {
      const orig = (originalTextMap.get(node) || node.nodeValue).trim();
      if (orig && !seen.has(orig)) {
        seen.add(orig);
        uniqueTexts.push(orig);
      }
    }

    const cacheKey = `sd_tr_${lang}_${targetCode}`;
    let cache = {};
    try { cache = JSON.parse(sessionStorage.getItem(cacheKey) || '{}'); } catch (_) {}

    const missing = uniqueTexts.filter((t) => !cache[t]);
    const batches = [];
    let current = [];
    let currentLen = 0;
    for (const t of missing) {
      if (currentLen + t.length > 1100 && current.length > 0) {
        batches.push(current);
        current = [];
        currentLen = 0;
      }
      current.push(t);
      currentLen += t.length + 8;
    }
    if (current.length > 0) batches.push(current);

    try {
      for (let i = 0; i < batches.length; i += 3) {
        const chunk = batches.slice(i, i + 3);
        await Promise.all(chunk.map(async (batch) => {
          const out = await translateTextBatch(batch, targetCode);
          batch.forEach((src, idx) => {
            if (out[idx]) cache[src] = out[idx].trim();
          });
        }));
      }
      try { sessionStorage.setItem(cacheKey, JSON.stringify(cache)); } catch (_) {}
      for (const node of nodes) {
        const origRaw = originalTextMap.get(node) || node.nodeValue;
        const trimmed = origRaw.trim();
        if (cache[trimmed]) {
          const lead = origRaw.match(/^\s*/)?.[0] || '';
          const trail = origRaw.match(/\s*$/)?.[0] || '';
          node.nodeValue = `${lead}${cache[trimmed]}${trail}`;
        }
      }
      if (translateStatusEl) translateStatusEl.textContent = `Translated (${targetCode.toUpperCase()}) ✓`;
    } catch (_) {
      if (translateStatusEl) translateStatusEl.textContent = 'Translation unavailable right now.';
    }
  };

  if (worldLangSelect) {
    try {
      const savedWorld = localStorage.getItem('sd_world_lang');
      if (savedWorld && savedWorld !== 'en' && savedWorld !== 'hi') {
        worldLangSelect.value = savedWorld;
        applyWorldTranslation(savedWorld);
      } else {
        worldLangSelect.value = lang;
      }
    } catch (_) {}

    worldLangSelect.addEventListener('change', () => {
      const code = worldLangSelect.value;
      if (code === 'en' || code === 'hi') {
        clearTranslateCookie();
        try {
          localStorage.setItem('sd_lang', code);
          document.cookie = `sd_lang=${code}; path=/; max-age=2592000; SameSite=Lax`;
        } catch (_) {}
        const targetHref = document.querySelector(`[data-set-lang="${code}"]`)?.getAttribute('href') || `/${code}/`;
        window.location.href = targetHref;
        return;
      }
      try { localStorage.setItem('sd_world_lang', code); } catch (_) {}
      applyWorldTranslation(code);
    });
  }

  // Mobile Drawer
  const drawer = document.getElementById('nav-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const openMenuBtn = document.getElementById('open-menu-btn');
  const closeMenuBtn = document.getElementById('close-menu-btn');
  const toggleDrawer = (open) => {
    if (!drawer || !backdrop) return;
    drawer.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
  };
  if (openMenuBtn) openMenuBtn.addEventListener('click', () => toggleDrawer(true));
  if (closeMenuBtn) closeMenuBtn.addEventListener('click', () => toggleDrawer(false));
  if (backdrop) backdrop.addEventListener('click', () => toggleDrawer(false));

  // Shared Search Index Loader & Matcher
  let searchIndexPromise = null;
  const getSearchIndex = () => {
    if (!searchIndexPromise) {
      searchIndexPromise = fetch('/search-index.json')
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []);
    }
    return searchIndexPromise;
  };

  const findMatches = (items, q) => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return items.filter((item) => {
      if (item.lang !== lang) return false;
      const hay = `${item.title} ${item.summary} ${item.categoryLabel} ${(item.tags || []).join(' ')} ${item.region || ''}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  };

  // Desktop Header Inline Search Autocomplete
  const headerSearchInput = document.getElementById('header-search-input');
  const headerDropdown = document.getElementById('header-search-dropdown');
  if (headerSearchInput && headerDropdown) {
    headerSearchInput.addEventListener('input', async () => {
      const q = headerSearchInput.value.trim();
      if (q.length < 2) {
        headerDropdown.classList.remove('open');
        headerDropdown.innerHTML = '';
        return;
      }
      const index = await getSearchIndex();
      const matches = findMatches(index, q).slice(0, 6);
      if (!matches.length) {
        headerDropdown.innerHTML = `<p style="margin:8px;font-size:13px;color:var(--ink-muted);">${lang === 'hi' ? 'कोई परिणाम नहीं मिला।' : 'No matching stories found.'}</p>`;
      } else {
        headerDropdown.innerHTML = matches.map((m) => `
          <a href="${safeHref(m.url)}" class="wire-item" style="padding:8px 6px;">
            <div class="story-meta"><span class="meta-cat">${esc(m.categoryLabel)}</span><span>${esc(m.dateLabel)}</span></div>
            <h3 style="font-size:0.9rem;">${esc(m.title)}</h3>
          </a>
        `).join('') + `<a href="/${lang}/search/?q=${encodeURIComponent(q)}" style="display:block;text-align:center;padding:8px;font-size:13px;font-weight:700;color:var(--accent);">${lang === 'hi' ? 'सभी परिणाम देखें →' : 'View all results →'}</a>`;
      }
      headerDropdown.classList.add('open');
    });

    document.addEventListener('click', (e) => {
      if (!headerSearchInput.contains(e.target) && !headerDropdown.contains(e.target)) {
        headerDropdown.classList.remove('open');
      }
    });
  }

  // Mobile / Overlay Search Modal
  const searchModal = document.getElementById('search-modal');
  const openSearchBtn = document.getElementById('open-search-btn');
  const closeSearchBtn = document.getElementById('close-search-btn');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');

  const openSearch = async () => {
    if (!searchModal) return;
    searchModal.classList.add('open');
    if (searchInput) searchInput.focus();
    await getSearchIndex();
  };
  const closeSearch = () => searchModal && searchModal.classList.remove('open');
  if (openSearchBtn) openSearchBtn.addEventListener('click', openSearch);
  if (closeSearchBtn) closeSearchBtn.addEventListener('click', closeSearch);
  if (searchModal) {
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) closeSearch();
    });
  }
  if (searchInput && searchResults) {
    searchInput.addEventListener('input', async () => {
      const q = searchInput.value.trim();
      if (!q) {
        searchResults.innerHTML = '';
        return;
      }
      const index = await getSearchIndex();
      const matches = findMatches(index, q).slice(0, 10);
      if (matches.length === 0) {
        searchResults.innerHTML = `<p style="color:var(--ink-muted);font-size:14px;">${lang === 'hi' ? 'कोई परिणाम नहीं मिला।' : 'No matching stories found.'}</p>`;
        return;
      }
      searchResults.innerHTML = matches.map((m) => `
        <a href="${safeHref(m.url)}" class="wire-item">
          <div class="story-meta"><span class="meta-cat">${esc(m.categoryLabel)}</span><span>${esc(m.dateLabel)}</span></div>
          <h3>${esc(m.title)}</h3>
        </a>
      `).join('') + `<div style="margin-top:10px;"><a class="btn-outline" href="/${lang}/search/?q=${encodeURIComponent(q)}">${lang === 'hi' ? 'पूर्ण खोज पृष्ठ खोलें →' : 'Open full search results →'}</a></div>`;
    });
  }

  // Dedicated Search Results Page (/en/search/ and /hi/search/)
  const searchPageEl = document.getElementById('search-page-results');
  const searchPageInput = document.getElementById('search-page-input');
  if (searchPageEl) {
    const params = new URLSearchParams(window.location.search);
    const initialQ = (params.get('q') || '').trim();
    if (searchPageInput) searchPageInput.value = initialQ;

    const renderSearchPage = async (q) => {
      const index = await getSearchIndex();
      const list = q ? findMatches(index, q) : index.filter((i) => i.lang === lang).slice(0, 24);
      const countEl = document.getElementById('search-page-count');
      if (q) trackEvent('search', { search_term: q, results_count: list.length });
      if (countEl) {
        countEl.textContent = lang === 'hi'
          ? `${list.length} समाचार मिले`
          : `${list.length} matching stories found`;
      }
      if (!list.length) {
        searchPageEl.innerHTML = `<p style="color:var(--ink-muted);">${lang === 'hi' ? 'कोई समाचार नहीं मिला। कोई अन्य विषय या देश खोजें।' : 'No stories matched your query. Try another keyword, country, or category.'}</p>`;
        return;
      }
      searchPageEl.innerHTML = list.map((m) => `
        <article class="feed-card story-card">
          <a class="thumb-16x9" href="${safeHref(m.url)}">
            <img src="${safeImg(m.image || '/assets/covers/fallback.svg')}" alt="${esc(m.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='/assets/covers/fallback.svg'" width="640" height="360">
            ${m.hasVideo ? `<span class="video-badge">▶ ${lang === 'hi' ? 'वीडियो' : 'VIDEO'}</span>` : ''}
          </a>
          <div>
            <h3><a href="${safeHref(m.url)}">${esc(m.title)}</a></h3>
            <p class="feed-summary">${esc(m.summary)}</p>
            <div class="story-meta">
              <span class="meta-cat">${esc(m.categoryLabel)}</span>
              <span>·</span>
              <time data-relative datetime="${esc(m.publishedAt)}">${esc(m.dateLabel)}</time>
            </div>
          </div>
        </article>
      `).join('');
      refreshTimestamps();
    };
    renderSearchPage(initialQ);
  }

  // Continuous Archive "Load More Stories"
  const loadMoreBtn = document.getElementById('load-more-btn');
  const archiveGrid = document.getElementById('archive-feed-grid');
  if (loadMoreBtn && archiveGrid) {
    let offset = Number(loadMoreBtn.getAttribute('data-offset') || 0);
    const catFilter = loadMoreBtn.getAttribute('data-cat') || '';
    let archiveCache = null;

    loadMoreBtn.addEventListener('click', async () => {
      if (!archiveCache) {
        try {
          const res = await fetch(`/archive-${lang}.json`);
          archiveCache = res.ok ? await res.json() : [];
        } catch (_) {
          archiveCache = [];
        }
      }
      const filtered = catFilter
        ? archiveCache.filter((a) => a.category === catFilter)
        : archiveCache;
      const batch = filtered.slice(offset, offset + 12);
      if (!batch.length) {
        loadMoreBtn.style.display = 'none';
        return;
      }
      const htmlChunk = batch.map((a) => `
        <article class="feed-card story-card">
          <a class="thumb-16x9" href="${safeHref(a.url)}">
            <img src="${safeImg(a.image)}" alt="${esc(a.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='/assets/covers/fallback.svg'" width="640" height="360">
            ${a.hasVideo ? `<span class="video-badge">▶ ${lang === 'hi' ? 'वीडियो' : 'VIDEO'}</span>` : ''}
          </a>
          <div>
            <h3><a href="${safeHref(a.url)}">${esc(a.title)}</a></h3>
            <p class="feed-summary">${esc(a.summary)}</p>
            <div class="story-meta">
              <span class="meta-cat">${esc(a.categoryLabel)}</span>
              <span>·</span>
              <time data-relative datetime="${esc(a.publishedAt)}">${esc(a.dateLabel)}</time>
              <span>·</span>
              <span>${Number(a.readMinutes || 3)} ${lang === 'hi' ? 'मिनट पढ़ें' : 'min read'}</span>
            </div>
          </div>
        </article>
      `).join('');
      archiveGrid.insertAdjacentHTML('beforeend', htmlChunk);
      refreshTimestamps();
      offset += batch.length;
      if (offset >= filtered.length) loadMoreBtn.style.display = 'none';
    });
  }

  // Live Auto-Refresh Check (polls /latest.json every 5 mins)
  const buildMeta = document.querySelector('meta[name="sd-build"]');
  const refreshToast = document.getElementById('live-refresh-toast');
  if (buildMeta && refreshToast) {
    const initialBuild = buildMeta.getAttribute('content');
    refreshToast.addEventListener('click', () => window.location.reload());
    setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/latest.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data.generatedAt && data.generatedAt !== initialBuild) {
          refreshToast.classList.add('visible');
        }
      } catch (_) {}
    }, 300000);
  }

  // Interactive Reader Reaction & Quick Feedback (100% On-Device Storage)
  const ratingWidget = document.getElementById('rating-widget');
  if (ratingWidget) {
    const slug = ratingWidget.getAttribute('data-slug');
    const reactionBtns = ratingWidget.querySelectorAll('.reaction-btn');
    const feedbackBox = document.getElementById('rating-feedback');
    const submitBtn = document.getElementById('rating-submit');
    const statusEl = document.getElementById('rating-status');
    let selectedReaction = '';

    const paintReactions = (val) => {
      reactionBtns.forEach((btn) => {
        const active = btn.getAttribute('data-reaction') === val;
        btn.classList.toggle('active', active);
        btn.style.borderColor = active ? 'var(--accent)' : '';
        btn.style.color = active ? 'var(--accent)' : '';
      });
    };

    try {
      const saved = JSON.parse(localStorage.getItem(`sd_reaction_${slug}`) || 'null');
      if (saved && saved.reaction) {
        selectedReaction = saved.reaction;
        paintReactions(selectedReaction);
        if (statusEl) {
          statusEl.textContent = lang === 'hi'
            ? `आपकी प्रतिक्रिया (${selectedReaction}) आपके डिवाइस पर सहेजी गई है।`
            : `Your reaction (${selectedReaction}) is saved on your device.`;
        }
      }
    } catch (_) {}

    reactionBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedReaction = btn.getAttribute('data-reaction') || '';
        paintReactions(selectedReaction);
      });
    });

    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        const comment = feedbackBox ? feedbackBox.value.trim() : '';
        if (!selectedReaction && !comment) {
          if (statusEl) statusEl.textContent = lang === 'hi' ? 'कृपया कोई प्रतिक्रिया चुनें या संदेश लिखें।' : 'Please choose a reaction or write a note first.';
          return;
        }
        try {
          localStorage.setItem(`sd_reaction_${slug}`, JSON.stringify({ reaction: selectedReaction || 'note', comment, savedAt: new Date().toISOString() }));
        } catch (_) {}

        if (statusEl) {
          statusEl.textContent = lang === 'hi'
            ? 'धन्यवाद! आपकी प्रतिक्रिया आपके डिवाइस पर सुरक्षित रूप से सहेजी गई है (सर्वर पर कोई व्यक्तिगत डेटा नहीं भेजा गया)।'
            : 'Saved on your device! Zero personal data was sent to our servers.';
        }
        trackEvent('article_reaction', { slug, reaction: selectedReaction || 'note' });
        if (feedbackBox) feedbackBox.value = '';
      });
    }
  }

  // On-Device DPDP Data Erasure Button inside Settings
  const clearLocalBtn = document.getElementById('clear-local-data-btn');
  const clearLocalStatus = document.getElementById('clear-local-status');
  if (clearLocalBtn) {
    clearLocalBtn.addEventListener('click', () => {
      try {
        Object.keys(localStorage).forEach((k) => {
          if (k.startsWith('sd_')) localStorage.removeItem(k);
        });
        localStorage.setItem('sd_cookie_ok', '0');
        document.cookie = 'sd_lang=; path=/; max-age=0';
        document.cookie = 'googtrans=; path=/; max-age=0';
        if (typeof window.gtag === 'function') {
          window.gtag('consent', 'update', { analytics_storage: 'denied' });
        }
        if (clearLocalStatus) {
          clearLocalStatus.textContent = lang === 'hi'
            ? 'आपका पूरा लोकल डेटा और कुकी सहमति हटा दी गई है।'
            : 'All on-device preferences & consent deleted.';
        }
      } catch (_) {}
    });
  }

  // Copy Link
  const copyBtn = document.getElementById('copy-link-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        copyBtn.textContent = lang === 'hi' ? 'लिंक कॉपी हुआ ✓' : 'Copied ✓';
      } catch (_) {}
    });
  }

  // Newsletter Form
  document.querySelectorAll('.newsletter-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const msg = form.parentElement.querySelector('.newsletter-msg');
      const email = input ? input.value.trim() : '';
      if (!email) return;
      try {
        await fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, lang })
        });
      } catch (_) {}
      if (msg) {
        msg.textContent = lang === 'hi'
          ? 'सफलतापूर्वक सदस्यता ली गई! ताज़ा अपडेट आपके इनबॉक्स में मिलेंगे।'
          : 'Subscribed! Breaking news briefings will arrive in your inbox.';
      }
      if (input) input.value = '';
    });
  });

  // Push Alert Opt-in UI
  const pushBtn = document.getElementById('push-optin-btn');
  if (pushBtn) {
    pushBtn.addEventListener('click', async () => {
      if ('Notification' in window) {
        try {
          const perm = await Notification.requestPermission();
          pushBtn.textContent = perm === 'granted'
            ? (lang === 'hi' ? 'अलर्ट चालू ✓' : 'Alerts Enabled ✓')
            : (lang === 'hi' ? 'ब्राउज़र अलर्ट अवरुद्ध' : 'Alerts Blocked');
          return;
        } catch (_) {}
      }
      pushBtn.textContent = lang === 'hi' ? 'अलर्ट सक्रिय ✓' : 'Alerts Saved ✓';
    });
  }

  // DPDP Cookie Consent Banner
  const cookieBanner = document.getElementById('cookie-banner');
  const cookieAccept = document.getElementById('cookie-accept');
  if (cookieBanner && cookieAccept) {
    let accepted = false;
    try { accepted = localStorage.getItem('sd_cookie_ok') === '1'; } catch (_) {}
    if (!accepted) cookieBanner.classList.add('visible');
    cookieAccept.addEventListener('click', () => {
      try { localStorage.setItem('sd_cookie_ok', '1'); } catch (_) {}
      if (typeof window.gtag === 'function') {
        window.gtag('consent', 'update', { analytics_storage: 'granted' });
      }
      cookieBanner.classList.remove('visible');
    });
  }
})();
