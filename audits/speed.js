const cheerio = require('cheerio');

async function runSpeed(html, url, responseTime, headers) {
  const $ = cheerio.load(html);
  const issues = [];
  const passed = [];
  let score = 100;

  // Response time
  if (responseTime > 3000) { issues.push({ severity: 'critical', rule: 'Slow Server Response', detail: `TTFB is ${responseTime}ms. Aim for under 200ms.`, impact: 'high' }); score -= 15; }
  else if (responseTime > 1000) { issues.push({ severity: 'warning', rule: 'Moderate Response Time', detail: `TTFB is ${responseTime}ms. Try under 500ms.`, impact: 'medium' }); score -= 5; }
  else { passed.push({ rule: 'Server Response Time', detail: `${responseTime}ms` }); }

  // Page size
  const pageSize = Buffer.byteLength(html, 'utf8');
  const pageSizeKB = Math.round(pageSize / 1024);
  if (pageSizeKB > 500) { issues.push({ severity: 'critical', rule: 'Large HTML Size', detail: `HTML is ${pageSizeKB}KB. Keep under 100KB.`, impact: 'high' }); score -= 10; }
  else if (pageSizeKB > 200) { issues.push({ severity: 'warning', rule: 'Large HTML Size', detail: `HTML is ${pageSizeKB}KB. Consider minifying.`, impact: 'medium' }); score -= 5; }
  else { passed.push({ rule: 'HTML Size', detail: `${pageSizeKB}KB` }); }

  // Compression
  const encoding = headers['content-encoding'] || '';
  if (!encoding.includes('gzip') && !encoding.includes('br') && !encoding.includes('deflate')) {
    issues.push({ severity: 'warning', rule: 'No Compression', detail: 'Enable gzip or Brotli to reduce transfer size.', impact: 'high' }); score -= 10;
  } else { passed.push({ rule: 'Compression', detail: encoding }); }

  // Render-blocking
  const cssInHead = $('head link[rel="stylesheet"]').length;
  const jsInHead = $('head script[src]').length;
  if (cssInHead + jsInHead > 3) { issues.push({ severity: 'warning', rule: 'Render-Blocking Resources', detail: `${cssInHead} CSS + ${jsInHead} JS in <head>. Defer non-critical.`, impact: 'medium' }); score -= 8; }
  else { passed.push({ rule: 'Render-Blocking', detail: `${cssInHead + jsInHead} head resources` }); }

  // Async/defer
  const scripts = $('script[src]');
  let asyncCount = 0, deferCount = 0, blockingCount = 0;
  scripts.each((i, el) => {
    if ($(el).attr('async')) asyncCount++;
    else if ($(el).attr('defer')) deferCount++;
    else blockingCount++;
  });
  if (blockingCount > 0) { issues.push({ severity: 'warning', rule: 'Blocking Scripts', detail: `${blockingCount} script(s) without async/defer.`, impact: 'medium' }); score -= 5; }
  else if (scripts.length > 0) { passed.push({ rule: 'Script Loading', detail: `${asyncCount} async + ${deferCount} defer` }); }

  // Image dimensions
  const images = $('img');
  let missingDimensions = 0;
  images.each((i, el) => {
    if (!$(el).attr('width') || !$(el).attr('height')) missingDimensions++;
  });
  if (missingDimensions > 0) { issues.push({ severity: 'warning', rule: 'Missing Image Dimensions', detail: `${missingDimensions} images lack width/height (CLS risk).`, impact: 'medium' }); score -= 5; }

  // Lazy loading
  const lazyImages = $('img[loading="lazy"]').length;
  if (images.length > 3 && lazyImages === 0) { issues.push({ severity: 'warning', rule: 'No Lazy Loading', detail: `${images.length} images without lazy loading.`, impact: 'medium' }); score -= 5; }
  else if (lazyImages > 0) { passed.push({ rule: 'Lazy Loading', detail: `${lazyImages}/${images.length} lazy-loaded` }); }

  // Resource count
  const stylesheets = $('link[rel="stylesheet"]').length;
  const totalResources = stylesheets + scripts.length + images.length;
  if (totalResources > 80) { issues.push({ severity: 'warning', rule: 'Too Many Requests', detail: `${totalResources} resources. Aim for under 50.`, impact: 'medium' }); score -= 8; }
  else if (totalResources > 40) { issues.push({ severity: 'info', rule: 'Moderate Resources', detail: `${totalResources} resources detected.`, impact: 'low' }); score -= 3; }
  else { passed.push({ rule: 'Resource Count', detail: `${totalResources} resources` }); }

  // Viewport
  const viewport = $('meta[name="viewport"]').attr('content') || '';
  if (!viewport) { issues.push({ severity: 'critical', rule: 'Missing Viewport', detail: 'No viewport meta tag — page won\'t render on mobile.', impact: 'high' }); score -= 10; }
  else { passed.push({ rule: 'Viewport', detail: viewport }); }

  // Resource hints
  const preconnect = $('link[rel="preconnect"]').length;
  const preload = $('link[rel="preload"]').length;
  if (preconnect + preload > 0) { passed.push({ rule: 'Resource Hints', detail: `${preconnect} preconnect + ${preload} preload` }); }

  // Try Puppeteer for real metrics
  let puppeteerMetrics = null;
  if (process.env.PUPPETEER_ENABLED === 'true') {
    try {
      puppeteerMetrics = await capturePuppeteerMetrics(url);
    } catch (err) {
      // Puppeteer failed, use fallback
    }
  }

  score = Math.max(0, Math.min(100, score));
  return {
    score, issues, passed,
    meta: {
      responseTime, pageSizeKB, compression: encoding || 'none',
      totalResources, cssCount: stylesheets, jsCount: scripts.length, imagesCount: images.length,
      puppeteerMetrics
    }
  };
}

async function capturePuppeteerMetrics(url) {
  const puppeteer = require('puppeteer');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });

    const metrics = {};
    const startTime = Date.now();

    await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });

    metrics.loadTime = Date.now() - startTime;

    // Performance metrics
    const perfMetrics = await page.evaluate(() => {
      const perf = performance.getEntriesByType('navigation')[0];
      const paint = performance.getEntriesByType('paint');
      const fcp = paint.find(p => p.name === 'first-contentful-paint');

      // LCP from PerformanceObserver (best effort)
      let lcp = null;
      try {
        const lcpEntries = performance.getEntriesByType('largest-contentful-paint');
        if (lcpEntries.length > 0) lcp = Math.round(lcpEntries[lcpEntries.length - 1].startTime);
      } catch {}

      return {
        ttfb: perf ? Math.round(perf.responseStart - perf.requestStart) : null,
        domContentLoaded: perf ? Math.round(perf.domContentLoadedEventEnd - perf.startTime) : null,
        fcp: fcp ? Math.round(fcp.startTime) : null,
        lcp,
        domInteractive: perf ? Math.round(perf.domInteractive - perf.startTime) : null
      };
    });

    Object.assign(metrics, perfMetrics);

    // Layout shifts (CLS)
    const cls = await page.evaluate(() => {
      return new Promise(resolve => {
        let clsScore = 0;
        try {
          new PerformanceObserver(list => {
            list.getEntries().forEach(entry => { if (!entry.hadRecentInput) clsScore += entry.value; });
          }).observe({ type: 'layout-shift', buffered: true });
        } catch {}
        setTimeout(() => resolve(Math.round(clsScore * 1000) / 1000), 1000);
      });
    });
    metrics.cls = cls;

    return metrics;
  } finally {
    await browser.close();
  }
}

module.exports = { runSpeed };
