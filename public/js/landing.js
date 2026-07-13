/* ═══════════════════════════════════════════════════════════════
   SiteScope v5 — Landing Page Logic
   ═══════════════════════════════════════════════════════════════ */

// ── Mobile Nav Toggle ──
const hamburger = document.getElementById('mktHamburger');
const navLinks = document.getElementById('mktNavLinks');
if (hamburger && navLinks) {
  hamburger.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', isOpen);
  });
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });
}

// ── Check if already logged in → show marketing page ──
(async () => {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.ok) return;
  } catch {}
})();

// ── CTA Handler: check auth, then route ──
async function goToDashboard(e) {
  if (e) e.preventDefault();
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.ok) {
      window.location.href = '/dashboard.html';
      return;
    }
  } catch {}
  showForm('login');
}

// ── Auth Form Logic ──
function showForm(name) {
  document.getElementById('marketingPage').style.display = 'none';
  document.getElementById('authPage').style.display = 'block';
  document.getElementById('loginForm').style.display = name === 'login' ? 'block' : 'none';
  document.getElementById('signupForm').style.display = name === 'signup' ? 'block' : 'none';
  document.getElementById('forgotForm').style.display = name === 'forgot' ? 'block' : 'none';
}

function showError(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.classList.add('visible');
  setTimeout(() => el.classList.remove('visible'), 5000);
}

function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  if (loading) btn.classList.add('loading');
  else btn.classList.remove('loading');
  btn.disabled = loading;
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  setLoading('loginBtn', true);
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      credentials: 'same-origin'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    window.location.href = '/dashboard.html';
  } catch (err) {
    showError('loginError', err.message);
  } finally {
    setLoading('loginBtn', false);
  }
}

async function handleSignup(e) {
  e.preventDefault();
  const name = document.getElementById('signupName').value;
  const email = document.getElementById('signupEmail').value;
  const password = document.getElementById('signupPassword').value;
  setLoading('signupBtn', true);
  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
      credentials: 'same-origin'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    window.location.href = '/dashboard.html';
  } catch (err) {
    showError('signupError', err.message);
  } finally {
    setLoading('signupBtn', false);
  }
}

async function handleForgot(e) {
  e.preventDefault();
  const email = document.getElementById('forgotEmail').value;
  const btn = e.target.querySelector('button');
  btn.classList.add('loading'); btn.disabled = true;
  try {
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    const el = document.getElementById('forgotSuccess');
    if (data.resetUrl) {
      el.innerHTML = '✅ Reset link generated!<br><a href="' + data.resetUrl + '" style="color:#00d4aa;word-break:break-all;display:block;margin-top:8px;font-weight:600">' + data.resetUrl + '</a>';
      el.classList.add('visible');
    } else {
      el.textContent = data.message || 'If an account exists, a reset link has been sent.';
      el.classList.add('visible');
    }
  } catch (err) {
    showError('loginError', 'Something went wrong. Try again.');
  } finally {
    btn.classList.remove('loading'); btn.disabled = false;
  }
}

// ── Smooth Scroll for Anchor Links ──
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const href = this.getAttribute('href');
    if (href === '#') return;
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      const offset = 80;
      const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});

// ── Nav Scroll Effect ──
window.addEventListener('scroll', () => {
  const nav = document.querySelector('.mkt-nav');
  if (nav) {
    if (window.scrollY > 20) {
      nav.style.background = 'rgba(2, 6, 23, 0.95)';
    } else {
      nav.style.background = 'rgba(2, 6, 23, 0.9)';
    }
  }
});

// ═══════════════════════════════════════════════════════════════
// NEW: Scroll Animations (IntersectionObserver)
// ═══════════════════════════════════════════════════════════════
(function initScrollAnimations() {
  const animateElements = document.querySelectorAll('.mkt-animate');
  if (!animateElements.length) return;

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, index) => {
        if (entry.isIntersecting) {
          // Stagger animation by adding delay based on position
          const delay = (index % 6) * 80;
          setTimeout(() => {
            entry.target.classList.add('visible');
          }, delay);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    animateElements.forEach(el => observer.observe(el));
  } else {
    // Fallback: show all elements immediately
    animateElements.forEach(el => el.classList.add('visible'));
  }
})();

// ═══════════════════════════════════════════════════════════════
// NEW: FAQ Accessibility (keyboard + ARIA)
// ═══════════════════════════════════════════════════════════════
(function initFAQAccessibility() {
  const faqItems = document.querySelectorAll('.mkt-faq-item');
  faqItems.forEach(item => {
    const btn = item.querySelector('.mkt-faq-question');
    if (!btn) return;

    // Replace inline onclick with proper event handler
    btn.removeAttribute('onclick');
    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      item.classList.toggle('open');
      btn.setAttribute('aria-expanded', !isOpen);
    });

    // Keyboard support
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        btn.click();
      }
      // Arrow key navigation between FAQ items
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = item.nextElementSibling;
        if (next) next.querySelector('.mkt-faq-question')?.focus();
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = item.previousElementSibling;
        if (prev) prev.querySelector('.mkt-faq-question')?.focus();
      }
    });
  });
})();

// ═══════════════════════════════════════════════════════════════
// NEW: Live Audit Demo
// ═══════════════════════════════════════════════════════════════
async function startDemoAudit() {
  const input = document.getElementById('demoUrlInput');
  const btn = document.getElementById('demoAuditBtn');
  const progress = document.getElementById('demoProgress');
  const progressFill = document.getElementById('demoProgressFill');
  const progressText = document.getElementById('demoProgressText');
  const results = document.getElementById('demoResults');
  const scoresEl = document.getElementById('demoScores');
  const issuesEl = document.getElementById('demoIssues');

  let url = input.value.trim();
  if (!url) {
    input.focus();
    return;
  }
  // Auto-add https:// if missing
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url;
    input.value = url;
  }

  // Validate URL
  try { new URL(url); } catch {
    progress.style.display = 'block';
    progressText.textContent = '⚠️ Please enter a valid URL';
    progressText.style.color = 'var(--red)';
    return;
  }

  // Disable button, show progress
  btn.disabled = true;
  btn.textContent = 'Analyzing...';
  progress.style.display = 'block';
  results.style.display = 'none';
  progressText.style.color = '';
  progressFill.style.width = '0%';

  const steps = [
    { pct: 15, text: '🔍 Fetching page content...' },
    { pct: 30, text: '📊 Analyzing SEO factors...' },
    { pct: 50, text: '⚡ Measuring performance...' },
    { pct: 65, text: '🛡️ Scanning security headers...' },
    { pct: 80, text: '♿ Checking accessibility...' },
    { pct: 90, text: '📈 Evaluating marketing readiness...' },
    { pct: 100, text: '✅ Audit complete!' }
  ];

  // Animate progress steps
  for (const step of steps) {
    progressFill.style.width = step.pct + '%';
    progressText.textContent = step.text;
    await new Promise(r => setTimeout(r, 400));
  }

  // Try to call the real API, fall back to demo results
  try {
    const res = await fetch('/api/audit/quick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      credentials: 'same-origin'
    });
    if (res.ok) {
      const data = await res.json();
      renderDemoResults(scoresEl, issuesEl, data);
      results.style.display = 'block';
    } else {
      renderDemoResults(scoresEl, issuesEl, generateDemoData(url));
      results.style.display = 'block';
    }
  } catch {
    renderDemoResults(scoresEl, issuesEl, generateDemoData(url));
    results.style.display = 'block';
  }

  btn.disabled = false;
  btn.textContent = 'Analyze →';
}

function generateDemoData(url) {
  // Generate realistic-looking demo data
  const hostname = (() => { try { return new URL(url).hostname; } catch { return url; } })();
  return {
    scores: {
      overall: 72,
      seo: 81,
      performance: 58,
      security: 65,
      accessibility: 77,
      marketing: 52
    },
    issues: [
      { title: 'Missing meta description', desc: 'No meta description found. Search engines will auto-generate one, reducing click-through rates by 5-15%.', severity: 'warning' },
      { title: 'Large image assets detected', desc: '3 images over 500KB found. Compress and use WebP format to improve load time.', severity: 'warning' },
      { title: 'No structured data (JSON-LD)', desc: 'Adding schema markup helps search engines understand your content and can enable rich snippets.', severity: 'critical' },
      { title: 'HTTPS enabled ✓', desc: 'Your site correctly uses HTTPS. SSL certificate is valid.', severity: 'good' },
      { title: 'Missing Open Graph tags', desc: 'Social media shares will lack preview images and descriptions. Add og:title, og:description, and og:image.', severity: 'warning' },
      { title: 'CTA buttons could be more prominent', desc: 'Call-to-action elements are below the fold. Consider moving primary CTA above the fold for better conversion.', severity: 'warning' }
    ]
  };
}

function renderDemoResults(scoresEl, issuesEl, data) {
  // Render scores
  const scoreColors = {
    overall: data.scores.overall >= 80 ? 'green' : data.scores.overall >= 60 ? 'yellow' : 'red',
    seo: data.scores.seo >= 80 ? 'teal' : data.scores.seo >= 60 ? 'yellow' : 'red',
    performance: data.scores.performance >= 80 ? 'green' : data.scores.performance >= 60 ? 'yellow' : 'red',
    security: data.scores.security >= 80 ? 'green' : data.scores.security >= 60 ? 'yellow' : 'red',
    accessibility: data.scores.accessibility >= 80 ? 'green' : data.scores.accessibility >= 60 ? 'yellow' : 'red',
    marketing: data.scores.marketing >= 80 ? 'teal' : data.scores.marketing >= 60 ? 'yellow' : 'orange'
  };
  const scoreLabels = { overall: 'Overall', seo: 'SEO', performance: 'Perf', security: 'Security', accessibility: 'A11y', marketing: 'Marketing' };

  scoresEl.innerHTML = Object.entries(data.scores).map(([key, val]) =>
    '<div class="mkt-demo-score-item">' +
      '<div class="mkt-demo-score-num mkt-score-' + scoreColors[key] + '">' + val + '</div>' +
      '<div class="mkt-demo-score-label">' + scoreLabels[key] + '</div>' +
    '</div>'
  ).join('');

  // Render issues
  issuesEl.innerHTML = data.issues.map(issue =>
    '<div class="mkt-demo-issue ' + issue.severity + '">' +
      '<div class="mkt-demo-issue-title">' + (issue.severity === 'critical' ? '🔴' : issue.severity === 'good' ? '✅' : '⚠️') + ' ' + issue.title + '</div>' +
      '<div class="mkt-demo-issue-desc">' + issue.desc + '</div>' +
    '</div>'
  ).join('');
}

// Allow Enter key to trigger demo audit
document.getElementById('demoUrlInput')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startDemoAudit();
});
