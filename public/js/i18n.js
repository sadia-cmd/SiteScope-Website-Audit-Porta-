/* ═══════════════════════════════════════════════════════════════
   SiteScope v5 — i18n Multi-Language Engine (Selector-Based)
   Supports: English, Urdu (RTL), Hindi, Arabic (RTL)
   ═══════════════════════════════════════════════════════════════ */

const I18N = {
  currentLang: localStorage.getItem('sitescope-lang') || 'en',
  translations: {},

  languages: {
    en: { name: 'English', flag: '🇬🇧', dir: 'ltr' },
    ur: { name: 'اردو', flag: '🇵🇰', dir: 'rtl' },
    hi: { name: 'हिन्दी', flag: '🇮🇳', dir: 'ltr' },
    ar: { name: 'العربية', flag: '🇸🇦', dir: 'rtl' }
  },

  async init() {
    await this.loadLanguage(this.currentLang);
    this.renderSwitcher();
  },

  async loadLanguage(lang) {
    try {
      const res = await fetch(`/i18n/${lang}.json`);
      if (!res.ok) throw new Error(`Failed to load ${lang}`);
      this.translations[lang] = await res.json();
      this.currentLang = lang;
      localStorage.setItem('sitescope-lang', lang);
      this.applyTranslations();
      this.applyDirection();
    } catch (err) {
      console.warn(`i18n: Failed to load ${lang}, falling back to English`);
      if (lang !== 'en') await this.loadLanguage('en');
    }
  },

  t(path) {
    const keys = path.split('.');
    let val = this.translations[this.currentLang];
    for (const k of keys) {
      if (val && typeof val === 'object') val = val[k];
      else return null;
    }
    return val;
  },

  setText(selector, text) {
    if (!text) return;
    const el = document.querySelector(selector);
    if (!el) return;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      el.placeholder = text;
    } else {
      el.textContent = text;
    }
  },

  setHTML(selector, html) {
    if (!html) return;
    const el = document.querySelector(selector);
    if (el) el.innerHTML = html;
  },

  applyDirection() {
    const lang = this.translations[this.currentLang];
    const dir = lang?.dir || 'ltr';
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', this.currentLang);
    document.body.classList.toggle('rtl', dir === 'rtl');
    document.body.classList.toggle('ltr', dir !== 'rtl');
  },

  applyTranslations() {
    const t = (path) => this.t(path) || '';
    const tr = this.translations[this.currentLang];
    if (!tr) return;

    // ── NAV ──
    this.setText('.mkt-nav-text', t('nav.brand'));
    const navLinks = document.querySelectorAll('.mkt-nav-links a:not(.mkt-nav-cta)');
    const navKeys = ['features', 'howItWorks', 'marketingAudit', 'compare', 'faq'];
    navLinks.forEach((link, i) => { if (navKeys[i]) link.textContent = t('nav.' + navKeys[i]); });
    const cta = document.querySelector('.mkt-nav-cta');
    if (cta) cta.textContent = t('nav.launchApp');

    // ── HERO ──
    this.setText('.mkt-hero-badge', t('hero.badge'));
    // Hero title - find the h1 and replace parts
    const h1 = document.querySelector('.mkt-hero-title');
    if (h1) {
      const spans = h1.querySelectorAll('span');
      if (spans[0]) spans[0].textContent = t('hero.title1');
      if (spans[1]) spans[1].textContent = t('hero.title2');
    }
    this.setText('.mkt-hero-subtitle', t('hero.subtitle'));

    // Hero buttons
    const heroActions = document.querySelectorAll('.mkt-hero-actions a');
    if (heroActions[0]) heroActions[0].textContent = t('hero.cta1');
    if (heroActions[1]) heroActions[1].textContent = t('hero.cta2');

    // Hero trust
    const trustSpans = document.querySelectorAll('.mkt-hero-trust span');
    const trustKeys = ['trust1', 'trust2', 'trust3'];
    trustSpans.forEach((span, i) => { if (trustKeys[i]) span.textContent = t('hero.' + trustKeys[i]); });

    // ── FEATURES SECTION ──
    const featSection = document.querySelector('#features');
    if (featSection) {
      this.setText('#features .mkt-section-badge', t('features.badge'));
      const featTitle = featSection.querySelector('.mkt-section-title');
      if (featTitle) {
        featTitle.innerHTML = t('features.title1') + '<br><span class="mkt-hero-highlight">' + t('features.title2') + '</span>';
      }
      this.setText('#features .mkt-section-subtitle', t('features.subtitle'));

      // Feature cards
      const cards = featSection.querySelectorAll('.mkt-feature-card');
      const cats = ['seo', 'performance', 'security', 'accessibility', 'marketing', 'reports'];
      cards.forEach((card, i) => {
        if (!cats[i] || !tr.features?.[cats[i]]) return;
        const cat = tr.features[cats[i]];
        const h3 = card.querySelector('h3');
        if (h3) h3.textContent = cat.title;
        const p = card.querySelector('p');
        if (p) p.textContent = cat.desc;
        const lis = card.querySelectorAll('li');
        cat.items.forEach((item, j) => { if (lis[j]) lis[j].textContent = item; });
      });
    }

    // ── REPORT PREVIEW ──
    const reportSection = document.querySelector('#sample-report');
    if (reportSection && tr.report) {
      this.setText('#sample-report .mkt-section-badge', t('report.badge'));
      const rTitle = reportSection.querySelector('.mkt-section-title');
      if (rTitle) rTitle.innerHTML = t('report.title1') + '<br><span class="mkt-hero-highlight">' + t('report.title2') + '</span>';
      this.setText('#sample-report .mkt-section-subtitle', t('report.subtitle'));
    }

    // ── HOW IT WORKS ──
    const howSection = document.querySelector('#how-it-works');
    if (howSection && tr.howItWorks) {
      this.setText('#how-it-works .mkt-section-badge', t('howItWorks.badge'));
      const hTitle = howSection.querySelector('.mkt-section-title');
      if (hTitle) hTitle.innerHTML = t('howItWorks.title1') + '<br><span class="mkt-hero-highlight">' + t('howItWorks.title2') + '</span>';
      this.setText('#how-it-works .mkt-section-subtitle', t('howItWorks.subtitle'));

      const stepCards = howSection.querySelectorAll('.mkt-step-card');
      [1, 2, 3].forEach((n, i) => {
        if (stepCards[i] && tr.howItWorks['step' + n]) {
          const step = tr.howItWorks['step' + n];
          const h3 = stepCards[i].querySelector('h3');
          if (h3) h3.textContent = step.title;
          const p = stepCards[i].querySelector('p');
          if (p) p.textContent = step.desc;
        }
      });
    }

    // ── BENEFITS ──
    const benSection = document.querySelector('#benefits');
    if (benSection && tr.benefits) {
      this.setText('#benefits .mkt-section-badge', t('benefits.badge'));
      const bTitle = benSection.querySelector('.mkt-section-title');
      if (bTitle) bTitle.innerHTML = t('benefits.title1') + '<br><span class="mkt-hero-highlight">' + t('benefits.title2') + '</span>';
      const benCards = benSection.querySelectorAll('.mkt-benefit-card');
      tr.benefits.items.forEach((item, i) => {
        if (benCards[i]) {
          const h3 = benCards[i].querySelector('h3');
          if (h3) h3.textContent = item.title;
          const p = benCards[i].querySelector('p');
          if (p) p.textContent = item.desc;
        }
      });
    }

    // ── MARKETING AUDIT ──
    const mktSection = document.querySelector('#marketing-audit');
    if (mktSection && tr.marketingAudit) {
      this.setText('#marketing-audit .mkt-section-badge', t('marketingAudit.badge'));
      const mAtitle = mktSection.querySelector('.mkt-section-title');
      if (mAtitle) mAtitle.innerHTML = t('marketingAudit.title1') + '<br><span class="mkt-hero-highlight">' + t('marketingAudit.title2') + '</span>';
      this.setText('#marketing-audit .mkt-section-subtitle', t('marketingAudit.subtitle'));
      const mrCards = mktSection.querySelectorAll('.mkt-mr-card');
      tr.marketingAudit.items.forEach((item, i) => {
        if (mrCards[i]) {
          const h3 = mrCards[i].querySelector('h3');
          if (h3) h3.textContent = item.title;
          const p = mrCards[i].querySelector('p');
          if (p) p.textContent = item.desc;
        }
      });
    }

    // ── COMPARE ──
    const cmpSection = document.querySelector('#compare');
    if (cmpSection && tr.compare) {
      this.setText('#compare .mkt-section-badge', t('compare.badge'));
      const cTitle = cmpSection.querySelector('.mkt-section-title');
      if (cTitle) cTitle.innerHTML = t('compare.title1') + '<br><span class="mkt-hero-highlight">' + t('compare.title2') + '</span>';
      this.setText('#compare .mkt-section-subtitle', t('compare.subtitle'));
    }

    // ── DEMO ──
    const demoSection = document.querySelector('#live-demo');
    if (demoSection && tr.demo) {
      this.setText('#live-demo .mkt-section-badge', t('demo.badge'));
      const dTitle = demoSection.querySelector('.mkt-section-title');
      if (dTitle) dTitle.innerHTML = t('demo.title1') + '<br><span class="mkt-hero-highlight">' + t('demo.title2') + '</span>';
      this.setText('#live-demo .mkt-section-subtitle', t('demo.subtitle'));
      const demoInput = document.querySelector('#demoUrlInput');
      if (demoInput) demoInput.placeholder = t('demo.placeholder');
      const demoBtn = document.querySelector('#demoAuditBtn');
      if (demoBtn) demoBtn.textContent = t('demo.btn');
    }

    // ── TESTIMONIALS ──
    const testSection = document.querySelector('#testimonials');
    if (testSection && tr.testimonials) {
      this.setText('#testimonials .mkt-section-badge', t('testimonials.badge'));
      const tTitle = testSection.querySelector('.mkt-section-title');
      if (tTitle) tTitle.innerHTML = t('testimonials.title1') + '<br><span class="mkt-hero-highlight">' + t('testimonials.title2') + '</span>';
      const testCards = testSection.querySelectorAll('.mkt-testimonial-card');
      tr.testimonials.items.forEach((item, i) => {
        if (testCards[i]) {
          const p = testCards[i].querySelector('.mkt-testimonial-text');
          if (p) p.textContent = '"' + item.text + '"';
          const name = testCards[i].querySelector('.mkt-testimonial-name');
          if (name) name.textContent = item.name;
          const role = testCards[i].querySelector('.mkt-testimonial-role');
          if (role) role.textContent = item.role;
        }
      });
      const statItems = testSection.querySelectorAll('.mkt-stat-item');
      tr.testimonials.stats.forEach((stat, i) => {
        if (statItems[i]) {
          const num = statItems[i].querySelector('.mkt-stat-number');
          if (num) num.textContent = stat.number;
          const label = statItems[i].querySelector('.mkt-stat-label');
          if (label) label.textContent = stat.label;
        }
      });
    }

    // ── FAQ ──
    const faqSection = document.querySelector('#faq');
    if (faqSection && tr.faq) {
      this.setText('#faq .mkt-section-badge', t('faq.badge'));
      const fTitle = faqSection.querySelector('.mkt-section-title');
      if (fTitle) fTitle.innerHTML = t('faq.title1') + '<br><span class="mkt-hero-highlight">' + t('faq.title2') + '</span>';
      const faqItems = faqSection.querySelectorAll('.mkt-faq-item');
      tr.faq.items.forEach((item, i) => {
        if (faqItems[i]) {
          const qSpan = faqItems[i].querySelector('.mkt-faq-question span:first-child');
          if (qSpan) qSpan.textContent = item.q;
          const aP = faqItems[i].querySelector('.mkt-faq-answer p');
          if (aP) aP.textContent = item.a;
        }
      });
    }

    // ── CTA ──
    const ctaSection = document.querySelector('.mkt-cta-section');
    if (ctaSection && tr.cta) {
      const ctaTitle = ctaSection.querySelector('.mkt-cta-title');
      if (ctaTitle) ctaTitle.innerHTML = t('cta.title1') + '<br><span class="mkt-hero-highlight">' + t('cta.title2') + '</span>';
      this.setText('.mkt-cta-subtitle', t('cta.subtitle'));
      const ctaBtn = ctaSection.querySelector('.mkt-btn-primary');
      if (ctaBtn) ctaBtn.textContent = t('cta.btn');
      this.setText('.mkt-cta-note', t('cta.note'));
    }

    // ── FOOTER ──
    if (tr.footer) {
      this.setText('.mkt-footer-text', t('footer.desc'));
      this.setText('.mkt-footer-copy', t('footer.copy'));
      const footerHeadings = document.querySelectorAll('.mkt-footer-heading');
      if (footerHeadings[0]) footerHeadings[0].textContent = t('footer.product');
      if (footerHeadings[1]) footerHeadings[1].textContent = t('footer.resources');
      if (footerHeadings[2]) footerHeadings[2].textContent = t('footer.company');
    }

    // ── AUTH FORMS ──
    if (tr.auth) {
      // Login form
      const loginH2 = document.querySelector('#loginForm h2');
      if (loginH2) loginH2.textContent = t('auth.login.title');
      const loginSub = document.querySelector('#loginForm .auth-subtitle');
      if (loginSub) loginSub.textContent = t('auth.login.subtitle');
      const loginBtn = document.querySelector('#loginBtn .btn-label');
      if (loginBtn) loginBtn.textContent = t('auth.login.btn');

      // Signup form
      const signupH2 = document.querySelector('#signupForm h2');
      if (signupH2) signupH2.textContent = t('auth.signup.title');
      const signupSub = document.querySelector('#signupForm .auth-subtitle');
      if (signupSub) signupSub.textContent = t('auth.signup.subtitle');
      const signupBtn = document.querySelector('#signupBtn .btn-label');
      if (signupBtn) signupBtn.textContent = t('auth.signup.btn');

      // Forgot form
      const forgotH2 = document.querySelector('#forgotForm h2');
      if (forgotH2) forgotH2.textContent = t('auth.forgot.title');
      const forgotSub = document.querySelector('#forgotForm .auth-subtitle');
      if (forgotSub) forgotSub.textContent = t('auth.forgot.subtitle');
    }

    // Update switcher button
    const switcherBtn = document.querySelector('.mkt-lang-current');
    if (switcherBtn) {
      const lang = this.languages[this.currentLang];
      switcherBtn.innerHTML = lang.flag + ' ' + lang.name;
    }

    // Dispatch event
    window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: this.currentLang } }));
  },

  renderSwitcher() {
    const existing = document.querySelector('.mkt-lang-switcher');
    if (existing) existing.remove();

    const nav = document.querySelector('.mkt-nav-links');
    if (!nav) return;

    const switcher = document.createElement('div');
    switcher.className = 'mkt-lang-switcher';
    const currentLang = this.languages[this.currentLang];

    switcher.innerHTML =
      '<button class="mkt-lang-current" aria-label="Change language" aria-expanded="false">' +
        currentLang.flag + ' ' + currentLang.name +
      '</button>' +
      '<div class="mkt-lang-dropdown" role="menu">' +
        Object.entries(this.languages).map(function(entry) {
          var code = entry[0], lang = entry[1];
          return '<button class="mkt-lang-option' + (code === I18N.currentLang ? ' active' : '') +
            '" data-lang="' + code + '" role="menuitem">' + lang.flag + ' ' + lang.name + '</button>';
        }).join('') +
      '</div>';

    var cta = nav.querySelector('.mkt-nav-cta');
    if (cta) nav.insertBefore(switcher, cta);
    else nav.appendChild(switcher);

    var btn = switcher.querySelector('.mkt-lang-current');
    var dropdown = switcher.querySelector('.mkt-lang-dropdown');

    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var isOpen = dropdown.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen);
    });

    switcher.querySelectorAll('.mkt-lang-option').forEach(function(opt) {
      opt.addEventListener('click', function() {
        I18N.loadLanguage(opt.dataset.lang);
        dropdown.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', function() {
      dropdown.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    });
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() { I18N.init(); });
} else {
  I18N.init();
}

// ── Dashboard i18n Support ──
// Apply translations to elements with data-i18n-db attribute
function applyDashboardTranslations() {
  const lang = I18N.currentLang;
  const translations = I18N.translations[lang]?.dashboard;
  if (!translations) return;

  document.querySelectorAll('[data-i18n-db]').forEach(el => {
    const key = el.getAttribute('data-i18n-db');
    const val = key.split('.').reduce((o, k) => o?.[k], translations);
    if (val !== undefined && val !== null) {
      el.textContent = val;
    }
  });

  // Apply direction
  const dir = I18N.translations[lang]?.dir || 'ltr';
  document.documentElement.setAttribute('dir', dir);
  document.documentElement.setAttribute('lang', lang);
  document.body.classList.toggle('rtl', dir === 'rtl');
}

// Hook into language changes for dashboard
window.addEventListener('languageChanged', function(e) {
  applyDashboardTranslations();
});

// Auto-apply on load if on dashboard
if (document.querySelector('[data-i18n-db]')) {
  if (I18N.loaded) {
    applyDashboardTranslations();
  } else {
    window.addEventListener('DOMContentLoaded', function() {
      setTimeout(applyDashboardTranslations, 100);
    });
  }
}
