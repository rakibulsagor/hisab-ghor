(function () {
  var html = document.documentElement;
  var els = Array.prototype.slice.call(document.querySelectorAll('[data-en]'));
  els.forEach(function (el) {
    el.dataset.bn = el.innerHTML;
  });

  var descEl = document.querySelector('meta[name="description"]');
  var meta = {
    bn: {
      title: document.title,
      desc: descEl ? descEl.getAttribute('content') : '',
    },
    en: {
      title: html.getAttribute('data-en-title') || document.title,
      desc: html.getAttribute('data-en-desc') || (descEl ? descEl.getAttribute('content') : ''),
    },
  };

  var langBtn = document.getElementById('langToggle');
  var themeBtn = document.getElementById('themeToggle');
  var themeColor = document.querySelector('meta[name="theme-color"]');

  function saved(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  var lang = saved('hg-lang') === 'en' ? 'en' : 'bn';
  var theme =
    saved('hg-theme') ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  function applyLang() {
    var en = lang === 'en';
    els.forEach(function (el) {
      el.innerHTML = en ? el.dataset.en : el.dataset.bn;
    });
    html.lang = en ? 'en' : 'bn';
    document.title = meta[lang].title;
    if (descEl) descEl.setAttribute('content', meta[lang].desc);
    if (langBtn) {
      langBtn.textContent = en ? 'বাং' : 'EN';
      langBtn.setAttribute('aria-label', en ? 'বাংলায় দেখুন' : 'Switch to English');
      langBtn.setAttribute('lang', en ? 'bn' : 'en');
    }
  }

  function applyTheme() {
    html.setAttribute('data-theme', theme);
    if (themeBtn) {
      var dark = theme === 'dark';
      themeBtn.setAttribute('aria-label', dark ? 'লাইট মোডে দেখুন' : 'ডার্ক মোডে দেখুন');
      themeBtn.setAttribute('title', dark ? 'Light mode' : 'Dark mode');
    }
    if (themeColor) themeColor.setAttribute('content', theme === 'dark' ? '#000000' : '#ffffff');
  }

  if (langBtn) {
    langBtn.addEventListener('click', function () {
      lang = lang === 'en' ? 'bn' : 'en';
      save('hg-lang', lang);
      applyLang();
    });
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      theme = theme === 'dark' ? 'light' : 'dark';
      save('hg-theme', theme);
      applyTheme();
    });
  }

  applyLang();
  applyTheme();

  // GitHub star count (optional; hidden if unavailable)
  var starEl = document.getElementById('ghStars');
  if (starEl && window.fetch) {
    fetch('https://api.github.com/repos/rakibulsagor/hisab-ghor')
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (repo) {
        if (repo && typeof repo.stargazers_count === 'number' && repo.stargazers_count > 0) {
          starEl.textContent = repo.stargazers_count;
          starEl.hidden = false;
        }
      })
      .catch(function () {});
  }
})();
