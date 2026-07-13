const cheerio = require('cheerio');

async function runSecurity(html, url, headers, statusCode) {
  const $ = cheerio.load(html);
  const issues = [];
  const passed = [];
  let score = 100;

  // HTTPS
  const isHttps = url.startsWith('https://');
  if (isHttps) { passed.push({ rule: 'HTTPS', detail: 'Site uses HTTPS' }); }
  else { issues.push({ severity: 'critical', rule: 'No HTTPS', detail: 'Data transmitted in plain text.', impact: 'high' }); score -= 20; }

  // HSTS
  const hsts = headers['strict-transport-security'];
  if (hsts) { passed.push({ rule: 'HSTS', detail: hsts }); }
  else if (isHttps) { issues.push({ severity: 'critical', rule: 'Missing HSTS', detail: 'No Strict-Transport-Security header.', impact: 'high' }); score -= 12; }

  // CSP
  const csp = headers['content-security-policy'];
  if (csp) { passed.push({ rule: 'Content Security Policy', detail: 'CSP header present' }); }
  else { issues.push({ severity: 'warning', rule: 'No CSP', detail: 'No Content-Security-Policy header.', impact: 'high' }); score -= 10; }

  // X-Frame-Options
  const xfo = headers['x-frame-options'];
  if (xfo) { passed.push({ rule: 'X-Frame-Options', detail: xfo }); }
  else { issues.push({ severity: 'warning', rule: 'No X-Frame-Options', detail: 'Page can be embedded in iframes (clickjacking).', impact: 'medium' }); score -= 7; }

  // X-Content-Type-Options
  const xcto = headers['x-content-type-options'];
  if (xcto) { passed.push({ rule: 'X-Content-Type-Options', detail: xcto }); }
  else { issues.push({ severity: 'warning', rule: 'No X-Content-Type-Options', detail: 'Browser may MIME-sniff responses.', impact: 'medium' }); score -= 5; }

  // Referrer-Policy
  const referrer = headers['referrer-policy'];
  if (referrer) { passed.push({ rule: 'Referrer Policy', detail: referrer }); }
  else { issues.push({ severity: 'info', rule: 'No Referrer Policy', detail: 'Set Referrer-Policy to control referrer leakage.', impact: 'low' }); score -= 3; }

  // Permissions-Policy
  const permissions = headers['permissions-policy'] || headers['feature-policy'];
  if (permissions) { passed.push({ rule: 'Permissions Policy', detail: 'Set' }); }
  else { issues.push({ severity: 'info', rule: 'No Permissions Policy', detail: 'Consider restricting browser features.', impact: 'low' }); score -= 2; }

  // X-XSS-Protection
  const xss = headers['x-xss-protection'];
  if (xss) { passed.push({ rule: 'X-XSS-Protection', detail: xss }); }
  else { issues.push({ severity: 'info', rule: 'No X-XSS-Protection', detail: 'Legacy header for older browsers.', impact: 'low' }); score -= 2; }

  // Cookie security
  const setCookie = headers['set-cookie'];
  if (setCookie) {
    const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];
    cookies.forEach(cookie => {
      const name = cookie.split('=')[0].trim();
      if (!cookie.includes('Secure')) { issues.push({ severity: 'warning', rule: 'Insecure Cookie', detail: `"${name}" missing Secure flag.`, impact: 'medium' }); score -= 3; }
      if (!cookie.includes('HttpOnly')) { issues.push({ severity: 'warning', rule: 'Cookie No HttpOnly', detail: `"${name}" lacks HttpOnly (XSS risk).`, impact: 'medium' }); score -= 3; }
      if (!cookie.includes('SameSite')) { issues.push({ severity: 'info', rule: 'Cookie No SameSite', detail: `"${name}" lacks SameSite.`, impact: 'low' }); score -= 1; }
    });
  }

  // Mixed content
  const httpResources = [];
  $('img[src^="http:"], script[src^="http:"], link[href^="http:"]').each((i, el) => {
    httpResources.push(`${el.tagName}: ${$(el).attr('src') || $(el).attr('href')}`);
  });
  if (httpResources.length > 0) { issues.push({ severity: 'critical', rule: 'Mixed Content', detail: `${httpResources.length} HTTP resource(s) on HTTPS page.`, impact: 'high' }); score -= 10; }

  // Forms CSRF
  $('form[action]').each((i, el) => {
    if (!$(el).find('input[name*="csrf"],input[name*="token"],input[name*="_token"]').length) {
      issues.push({ severity: 'warning', rule: 'Form No CSRF', detail: `Form action="${$(el).attr('action')}" may lack CSRF protection.`, impact: 'medium' }); score -= 3;
    }
  });

  // External links noopener
  let noOpener = 0;
  $('a[target="_blank"]').each((i, el) => { if (!$(el).attr('rel')?.includes('noopener')) noOpener++; });
  if (noOpener > 0) { issues.push({ severity: 'warning', rule: 'Missing rel="noopener"', detail: `${noOpener} target="_blank" link(s) lack noopener.`, impact: 'low' }); score -= 2; }

  // Server exposure
  if (headers['server']) { issues.push({ severity: 'info', rule: 'Server Exposed', detail: `Server: "${headers['server']}"`, impact: 'low' }); score -= 2; }
  else { passed.push({ rule: 'Server Header', detail: 'Not exposed' }); }

  if (headers['x-powered-by']) { issues.push({ severity: 'info', rule: 'X-Powered-By Exposed', detail: `"${headers['x-powered-by']}"`, impact: 'low' }); score -= 2; }

  score = Math.max(0, Math.min(100, score));

  const securityHeaders = {};
  ['strict-transport-security','content-security-policy','x-frame-options','x-content-type-options',
   'referrer-policy','permissions-policy','x-xss-protection','x-powered-by','server'].forEach(h => {
    if (headers[h]) securityHeaders[h] = headers[h];
  });

  return { score, issues, passed, meta: { https: isHttps, securityHeaders, statusCode } };
}

module.exports = { runSecurity };
