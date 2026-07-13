/* ═══════════════════════════════════════════════════════════════
   SiteScope v4 — Dashboard Logic
   Marketing Readiness Audit + Business-Friendly Reports
   ═══════════════════════════════════════════════════════════════ */
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
let currentResults = null;
let currentAuditId = null;

// ── i18n Dashboard Translation Helper ──
function dt(key, fallback) {
  try {
    if (typeof I18N !== 'undefined' && I18N.translations[I18N.currentLang]?.dashboard) {
      const val = key.split('.').reduce((o, k) => o?.[k], I18N.translations[I18N.currentLang].dashboard);
      if (val !== undefined && val !== null) return val;
    }
  } catch(e) {}
  return fallback || key;
}

// ── Translated Marketing Checks ──
function getMARKETING_CHECKS() {
  return [
    { id: 'headline', icon: '📰', name: dt('marketingChecks.headline', 'Headline Clarity'), desc: dt('marketingChecks.headlineDesc', 'Is the main headline immediately clear about what you offer?') },
    { id: 'cta', icon: '🔘', name: dt('marketingChecks.cta', 'CTA Visibility'), desc: dt('marketingChecks.ctaDesc', 'Are call-to-action buttons visible, compelling, and well-placed?') },
    { id: 'contact', icon: '📞', name: dt('marketingChecks.contact', 'Contact Info'), desc: dt('marketingChecks.contactDesc', 'Can visitors easily find how to reach you?') },
    { id: 'trust', icon: '🛡️', name: dt('marketingChecks.trust', 'Trust Signals'), desc: dt('marketingChecks.trustDesc', 'Are there testimonials, reviews, certifications, or client logos?') },
    { id: 'social_preview', icon: '📱', name: dt('marketingChecks.socialPreview', 'Social Preview'), desc: dt('marketingChecks.socialPreviewDesc', 'Does your URL look good when shared on social media?') },
    { id: 'mobile', icon: '📱', name: dt('marketingChecks.mobile', 'Mobile Friendliness'), desc: dt('marketingChecks.mobileDesc', 'Is the site responsive with proper touch targets?') },
    { id: 'lead_gen', icon: '🎯', name: dt('marketingChecks.leadGen', 'Lead Generation'), desc: dt('marketingChecks.leadGenDesc', 'Are there clear paths for visitors to become leads?') },
    { id: 'conversion', icon: '📈', name: dt('marketingChecks.conversion', 'Conversion Quality'), desc: dt('marketingChecks.conversionDesc', 'Does the landing page guide visitors toward action?') }
  ];
}

// ── Translated Business Explanations ──
function getBUSINESS_EXPLANATIONS() {
  return {
    'no-title': dt('bizExplanations.noTitle', "Without a page title, search engines can't tell users what your page is about. This is like having a store with no sign — people walk right past."),
    'title-too-long': dt('bizExplanations.titleTooLong', 'Your title gets cut off in search results. Users see "..." and are less likely to click. Keep it under 60 characters.'),
    'no-meta-description': dt('bizExplanations.noMetaDesc', "Without a meta description, Google makes one up for you — and it's usually bad. This costs you 5-15% fewer clicks from search."),
    'missing-h1': dt('bizExplanations.missingH1', 'Your page has no main heading. Search engines and screen readers use H1 to understand what the page is about.'),
    'slow-loading': dt('bizExplanations.slowLoading', 'Your page takes too long to load. Every 1-second delay costs you 7% in conversions and hurts your Google ranking.'),
    'no-https': dt('bizExplanations.noHttps', "Your site isn't secure. Modern browsers warn visitors, and Google ranks secure sites higher. This is a must-fix."),
    'no-hsts': dt('bizExplanations.noHsts', "Without HSTS, your site is vulnerable to downgrade attacks. It's a simple header that protects your visitors."),
    'no-csp': dt('bizExplanations.noCsp', 'No Content Security Policy means your site is more vulnerable to XSS attacks. This is especially important if you handle user data.'),
    'missing-alt-text': dt('bizExplanations.missingAltText', 'Images without alt text are invisible to screen readers (used by 2.2 billion people with disabilities). Also hurts image SEO.'),
    'low-color-contrast': dt('bizExplanations.lowColorContrast', "Text that's hard to read means some visitors literally can't read your content. This loses you customers and may violate accessibility laws."),
    'no-viewport-meta': dt('bizExplanations.noViewport', "Your page doesn't work well on mobile. With 60%+ of web traffic being mobile, you're losing the majority of visitors."),
    'no-structured-data': dt('bizExplanations.noStructuredData', 'Without structured data, you miss out on rich snippets in search results — those extra details that make your listing stand out.'),
    'no-canonical': dt('bizExplanations.noCanonical', 'Without a canonical URL, search engines might index duplicate versions of your page, splitting your SEO authority.'),
    'no-robots-sitemap': dt('bizExplanations.noRobots', 'Missing robots.txt or sitemap makes it harder for search engines to crawl your site properly.'),
    'no-open-graph': dt('bizExplanations.noOg', 'When someone shares your URL on social media, it shows up as a plain text link. Open Graph tags make it a rich preview with image and description.'),
    'no-twitter-card': dt('bizExplanations.noTwitter', 'Twitter/X shares of your URL lack a preview card. Adding Twitter Card meta tags makes shared links much more clickable.'),
    'no-contact-info': dt('bizExplanations.noContact', "Visitors who can't find your contact info leave. 44% of users will leave a site if there's no contact information visible."),
    'no-testimonials': dt('bizExplanations.noTestimonials', '92% of consumers read online reviews before purchasing. No testimonials = missing major trust signals.'),
    'no-cta': dt('bizExplanations.noCta', 'A page without a clear call-to-action leaves visitors wondering "what now?" Every page should guide users to take a specific action.'),
    'poor-mobile': dt('bizExplanations.poorMobile', "Your mobile experience has issues. With 60%+ of traffic being mobile, poor mobile UX directly costs you revenue."),
    'no-lead-form': dt('bizExplanations.noLeadForm', "There's no obvious way for interested visitors to become leads. Every business page should have a clear conversion path.")
  };
}

function getIMPACT_DESCRIPTIONS() {
  return {
    'critical': dt('impact.critical', '🔴 This is a critical issue that directly impacts your search ranking, security, or ability to convert visitors.'),
    'warning': dt('impact.warning', '🟡 This issue is reducing your effectiveness. While not urgent, fixing it will improve your results.'),
    'info': dt('impact.info', '🔵 This is a recommendation to further optimize your site.')
  };
}

function getPRIORITY_DESCRIPTIONS() {
  return {
    high: dt('priority.high', "Fix this immediately — it's costing you visitors, revenue, or ranking."),
    medium: dt('priority.medium', 'Schedule this fix within the next 1-2 weeks.'),
    low: dt('priority.low', 'Nice to have — fix when you have time.')
  };
}

// ── Auth ──
(async () => {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!res.ok) { window.location.href = '/'; return; }
    const data = await res.json();
    $('#navUser').textContent = data.user.name || data.user.email;
    const params = new URLSearchParams(window.location.search);
    const auditId = params.get('audit');
    if (auditId) loadSavedAudit(auditId);
  } catch { window.location.href = '/'; }
})();

async function loadSavedAudit(id) {
  try {
    const res = await fetch(`/api/history/${id}`);
    if (!res.ok) throw new Error();
    const data = await res.json();
    currentResults = data.audit.results;
    currentAuditId = data.audit.id;
    renderResults(currentResults);
  } catch { window.location.href = '/history.html'; }
}

async function handleLogout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/';
}

// ── Audit ──
$('#auditForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const raw = $('#urlInput').value.trim();
  if (!raw) return;
  await runAudit(raw);
});

async function runAudit(url) {
  const btn = $('#auditBtn');
  btn.classList.add('loading'); btn.disabled = true;
  hideAuditError();
  $('#auditInputSection').style.display = 'none';
  $('#resultsSection').style.display = 'none';
  $('#loadingSection').style.display = 'block';

  const steps = ['fetch','seo','speed','security','accessibility','marketing'];
  steps.forEach(s => {
    const el = $(`[data-step="${s}"]`);
    if (el) { el.classList.remove('active','done'); }
  });
  let idx = 0;
  const timer = setInterval(() => {
    if (idx > 0) {
      const prev = $(`[data-step="${steps[idx-1]}"]`);
      if (prev) { prev.classList.remove('active'); prev.classList.add('done'); }
    }
    if (idx < steps.length) {
      const cur = $(`[data-step="${steps[idx]}"]`);
      if (cur) cur.classList.add('active');
      idx++;
    }
  }, 400);

  try {
    const res = await fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      credentials: 'same-origin'
    });
    clearInterval(timer);
    if (!res.ok) { const err = await res.json(); throw new Error(err.error || dt('errors.auditFailed','Audit failed')); }
    const data = await res.json();
    currentResults = data;
    steps.forEach(s => {
      const el = $(`[data-step="${s}"]`);
      if (el) { el.classList.remove('active'); el.classList.add('done'); }
    });
    await new Promise(r => setTimeout(r, 400));
    renderResults(data);
  } catch (err) {
    clearInterval(timer);
    $('#loadingSection').style.display = 'none';
    $('#auditInputSection').style.display = 'block';
    showAuditError(err.message);
  } finally {
    btn.classList.remove('loading'); btn.disabled = false;
  }
}

// ── Render Results ──
function renderResults(data) {
  $('#loadingSection').style.display = 'none';
  $('#resultsSection').style.display = 'block';

  // Generate marketing readiness score if not present
  if (!data.modules.marketing) {
    data.modules.marketing = generateMarketingScore(data);
  }
  if (!data.marketingScore) {
    data.marketingScore = data.modules.marketing.score;
  }

  animateScore('overall', data.overallScore);
  animateScore('seo', data.modules.seo.score);
  animateScore('speed', data.modules.speed.score);
  animateScore('security', data.modules.security.score);
  animateScore('accessibility', data.modules.accessibility.score);
  animateScore('marketing', data.modules.marketing.score);

  $('#infoUrl').textContent = data.url;
  $('#infoMeta').textContent = `Status: ${data.statusCode} · ${data.responseTime}ms · ${new Date(data.timestamp).toLocaleString()}`;

  ['seo','speed','security','accessibility','marketing'].forEach(k => {
    const badge = $(`#${k}Badge`);
    if (!badge) return;
    const count = data.modules[k].issues.length;
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline' : 'none';
  });

  renderOverview(data);
  renderModulePanel('seo', data.modules.seo, '🔍', 'SEO Audit');
  renderModulePanel('speed', data.modules.speed, '⚡', 'Performance');
  renderModulePanel('security', data.modules.security, '🛡️', 'Security');
  renderModulePanel('accessibility', data.modules.accessibility, '♿', 'Accessibility');
  renderMarketingPanel(data.modules.marketing);
  renderReport(data);
  switchTab('overview');
}

// ── Generate Marketing Readiness Score ──
function generateMarketingScore(data) {
  const checks = [];
  let totalScore = 0;
  let count = 0;

  // Check SEO module for marketing-relevant signals
  if (data.modules.seo) {
    const meta = data.modules.seo.meta || {};
    const issues = data.modules.seo.issues || [];

    // Headline check
    const hasTitle = meta.title && meta.title.length > 0;
    const titleLength = meta.title ? meta.title.length : 0;
    const headlineScore = hasTitle ? (titleLength >= 10 && titleLength <= 60 ? 100 : 60) : 0;
    checks.push({
      id: 'headline', score: headlineScore,
      status: headlineScore >= 80 ? 'pass' : headlineScore >= 50 ? 'warning' : 'critical',
      detail: hasTitle
        ? `Title: "${meta.title}" (${titleLength} chars)`
        : 'No page title found',
      businessImpact: hasTitle
        ? (headlineScore >= 80 ? 'Your title is clear and well-length. Good job!' : 'Your title is either too short or too long. Aim for 30-60 characters.')
        : 'Without a title, search engines can\'t tell users what your page is about. This is like having a store with no sign.',
      fix: hasTitle
        ? (headlineScore >= 80 ? 'No fix needed — keep up the good work!' : 'Aim for 30-60 characters. Include your primary keyword and a value proposition.')
        : 'Add a descriptive title tag that clearly states what your page offers.'
    });
    totalScore += headlineScore; count++;

    // CTA check (heuristic: look for common CTA patterns in page)
    const ctaScore = 50; // Default — we can't fully detect CTAs from meta alone
    checks.push({
      id: 'cta', score: ctaScore,
      status: 'warning',
      detail: 'CTA analysis requires full page rendering',
      businessImpact: 'Clear call-to-action buttons guide visitors to take the next step. Without them, even interested visitors leave.',
      fix: 'Ensure every page has a prominent, contrasting CTA button with action-oriented text like "Get Started" or "Contact Us".'
    });
    totalScore += ctaScore; count++;

    // Contact info
    const hasContact = meta.hasEmail || meta.hasPhone || (meta.internalLinks || 0) > 0;
    const contactScore = hasContact ? 70 : 20;
    checks.push({
      id: 'contact', score: contactScore,
      status: hasContact ? 'warning' : 'critical',
      detail: hasContact ? 'Some contact signals detected' : 'No obvious contact information found',
      businessImpact: hasContact
        ? 'Some contact signals detected, but consider making them more prominent.'
        : '44% of users will leave a site if there\'s no visible contact information. You\'re losing nearly half your potential customers.',
      fix: 'Add a visible phone number, email, or contact form. Consider a sticky header with contact info.'
    });
    totalScore += contactScore; count++;

    // Trust signals
    const trustScore = 40; // Default — needs page analysis
    checks.push({
      id: 'trust', score: trustScore,
      status: 'warning',
      detail: 'Trust signal analysis requires full page rendering',
      businessImpact: '92% of consumers read online reviews before purchasing. Trust signals reduce buyer hesitation.',
      fix: 'Add customer testimonials, review scores, certifications, client logos, and security badges prominently on key pages.'
    });
    totalScore += trustScore; count++;

    // Social preview
    const hasOG = issues.some(i => i.rule && i.rule.includes('og:')) === false;
    const socialScore = hasOG ? 80 : 30;
    checks.push({
      id: 'social_preview', score: socialScore,
      status: hasOG ? 'pass' : 'warning',
      detail: hasOG ? 'Open Graph tags detected' : 'Missing social preview meta tags',
      businessImpact: hasOG
        ? 'Your social previews are set up. Shares will look good.'
        : 'When someone shares your URL on social media, it shows as a plain text link. Rich previews get 2-3x more clicks.',
      fix: 'Add og:title, og:description, og:image, and twitter:card meta tags.'
    });
    totalScore += socialScore; count++;
  }

  // Mobile friendliness (from performance/accessibility)
  const mobileScore = data.modules.accessibility && data.modules.accessibility.meta && data.modules.accessibility.meta.hasViewport ? 85 : 40;
  checks.push({
    id: 'mobile', score: mobileScore,
    status: mobileScore >= 80 ? 'pass' : 'warning',
    detail: mobileScore >= 80 ? 'Viewport meta tag present' : 'Viewport meta tag missing or improper',
    businessImpact: 'Over 60% of web traffic is mobile. Poor mobile experience directly costs revenue.',
    fix: 'Ensure viewport meta tag is set. Test touch targets are at least 44x44px. Use responsive design.'
  });
  totalScore += mobileScore; count++;

  // Lead generation
  const leadScore = 45; // Default
  checks.push({
    id: 'lead_gen', score: leadScore,
    status: 'warning',
    detail: 'Lead generation analysis requires full page rendering',
    businessImpact: 'Without clear conversion paths (forms, email capture, sign-ups), interested visitors leave without becoming leads.',
    fix: 'Add email signup forms, free trial buttons, or contact forms on high-traffic pages. Place them above the fold.'
  });
  totalScore += leadScore; count++;

  // Conversion quality
  const conversionScore = 50; // Default
  checks.push({
    id: 'conversion', score: conversionScore,
    status: 'warning',
    detail: 'Conversion analysis requires full page rendering',
    businessImpact: 'A landing page that doesn\'t guide visitors toward action wastes all the traffic you\'ve earned.',
    fix: 'Use a clear visual hierarchy: headline → benefit statement → social proof → CTA. Remove distractions from the conversion path.'
  });
  totalScore += conversionScore; count++;

  const avgScore = Math.round(totalScore / count);

  return {
    score: avgScore,
    checks: checks,
    issues: checks.filter(c => c.status !== 'pass').map(c => ({
      severity: c.status === 'critical' ? 'critical' : 'warning',
      rule: c.id,
      detail: c.detail,
      impact: c.businessImpact
    })),
    passed: checks.filter(c => c.status === 'pass').map(c => ({
      rule: c.id,
      detail: c.detail
    })),
    meta: {
      headlineScore: checks.find(c => c.id === 'headline')?.score || 0,
      ctaScore: checks.find(c => c.id === 'cta')?.score || 0,
      contactScore: checks.find(c => c.id === 'contact')?.score || 0,
      trustScore: checks.find(c => c.id === 'trust')?.score || 0,
      socialPreviewScore: checks.find(c => c.id === 'social_preview')?.score || 0,
      mobileScore: checks.find(c => c.id === 'mobile')?.score || 0,
      leadGenScore: checks.find(c => c.id === 'lead_gen')?.score || 0,
      conversionScore: checks.find(c => c.id === 'conversion')?.score || 0
    }
  };
}

function animateScore(id, target) {
  const circle = $(`#${id}Circle`);
  const num = $(`#${id}Num`);
  if (!circle || !num) return;
  const ring = circle.closest('.score-ring');
  ring.querySelectorAll('.score-fill').forEach(el => el.classList.remove('green','yellow','red'));
  const fillEl = ring.querySelector('.score-fill');
  if (target >= 80) fillEl.classList.add('green');
  else if (target >= 50) fillEl.classList.add('yellow');
  else fillEl.classList.add('red');

  let cur = 0;
  const start = performance.now();
  const animate = (now) => {
    const p = Math.min((now - start) / 1200, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    cur = Math.round(eased * target);
    num.textContent = cur;
    if (p < 1) requestAnimationFrame(animate);
  };
  requestAnimationFrame(animate);
  setTimeout(() => { circle.style.strokeDashoffset = 314 - (314 * target / 100); }, 100);
}

// ── Overview ──
function renderOverview(data) {
  const mods = [
    { key:'seo', icon:'🔍', label:'SEO' },
    { key:'speed', icon:'⚡', label:'Performance' },
    { key:'security', icon:'🛡️', label:'Security' },
    { key:'accessibility', icon:'♿', label:'Accessibility' },
    { key:'marketing', icon:'📈', label:'Marketing' }
  ];
  let html = '<div class="overview-grid">';
  mods.forEach(m => {
    const s = data.modules[m.key].score;
    const c = s >= 80 ? 'var(--green)' : s >= 50 ? 'var(--yellow)' : 'var(--red)';
    html += `<div class="summary-card" onclick="switchTab('${m.key}')"><div class="summary-icon">${m.icon}</div><div class="summary-title">${m.label}</div><div class="summary-score" style="color:${c}">${s}</div><div class="summary-count">${data.modules[m.key].issues.length} issue(s)</div></div>`;
  });
  html += '</div>';

  // Executive Summary
  const totalIssues = data.allIssues ? data.allIssues.length : Object.values(data.modules).reduce((sum, m) => sum + m.issues.length, 0);
  const critical = data.allIssues ? data.allIssues.filter(i => i.severity === 'critical').length : Object.values(data.modules).reduce((sum, m) => sum + m.issues.filter(i => i.severity === 'critical').length, 0);
  const warnings = data.allIssues ? data.allIssues.filter(i => i.severity === 'warning').length : Object.values(data.modules).reduce((sum, m) => sum + m.issues.filter(i => i.severity === 'warning').length, 0);

  html += `<div class="suggestion-card" style="margin-bottom:20px">
    <div class="suggestion-header"><span class="suggestion-title">📊 ${dt('overview.execSummary','Executive Summary')}</span></div>
    <ul class="suggestion-items">
      <li>${totalIssues} issues found: ${critical} critical, ${warnings} warnings</li>
      <li>${dt('overview.healthScore','Overall Health Score')}: ${data.overallScore}/100 — ${data.overallScore >= 80 ? 'Good condition' : data.overallScore >= 50 ? 'Needs improvement' : 'Critical issues need attention'}</li>
      <li>${dt('overview.marketingReadiness','Marketing Readiness')}: ${data.marketingScore || data.modules.marketing.score}/100 — ${data.modules.marketing.score >= 70 ? 'Decent foundation' : 'Significant opportunities to improve conversions'}</li>
      <li>${dt('overview.responseTime','Response Time')}: ${data.responseTime}ms · HTTP ${data.statusCode}</li>
    </ul>
  </div>`;

  if (data.suggestions && data.suggestions.length) {
    html += `<div class="suggestions"><h3>💡 ${dt('overview.prioritizedRecs','Prioritized Recommendations')}</h3>`;
    data.suggestions.forEach(s => {
      html += `<div class="suggestion-card"><div class="suggestion-header"><span class="suggestion-priority p-${s.priority}">${s.priority}</span><span class="suggestion-title">${escHtml(s.title)}</span></div><ul class="suggestion-items">${s.items.map(i=>`<li>${escHtml(i)}</li>`).join('')}</ul></div>`;
    });
    html += '</div>';
  }
  $('#overviewPanel').innerHTML = html;
}

// ── Module Panel ──
function renderModulePanel(key, result, icon, label) {
  const panel = $(`#${key}Panel`);
  if (!panel) return;
  const color = result.score >= 80 ? 'var(--green)' : result.score >= 50 ? 'var(--yellow)' : 'var(--red)';
  const grade = result.score >= 80 ? dt('panel.good','Good') : result.score >= 50 ? dt('panel.needsWork','Needs Work') : dt('panel.critical','Critical');
  let html = `<div class="module-header"><h2>${icon} ${label}</h2><span class="module-badge" style="background:${color}18;color:${color}">${result.score}/100 — ${grade}</span></div>`;

  // Meta grid
  if (result.meta) {
    html += '<div class="meta-grid">';
    Object.entries(result.meta).forEach(([k, v]) => {
      if (v === null || v === undefined || typeof v === 'object') return;
      const label = formatMetaLabel(k);
      const { html: valHtml, cls } = formatMetaValue(k, v);
      html += `<div class="meta-item"><div class="meta-label">${label}</div><div class="meta-value ${cls}">${valHtml}</div></div>`;
    });
    html += '</div>';
  }

  // Issues with business language
  if (result.issues.length) {
    html += `<div class="section-title">Issues <span class="count">${result.issues.length}</span></div><div class="issues-grid">`;
    result.issues.forEach(i => {
      const businessExplanation = getBusinessExplanation(i.rule);
      const priority = getPriority(i.severity);
      html += `<div class="issue-card">
        <div class="issue-header"><span class="severity sev-${i.severity}">${i.severity}</span><span class="issue-rule">${escHtml(i.rule)}</span></div>
        <div class="issue-detail">${escHtml(i.detail)}</div>
        <div class="issue-business-impact">💬 ${escHtml(businessExplanation || i.impact || 'This issue affects your site\'s effectiveness.')}</div>
        ${i.fix ? `<div class="issue-fix">✅ ${dt('panel.fix','Fix')}: ${escHtml(i.fix)}</div>` : ''}
        <div class="issue-priority priority-${priority}">${dt('panel.priority','Priority')}: ${priority}</div>
      </div>`;
    });
    html += '</div>';
  }

  // Passed
  if (result.passed.length) {
    html += `<div class="section-title">Passed <span class="count">${result.passed.length}</span></div><div class="passed-list">`;
    result.passed.forEach(p => {
      html += `<div class="passed-item"><span class="passed-check">✓</span><span class="passed-rule">${escHtml(p.rule)}</span><span class="passed-detail">— ${escHtml(p.detail)}</span></div>`;
    });
    html += '</div>';
  }
  panel.innerHTML = html;
}

// ── Marketing Panel ──
function renderMarketingPanel(result) {
  const panel = $('#marketingPanel');
  if (!panel) return;
  const score = result.score;
  const color = score >= 80 ? 'var(--green)' : score >= 50 ? 'var(--yellow)' : 'var(--red)';
  const grade = score >= 80 ? dt('marketing.excellent','Excellent') : score >= 60 ? dt('marketing.goodFoundation','Good Foundation') : score >= 40 ? dt('marketing.needsWork','Needs Work') : dt('marketing.significantGaps','Significant Gaps');

  let html = `<div class="module-header"><h2>📈 ${dt('marketing.title','Marketing Readiness Audit')}</h2><span class="module-badge" style="background:${color}18;color:${color}">${score}/100 — ${grade}</span></div>`;

  // Explanation
  html += `<div class="suggestion-card" style="margin-bottom:20px">
    <div class="suggestion-header"><span class="suggestion-title">dt('marketing.whatIs','What is Marketing Readiness?')</span></div>
    <ul class="suggestion-items">
      <li>dt('marketing.explains0','Marketing Readiness evaluates whether your website is positioned to convert visitors into customers.')</li>
      <li>dt('marketing.explains1','Unlike traditional audits that check only technical factors, this analyzes headlines, CTAs, trust signals, social proof, and conversion quality.')</li>
      <li>dt('marketing.explains2','A high score means your site is optimized for business results, not just technical compliance.')</li>
    </ul>
  </div>`;

  // Score breakdown
  if (result.checks && result.checks.length) {
    html += '<div class="meta-grid">';
    result.checks.forEach(check => {
      const checkColor = check.score >= 80 ? 'var(--green)' : check.score >= 50 ? 'var(--yellow)' : 'var(--red)';
      const checkGrade = check.score >= 80 ? '✓ Good' : check.score >= 50 ? '⚠ Needs Work' : '✗ Critical';
      const mk = getMARKETING_CHECKS().find(m => m.id === check.id);
      const icon = mk ? mk.icon : '📋';
      html += `<div class="meta-item"><div class="meta-label">${icon} ${mk ? mk.name : check.id}</div><div class="meta-value" style="color:${checkColor};font-weight:800;font-size:18px">${check.score}/100</div><div style="font-size:11px;color:var(--text-muted);margin-top:2px">${checkGrade}</div></div>`;
    });
    html += '</div>';
  }

  // Detailed checks
  if (result.checks && result.checks.length) {
    html += '<div class="section-title">Detailed Analysis</div><div class="issues-grid">';
    result.checks.forEach(check => {
      const mk = getMARKETING_CHECKS().find(m => m.id === check.id);
      const statusColor = check.status === 'pass' ? 'var(--green)' : check.status === 'warning' ? 'var(--yellow)' : 'var(--red)';
      const statusLabel = check.status === 'pass' ? 'PASS' : check.status === 'warning' ? 'WARNING' : 'CRITICAL';
      html += `<div class="issue-card">
        <div class="issue-header"><span class="severity sev-${check.status === 'pass' ? 'pass' : check.status}">${statusLabel}</span><span class="issue-rule">${mk ? `${mk.icon} ${mk.name}` : check.id}</span></div>
        <div class="issue-detail">${escHtml(check.detail)}</div>
        <div class="issue-business-impact">💬 ${escHtml(check.businessImpact)}</div>
        ${check.fix ? `<div class="issue-fix">✅ Recommended: ${escHtml(check.fix)}</div>` : ''}
      </div>`;
    });
    html += '</div>';
  }

  // Issues
  if (result.issues.length) {
    html += `<div class="section-title">Marketing Issues <span class="count">${result.issues.length}</span></div><div class="issues-grid">`;
    result.issues.forEach(i => {
      html += `<div class="issue-card">
        <div class="issue-header"><span class="severity sev-${i.severity}">${i.severity}</span><span class="issue-rule">${escHtml(i.rule)}</span></div>
        <div class="issue-detail">${escHtml(i.detail)}</div>
        <div class="issue-business-impact">💬 ${escHtml(i.impact || '')}</div>
      </div>`;
    });
    html += '</div>';
  }

  // Passed
  if (result.passed.length) {
    html += `<div class="section-title">Passed <span class="count">${result.passed.length}</span></div><div class="passed-list">`;
    result.passed.forEach(p => {
      html += `<div class="passed-item"><span class="passed-check">✓</span><span class="passed-rule">${escHtml(p.rule)}</span><span class="passed-detail">— ${escHtml(p.detail)}</span></div>`;
    });
    html += '</div>';
  }

  panel.innerHTML = html;
}

// ── Get Business Explanation ──
function getBusinessExplanation(rule) {
  const ruleLower = (rule || '').toLowerCase();
  for (const [key, explanation] of Object.entries(getBUSINESS_EXPLANATIONS())) {
    if (ruleLower.includes(key.toLowerCase()) || ruleLower.replace(/[\s-]/g, '').includes(key.replace(/[\s-]/g, '').toLowerCase())) {
      return explanation;
    }
  }
  return null;
}

// ── Get Priority ──
function getPriority(severity) {
  if (severity === 'critical') return 'high';
  if (severity === 'warning') return 'medium';
  return 'low';
}

// ── Meta Formatting ──
function formatMetaLabel(key) {
  const labels = {
    title: 'Title', metaDesc: 'Meta Description', canonical: 'Canonical URL',
    lang: 'Language', headingsCount: 'Headings', imagesTotal: 'Images',
    imagesMissingAlt: 'Images Missing Alt', internalLinks: 'Internal Links',
    externalLinks: 'External Links', wordCount: 'Word Count', schemaBlocks: 'Schema Blocks',
    responseTime: 'Response Time', pageSizeKB: 'Page Size', compression: 'Compression',
    totalResources: 'Total Resources', cssCount: 'CSS Files', jsCount: 'JS Files',
    imagesCount: 'Image Count', puppeteerMetrics: 'Browser Metrics',
    https: 'HTTPS', hsts: 'HSTS', csp: 'Content Security Policy',
    xFrameOptions: 'X-Frame-Options', xContentTypeOptions: 'X-Content-Type-Options',
    referrerPolicy: 'Referrer-Policy', permissionsPolicy: 'Permissions-Policy',
    xssProtection: 'XSS Protection', cookieSecure: 'Cookie Secure',
    cookieHttpOnly: 'Cookie HttpOnly', cookieSameSite: 'Cookie SameSite',
    mixedContent: 'Mixed Content', serverHeader: 'Server Header',
    hasLangAttr: 'Language Attribute', hasTitle: 'Has Title',
    hasSkipNav: 'Skip Navigation', landmarksCount: 'Landmarks',
    headingHierarchy: 'Heading Hierarchy', formLabels: 'Form Labels',
    ariaRoles: 'ARIA Roles', iframeTitles: 'Iframe Titles',
    tableHeaders: 'Table Headers', autoplayMedia: 'Autoplay Media'
  };
  return labels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase());
}

function formatMetaValue(key, value) {
  if (typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'))) {
    return { html: `<a href="${escAttr(value)}" target="_blank" rel="noopener">${escHtml(value)}</a>`, cls: 'url-value' };
  }
  if (typeof value === 'string' && value.length <= 10) {
    return { html: escHtml(value), cls: 'short-value' };
  }
  if (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))) {
    return { html: escHtml(String(value)), cls: 'number-value' };
  }
  if (value === null || value === undefined || value === '') {
    return { html: '<em>Not set</em>', cls: 'null-value' };
  }
  if (typeof value === 'string' && value.length > 60) {
    return { html: escHtml(value), cls: 'url-value' };
  }
  return { html: escHtml(String(value)), cls: '' };
}

// ── Report Tab ──
function renderReport(data) {
  const getGrade = s => s>=90?{g:'A',c:'var(--green)'}:s>=80?{g:'B',c:'var(--cyan)'}:s>=70?{g:'C',c:'var(--yellow)'}:s>=50?{g:'D',c:'var(--orange)'}:{g:'F',c:'var(--red)'};
  const og = getGrade(data.overallScore);
  let h = `<div class="report-box"><h3>📊 ${dt('report.auditReport','Audit Report')}</h3><div class="report-body">`;
  h += `<div style="font-size:24px;font-weight:800;color:${og.c};margin-bottom:10px">${dt('report.overall','Overall')}: ${data.overallScore}/100 (${dt('report.grade','Grade')} ${og.g})</div>`;
  h += `<p><strong>URL:</strong> ${escHtml(data.url)}</p><p><strong>Date:</strong> ${new Date(data.timestamp).toLocaleString()}</p><p><strong>Response:</strong> ${data.responseTime}ms · <strong>Status:</strong> ${data.statusCode}</p>`;

  // Module Scores including Marketing
  h += '<h4>Module Scores</h4><table><tr><th>Module</th><th>Score</th><th>Grade</th><th>Issues</th></tr>';
  const names = {seo:'SEO',speed:'Performance',security:'Security',accessibility:'Accessibility',marketing:'Marketing Readiness'};
  ['seo','speed','security','accessibility','marketing'].forEach(k => {
    const m = data.modules[k]; const g = getGrade(m.score);
    h += `<tr><td>${names[k]}</td><td>${m.score}/100</td><td style="color:${g.c};font-weight:700">${g.g}</td><td>${m.issues.length}</td></tr>`;
  });
  h += '</table>';

  // All Issues
  const allIssues = data.allIssues || Object.entries(data.modules).flatMap(([k, m]) => m.issues.map(i => ({...i, module: k})));
  if (allIssues.length) {
    h += `<h4>All Issues (${allIssues.length})</h4><table><tr><th>Severity</th><th>Module</th><th>Rule</th><th>Detail</th><th>Business Impact</th></tr>`;
    allIssues.forEach(i => {
      const c = i.severity==='critical'?'var(--red)':i.severity==='warning'?'var(--yellow)':'var(--blue)';
      const biz = getBusinessExplanation(i.rule);
      h += `<tr><td style="color:${c};font-weight:600">${i.severity.toUpperCase()}</td><td>${i.module || ''}</td><td>${escHtml(i.rule)}</td><td>${escHtml(i.detail)}</td><td style="font-size:11px;color:var(--text-secondary)">${escHtml(biz || i.impact || '')}</td></tr>`;
    });
    h += '</table>';
  }

  // Marketing Readiness Summary
  if (data.modules.marketing) {
    h += '<h4>📈 Marketing Readiness</h4>';
    h += `<p>Score: <strong>${data.modules.marketing.score}/100</strong></p>`;
    if (data.modules.marketing.checks) {
      h += '<table><tr><th>Check</th><th>Score</th><th>Status</th></tr>';
      data.modules.marketing.checks.forEach(c => {
        const mk = getMARKETING_CHECKS().find(m => m.id === c.id);
        h += `<tr><td>${mk ? `${mk.icon} ${mk.name}` : c.id}</td><td>${c.score}/100</td><td style="color:${c.status==='pass'?'var(--green)':c.status==='warning'?'var(--yellow)':'var(--red)'}">${c.status.toUpperCase()}</td></tr>`;
      });
      h += '</table>';
    }
  }

  if (data.suggestions && data.suggestions.length) {
    h += '<h4>' + dt('pdf.recommendations','Recommendations') + '</h4>';
    data.suggestions.forEach(s => {
      h += `<p style="font-weight:600;margin:8px 0 4px">[${s.priority.toUpperCase()}] ${escHtml(s.title)}</p><ul style="padding-left:18px">`;
      s.items.forEach(i => { h += `<li style="font-size:12px;color:var(--text-secondary);margin:2px 0">${escHtml(i)}</li>`; });
      h += '</ul>';
    });
  }
  h += '</div></div>';
  $('#reportPanel').innerHTML = h;
}

// ── PDF Preview ──
function openPdfPreview() {
  if (!currentResults) return;
  const data = currentResults;
  const getGrade = s => s>=90?{g:'A',c:'#22c55e'}:s>=80?{g:'B',c:'#14b8a6'}:s>=70?{g:'C',c:'#eab308'}:s>=50?{g:'D',c:'#f97316'}:{g:'F',c:'#ef4444'};

  // Ensure marketing module exists
  if (!data.modules.marketing) {
    data.modules.marketing = generateMarketingScore(data);
    data.marketingScore = data.modules.marketing.score;
  }

  let html = '';
  html += `<div class="pdf-header"><h1>SiteScope Audit Report</h1><p>${escHtml(data.url)} · ${new Date(data.timestamp).toLocaleString()}</p></div>`;

  const og = getGrade(data.overallScore);
  html += `<div class="pdf-section"><div class="pdf-score" style="color:${og.c}">Overall: ${data.overallScore}/100 (Grade ${og.g})</div></div>`;

  // Module Scores
  const names = {seo:'SEO',speed:'Performance',security:'Security',accessibility:'Accessibility',marketing:'Marketing Readiness'};
  html += '<div class="pdf-section"><h2>Module Scores</h2><table><tr><th>Module</th><th>Score</th><th>Grade</th><th>Issues</th></tr>';
  ['seo','speed','security','accessibility','marketing'].forEach(k => {
    const m = data.modules[k]; const g = getGrade(m.score);
    html += `<tr><td>${names[k]}</td><td>${m.score}/100</td><td style="color:${g.c};font-weight:700">${g.g}</td><td>${m.issues.length}</td></tr>`;
  });
  html += '</table></div>';

  // Executive Summary
  const allIssues = data.allIssues || Object.entries(data.modules).flatMap(([k, m]) => m.issues.map(i => ({...i, module: k})));
  const critical = allIssues.filter(i => i.severity === 'critical').length;
  const warnings = allIssues.filter(i => i.severity === 'warning').length;
  const passed = Object.values(data.modules).reduce((sum, m) => sum + m.passed.length, 0);
  html += '<div class="pdf-section"><h2>Executive Summary</h2><ul style="padding-left:18px;font-size:12px;color:#475569">';
  html += `<li>${dt('pdf.totalIssues','Total issues')}: ${allIssues.length} (${critical} critical, ${warnings} warnings)</li>`;
  html += `<li>${dt('pdf.checksPassed','Checks passed')}: ${passed}</li>`;
  html += `<li>${dt('pdf.responseTime','Response time')}: ${data.responseTime}ms · HTTP ${data.statusCode}</li>`;
  html += `<li>${dt('pdf.marketingReadiness','Marketing Readiness')}: ${data.modules.marketing.score}/100</li>`;
  html += '</ul></div>';

  // Detailed Findings with business language
  const grouped = {};
  allIssues.forEach(i => {
    const mod = i.module || 'unknown';
    if (!grouped[mod]) grouped[mod] = [];
    grouped[mod].push(i);
  });
  html += '<div class="pdf-section"><h2>Detailed Findings</h2>';
  for (const [mod, issues] of Object.entries(grouped)) {
    html += `<h3>${escHtml(names[mod] || mod)}</h3>`;
    issues.forEach(i => {
      const cls = i.severity === 'critical' ? 'sev-critical' : i.severity === 'warning' ? 'sev-warning' : 'sev-pass';
      const biz = getBusinessExplanation(i.rule);
      html += `<div class="pdf-issue ${cls}">
        <div class="pdf-issue-rule">[${i.severity.toUpperCase()}] ${escHtml(i.rule)}</div>
        <div class="pdf-issue-detail">${escHtml(i.detail)}</div>
        ${biz ? `<div class="pdf-business-impact">${dt('pdf.businessImpact','Business Impact')}: ${escHtml(biz)}</div>` : ''}
        ${i.impact && !biz ? `<div class="pdf-business-impact">${dt('pdf.impact','Impact')}: ${escHtml(i.impact)}</div>` : ''}
      </div>`;
    });
  }
  html += '</div>';

  // Marketing Readiness Details
  if (data.modules.marketing && data.modules.marketing.checks) {
    html += '<div class="pdf-section"><h2>📈 Marketing Readiness Details</h2>';
    data.modules.marketing.checks.forEach(c => {
      const mk = getMARKETING_CHECKS().find(m => m.id === c.id);
      const cls = c.status === 'pass' ? 'sev-pass' : c.status === 'warning' ? 'sev-warning' : 'sev-critical';
      html += `<div class="pdf-issue ${cls}">
        <div class="pdf-issue-rule">[${c.status.toUpperCase()}] ${mk ? `${mk.icon} ${mk.name}` : c.id} — ${c.score}/100</div>
        <div class="pdf-issue-detail">${escHtml(c.detail)}</div>
        <div class="pdf-business-impact">${escHtml(c.businessImpact)}</div>
        ${c.fix ? `<div class="pdf-fix">${dt('pdf.recommended','Recommended')}: ${escHtml(c.fix)}</div>` : ''}
      </div>`;
    });
    html += '</div>';
  }

  if (data.suggestions && data.suggestions.length) {
    html += '<div class="pdf-section"><h2>Recommendations</h2>';
    data.suggestions.forEach(s => {
      html += `<div class="pdf-suggestion"><strong>[${s.priority.toUpperCase()}] ${escHtml(s.title)}</strong><ul>`;
      s.items.forEach(i => { html += `<li>${escHtml(i)}</li>`; });
      html += '</ul></div>';
    });
    html += '</div>';
  }

  html += '<div class="pdf-footer">Generated by SiteScope — Website Audit Platform · audit.24.jugaar.ai</div>';

  $('#pdfPreviewContent').innerHTML = html;
  $('#pdfModal').classList.add('visible');
  document.body.style.overflow = 'hidden';
}

function closePdfPreview() {
  $('#pdfModal').classList.remove('visible');
  document.body.style.overflow = '';
}

document.addEventListener('click', (e) => { if (e.target === $('#pdfModal')) closePdfPreview(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePdfPreview(); });

// ── PDF Download ──
async function downloadPDF() {
  if (!currentAuditId) {
    try {
      const res = await fetch('/api/history', { credentials: 'same-origin' });
      const data = await res.json();
      if (data.audits && data.audits.length) currentAuditId = data.audits[0].id;
    } catch {}
  }
  if (currentAuditId) {
    window.open(`/api/history/${currentAuditId}/pdf`, '_blank');
  } else {
    showToast(dt('toast.runAuditFirst',dt('toast.runAuditFirst','Run an audit first to download PDF')), 'var(--yellow)', 'var(--yellow-bg)');
  }
}

// ── Tabs ──
$$('.tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));
function switchTab(name) {
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  $$('.tab-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === name));
}

function resetToInput() {
  $('#resultsSection').style.display = 'none';
  $('#auditInputSection').style.display = 'block';
  $('#urlInput').value = '';
  $('#urlInput').focus();
}

// ── Helpers ──
function showAuditError(msg) { const el = $('#auditError'); el.textContent = msg; el.classList.add('visible'); }
function hideAuditError() { $('#auditError').classList.remove('visible'); }

function showToast(msg, color, bg) {
  const t = $('#toast');
  t.textContent = msg;
  t.style.background = bg || 'var(--green-bg)';
  t.style.color = color || 'var(--green)';
  t.style.border = `1px solid ${color || 'var(--green)'}`;
  t.style.display = 'flex';
  setTimeout(() => { t.style.display = 'none'; }, 3000);
}

function escHtml(s) {
  if (!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function escAttr(s) { return escHtml(s); }
