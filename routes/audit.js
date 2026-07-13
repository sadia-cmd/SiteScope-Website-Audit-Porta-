const express = require('express');
const fetch = require('node-fetch');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');
const { runSEO } = require('../audits/seo');
const { runSpeed } = require('../audits/speed');
const { runSecurity } = require('../audits/security');
const { runAccessibility } = require('../audits/accessibility');
const { generateMarketingScore } = require('../audits/marketing');
const { generatePDF } = require('../utils/pdf');
const router = express.Router();
const prisma = new PrismaClient();

// Quick audit endpoint (public — used by landing page demo)
router.post('/audit/quick', async (req, res) => {
  let { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  try { new URL(url); } catch { return res.status(400).json({ error: 'Invalid URL format' }); }

  const startTime = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'SiteScopeAudit/2.0', 'Accept': 'text/html,application/xhtml+xml,*/*' },
      redirect: 'follow', size: 10 * 1024 * 1024
    });
    clearTimeout(timeout);
    const responseTime = Date.now() - startTime;
    const headers = {};
    response.headers.forEach((val, key) => { headers[key.toLowerCase()] = val; });
    const html = await response.text();

    const [seoResult, speedResult, securityResult, accessibilityResult] = await Promise.all([
      runSEO(html, url, responseTime),
      runSpeed(html, url, responseTime, headers),
      runSecurity(html, url, headers, response.status),
      runAccessibility(html, url)
    ]);
    const marketingResult = generateMarketingScore(html, url);

    const weights = { seo: 0.25, speed: 0.2, security: 0.2, accessibility: 0.15, marketing: 0.2 };
    const overallScore = Math.round(
      seoResult.score * weights.seo + speedResult.score * weights.speed +
      securityResult.score * weights.security + accessibilityResult.score * weights.accessibility +
      marketingResult.score * weights.marketing
    );

    res.json({
      scores: {
        overall: overallScore, seo: seoResult.score, performance: speedResult.score,
        security: securityResult.score, accessibility: accessibilityResult.score, marketing: marketingResult.score
      },
      issues: [
        ...seoResult.issues.map(i => ({ title: i.rule, desc: i.detail, severity: i.severity })),
        ...securityResult.issues.map(i => ({ title: i.rule, desc: i.detail, severity: i.severity })),
        ...accessibilityResult.issues.map(i => ({ title: i.rule, desc: i.detail, severity: i.severity }))
      ].slice(0, 10)
    });
  } catch (err) {
    if (err.name === 'AbortError') return res.status(504).json({ error: 'Website timed out' });
    if (err.code === 'ENOTFOUND') return res.status(404).json({ error: 'Website not found' });
    res.status(500).json({ error: 'Audit failed: ' + err.message });
  }
});

// Audit endpoint (authenticated)
router.post('/audit', authMiddleware, async (req, res) => {
  let { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URL is required' });

  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  try { new URL(url); } catch { return res.status(400).json({ error: 'Invalid URL format' }); }

  const startTime = Date.now();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SiteScopeAudit/2.0',
        'Accept': 'text/html,application/xhtml+xml,*/*',
        'Accept-Encoding': 'gzip, deflate, br'
      },
      redirect: 'follow',
      size: 10 * 1024 * 1024
    });

    clearTimeout(timeout);
    const responseTime = Date.now() - startTime;
    const headers = {};
    response.headers.forEach((val, key) => { headers[key.toLowerCase()] = val; });
    const html = await response.text();

    // Run all audits in parallel
    const [seoResult, speedResult, securityResult, accessibilityResult] = await Promise.all([
      runSEO(html, url, responseTime),
      runSpeed(html, url, responseTime, headers),
      runSecurity(html, url, headers, response.status),
      runAccessibility(html, url)
    ]);

    // Marketing Readiness (server-side)
    const marketingResult = generateMarketingScore(html, url);

    const weights = { seo: 0.25, speed: 0.2, security: 0.2, accessibility: 0.15, marketing: 0.2 };
    const overallScore = Math.round(
      seoResult.score * weights.seo + speedResult.score * weights.speed +
      securityResult.score * weights.security + accessibilityResult.score * weights.accessibility +
      marketingResult.score * weights.marketing
    );

    const allIssues = [
      ...seoResult.issues.map(i => ({ ...i, module: 'SEO' })),
      ...speedResult.issues.map(i => ({ ...i, module: 'Performance' })),
      ...securityResult.issues.map(i => ({ ...i, module: 'Security' })),
      ...accessibilityResult.issues.map(i => ({ ...i, module: 'Accessibility' })),
      ...marketingResult.checks.filter(c => c.severity !== 'info').map(c => ({
        rule: c.id, severity: c.severity, detail: c.detail,
        module: 'Marketing', impact: c.impact, recommendation: c.recommendation
      }))
    ].sort((a, b) => {
      const sev = { critical: 0, warning: 1, info: 2 };
      return (sev[a.severity] || 3) - (sev[b.severity] || 3);
    });

    const suggestions = generateSuggestions(allIssues);

    const result = {
      url, timestamp: new Date().toISOString(), overallScore, responseTime,
      statusCode: response.status,
      modules: { seo: seoResult, speed: speedResult, security: securityResult, accessibility: accessibilityResult, marketing: marketingResult },
      marketingScore: marketingResult.score,
      allIssues, suggestions
    };

    // Save to database
    try {
      await prisma.audit.create({
        data: {
          url, overallScore,
          seoScore: seoResult.score, speedScore: speedResult.score,
          securityScore: securityResult.score, accessibilityScore: accessibilityResult.score,
          marketingScore: marketingResult.score,
          results: JSON.stringify(result),
          userId: req.user.id
        }
      });
    } catch (dbErr) {
      console.error('Failed to save audit:', dbErr.message);
    }

    res.json(result);
  } catch (err) {
    if (err.name === 'AbortError') return res.status(504).json({ error: 'Website timed out after 20 seconds' });
    if (err.code === 'ENOTFOUND') return res.status(404).json({ error: 'Website not found — check the URL' });
    if (err.code === 'ECONNREFUSED') return res.status(502).json({ error: 'Connection refused by the website' });
    res.status(500).json({ error: `Audit failed: ${err.message}` });
  }
});

// Audit history
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const audits = await prisma.audit.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true, url: true, overallScore: true,
        seoScore: true, speedScore: true, securityScore: true, accessibilityScore: true, marketingScore: true,
        createdAt: true
      }
    });
    res.json({ audits });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// Get single audit
router.get('/history/:id', authMiddleware, async (req, res) => {
  try {
    const audit = await prisma.audit.findFirst({
      where: { id: parseInt(req.params.id), userId: req.user.id }
    });
    if (!audit) return res.status(404).json({ error: 'Audit not found' });
    res.json({ audit: { ...audit, results: JSON.parse(audit.results) } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch audit' });
  }
});

// Delete audit
router.delete('/history/:id', authMiddleware, async (req, res) => {
  try {
    await prisma.audit.deleteMany({
      where: { id: parseInt(req.params.id), userId: req.user.id }
    });
    res.json({ message: 'Audit deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete audit' });
  }
});

// PDF export
router.get('/history/:id/pdf', authMiddleware, async (req, res) => {
  try {
    const audit = await prisma.audit.findFirst({
      where: { id: parseInt(req.params.id), userId: req.user.id }
    });
    if (!audit) return res.status(404).json({ error: 'Audit not found' });

    const data = JSON.parse(audit.results);
    const pdfBuffer = await generatePDF(data);

    const hostname = new URL(data.url).hostname.replace(/[^a-zA-Z0-9]/g, '-');
    const filename = `sitescope-audit-${hostname}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error('PDF error:', err);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

function generateSuggestions(issues) {
  const suggestions = [];
  const byModule = {};
  issues.forEach(issue => {
    if (!byModule[issue.module]) byModule[issue.module] = [];
    byModule[issue.module].push(issue);
  });
  Object.entries(byModule).forEach(([module, moduleIssues]) => {
    const critical = moduleIssues.filter(i => i.severity === 'critical');
    const warnings = moduleIssues.filter(i => i.severity === 'warning');
    if (critical.length > 0) suggestions.push({ priority: 'high', module, title: `Fix ${critical.length} critical ${module} issue(s)`, items: critical.map(i => `${i.rule}: ${i.detail}`) });
    if (warnings.length > 0) suggestions.push({ priority: 'medium', module, title: `Address ${warnings.length} ${module} warning(s)`, items: warnings.map(i => `${i.rule}: ${i.detail}`) });
  });
  if (issues.filter(i => i.severity === 'critical').length === 0) {
    suggestions.unshift({ priority: 'info', module: 'General', title: 'No critical issues found!', items: ['Consider addressing warnings for a perfect score.'] });
  }
  return suggestions;
}

module.exports = router;
