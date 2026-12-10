(function () {
  const html = document.documentElement;
  const lang = html.getAttribute('lang') || 'en';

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

  document.querySelectorAll('time[data-relative]').forEach((el) => {
    const iso = el.getAttribute('datetime');
    const rel = formatRelativeTime(iso);
    if (rel) {
      el.setAttribute('title', el.textContent.trim());
      el.textContent = rel;
    }
  });

  // Theme Toggle
  const themeBtn = document.getElementById('theme-toggle');
  const applyTheme = (theme) => {
    html.setAttribute('data-theme', theme);
    try { localStorage.setItem('sd_theme', theme); } catch (_) {}
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
  };
  if (themeBtn) {
    applyTheme(html.getAttribute('data-theme') || 'light');
    themeBtn.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  // Persist Manual Language Switch Choice
  document.querySelectorAll('[data-set-lang]').forEach((link) => {
    link.addEventListener('click', () => {
      const targetLang = link.getAttribute('data-set-lang');
      try {
        localStorage.setItem('sd_lang', targetLang);
        document.cookie = `sd_lang=${targetLang}; path=/; max-age=2592000; SameSite=Lax`;
      } catch (_) {}
    });
  });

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

  // Search Modal
  const searchModal = document.getElementById('search-modal');
  const openSearchBtn = document.getElementById('open-search-btn');
  const closeSearchBtn = document.getElementById('close-search-btn');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  let searchIndex = null;

  const openSearch = async () => {
    if (!searchModal) return;
    searchModal.classList.add('open');
    if (searchInput) searchInput.focus();
    if (!searchIndex) {
      try {
        const res = await fetch('/search-index.json');
        searchIndex = await res.json();
      } catch (_) {
        searchIndex = [];
      }
    }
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
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q || !searchIndex) {
        searchResults.innerHTML = '';
        return;
      }
      const matches = searchIndex
        .filter((item) => item.lang === lang && (
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.tags.join(' ').toLowerCase().includes(q)
        ))
        .slice(0, 8);
      if (matches.length === 0) {
        searchResults.innerHTML = `<p style="color:var(--ink-muted);font-size:14px;">${lang === 'hi' ? 'कोई परिणाम नहीं मिला।' : 'No matching stories found.'}</p>`;
        return;
      }
      searchResults.innerHTML = matches.map((m) => `
        <a href="${m.url}" class="wire-item">
          <div class="story-meta"><span class="meta-cat">${m.categoryLabel}</span><span>${m.dateLabel}</span></div>
          <h3>${m.title}</h3>
        </a>
      `).join('');
    });
  }

  // Interactive 5-Star Reader Rating & Feedback
  const ratingWidget = document.getElementById('rating-widget');
  if (ratingWidget) {
    const slug = ratingWidget.getAttribute('data-slug');
    const stars = ratingWidget.querySelectorAll('.star-btn');
    const feedbackBox = document.getElementById('rating-feedback');
    const submitBtn = document.getElementById('rating-submit');
    const statusEl = document.getElementById('rating-status');
    const avgEl = document.getElementById('rating-avg');
    const countEl = document.getElementById('rating-count');
    let selected = 0;

    const paintStars = (val) => {
      stars.forEach((btn) => {
        const v = Number(btn.getAttribute('data-star'));
        btn.classList.toggle('active', v <= val);
      });
    };

    try {
      const saved = JSON.parse(localStorage.getItem(`sd_rating_${slug}`) || 'null');
      if (saved && saved.stars) {
        selected = saved.stars;
        paintStars(selected);
        if (statusEl) {
          statusEl.textContent = lang === 'hi'
            ? `आपकी ${selected}★ रेटिंग सहेजी गई है। धन्यवाद!`
            : `Your ${selected}★ rating is saved. Thank you!`;
        }
      }
    } catch (_) {}

    stars.forEach((btn) => {
      btn.addEventListener('click', () => {
        selected = Number(btn.getAttribute('data-star'));
        paintStars(selected);
      });
    });

    if (submitBtn) {
      submitBtn.addEventListener('click', async () => {
        if (!selected) {
          if (statusEl) statusEl.textContent = lang === 'hi' ? 'कृपया 1 से 5 स्टार चुनें।' : 'Please select 1 to 5 stars first.';
          return;
        }
        const comment = feedbackBox ? feedbackBox.value.trim() : '';
        try {
          localStorage.setItem(`sd_rating_${slug}`, JSON.stringify({ stars: selected, comment }));
        } catch (_) {}

        try {
          const res = await fetch('/api/rate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug, rating: selected, comment, lang })
          });
          if (res.ok) {
            const data = await res.json();
            if (avgEl && data.ratingValue) avgEl.textContent = String(data.ratingValue);
            if (countEl && data.ratingCount) countEl.textContent = String(data.ratingCount);
          }
        } catch (_) {}

        if (statusEl) {
          statusEl.textContent = lang === 'hi'
            ? `धन्यवाद! आपकी ${selected}★ प्रतिक्रिया दर्ज की गई।`
            : `Thank you! Your ${selected}★ reader feedback has been recorded.`;
        }
        if (feedbackBox) feedbackBox.value = '';
      });
    }
  }

  // Copy Link & Web Share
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
      cookieBanner.classList.remove('visible');
    });
  }
})();
