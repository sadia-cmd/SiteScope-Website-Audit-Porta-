const cheerio = require('cheerio');

async function runSEO(html, url, responseTime) {
  const $ = cheerio.load(html);
  const issues = [];
  const passed = [];
  let score = 100;

  // Title tag
  const title = $('title').text().trim();
  if (!title) { issues.push({ severity: 'critical', rule: 'Missing Title Tag', detail: 'Every page needs a descriptive title tag (30-60 chars).', impact: 'high' }); score -= 15; }
  else if (title.length < 30) { issues.push({ severity: 'warning', rule: 'Title Too Short', detail: `Title is ${title.length} chars. Aim for 30-60 characters.`, impact: 'medium' }); score -= 5; }
  else if (title.length > 60) { issues.push({ severity: 'warning', rule: 'Title Too Long', detail: `Title is ${title.length} chars. Keep under 60 to avoid truncation.`, impact: 'medium' }); score -= 3; }
  else { passed.push({ rule: 'Title Tag', detail: `Optimal length (${title.length} chars)` }); }

  // Meta description
  const metaDesc = $('meta[name="description"]').attr('content') || '';
  if (!metaDesc.trim()) { issues.push({ severity: 'critical', rule: 'Missing Meta Description', detail: 'Add a compelling meta description (120-160 chars) for better CTR.', impact: 'high' }); score -= 12; }
  else if (metaDesc.length < 70) { issues.push({ severity: 'warning', rule: 'Meta Description Short', detail: `Only ${metaDesc.length} chars. Aim for 120-160.`, impact: 'medium' }); score -= 3; }
  else if (metaDesc.length > 160) { issues.push({ severity: 'warning', rule: 'Meta Description Long', detail: `${metaDesc.length} chars — may be truncated in SERPs.`, impact: 'low' }); score -= 2; }
  else { passed.push({ rule: 'Meta Description', detail: `Optimal length (${metaDesc.length} chars)` }); }

  // H1
  const h1s = $('h1');
  if (h1s.length === 0) { issues.push({ severity: 'critical', rule: 'Missing H1 Tag', detail: 'Every page needs exactly one H1 heading.', impact: 'high' }); score -= 10; }
  else if (h1s.length > 1) { issues.push({ severity: 'warning', rule: 'Multiple H1 Tags', detail: `Found ${h1s.length} H1 tags. Use only one per page.`, impact: 'medium' }); score -= 5; }
  else { passed.push({ rule: 'H1 Tag', detail: 'Single H1 found' }); }

  // Heading hierarchy
  const headings = [];
  $('h1,h2,h3,h4,h5,h6').each((i, el) => {
    headings.push({ level: parseInt(el.tagName[1]), text: $(el).text().trim().substring(0, 60) });
  });
  let hierarchySkip = false;
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level - headings[i-1].level > 1) { hierarchySkip = true; break; }
  }
  if (headings.length === 0) { issues.push({ severity: 'warning', rule: 'No Headings', detail: 'Use H1-H6 tags to structure content.', impact: 'medium' }); score -= 5; }
  else if (hierarchySkip) { issues.push({ severity: 'warning', rule: 'Heading Hierarchy Skip', detail: 'Heading levels skip (e.g., H1→H3). Maintain logical order.', impact: 'low' }); score -= 3; }
  else { passed.push({ rule: 'Heading Hierarchy', detail: `${headings.length} headings in order` }); }

  // Image alt text
  const images = $('img');
  let missingAlt = 0;
  images.each((i, el) => { if (!$(el).attr('alt')) missingAlt++; });
  if (images.length > 0 && missingAlt > 0) { issues.push({ severity: 'warning', rule: 'Images Missing Alt', detail: `${missingAlt}/${images.length} images lack alt attributes.`, impact: 'medium' }); score -= Math.min(10, missingAlt * 2); }
  else if (images.length > 0) { passed.push({ rule: 'Image Alt Text', detail: `All ${images.length} images have alt text` }); }

  // Canonical
  const canonical = $('link[rel="canonical"]').attr('href');
  if (!canonical) { issues.push({ severity: 'warning', rule: 'Missing Canonical URL', detail: 'Add a canonical link to prevent duplicate content.', impact: 'medium' }); score -= 5; }
  else { passed.push({ rule: 'Canonical URL', detail: canonical }); }

  // Open Graph
  const ogTitle = $('meta[property="og:title"]').attr('content');
  const ogDesc = $('meta[property="og:description"]').attr('content');
  const ogImage = $('meta[property="og:image"]').attr('content');
  if (!ogTitle && !ogDesc && !ogImage) { issues.push({ severity: 'warning', rule: 'Missing Open Graph', detail: 'No og:title, og:description, or og:image found.', impact: 'medium' }); score -= 5; }
  else { passed.push({ rule: 'Open Graph', detail: [ogTitle && 'og:title', ogDesc && 'og:description', ogImage && 'og:image'].filter(Boolean).join(', ') }); }

  // Twitter Card
  const twCard = $('meta[name="twitter:card"]').attr('content');
  const twTitle = $('meta[name="twitter:title"]').attr('content');
  if (!twCard && !twTitle) { issues.push({ severity: 'info', rule: 'Missing Twitter Card', detail: 'Add Twitter card meta tags for better social sharing.', impact: 'low' }); score -= 2; }
  else { passed.push({ rule: 'Twitter Card', detail: `Type: ${twCard || 'summary'}` }); }

  // Robots
  const robots = $('meta[name="robots"]').attr('content') || '';
  if (robots.includes('noindex')) { issues.push({ severity: 'critical', rule: 'Page Noindexed', detail: 'This page will not appear in search results.', impact: 'high' }); score -= 20; }
  else { passed.push({ rule: 'Indexing', detail: 'No noindex directives' }); }

  // Schema/JSON-LD
  const schema = $('script[type="application/ld+json"]');
  if (schema.length === 0) { issues.push({ severity: 'info', rule: 'No Structured Data', detail: 'Add JSON-LD for rich snippets in search results.', impact: 'low' }); score -= 3; }
  else { passed.push({ rule: 'Structured Data', detail: `${schema.length} JSON-LD block(s)` }); }

  // Language
  const lang = $('html').attr('lang');
  if (!lang) { issues.push({ severity: 'warning', rule: 'Missing Language', detail: 'Add lang attribute to <html> tag.', impact: 'low' }); score -= 2; }
  else { passed.push({ rule: 'Language', detail: `lang="${lang}"` }); }

  // Internal/External links
  const allLinks = $('a[href]');
  let internal = 0, external = 0;
  const baseHost = new URL(url).hostname;
  allLinks.each((i, el) => {
    const href = $(el).attr('href');
    try {
      if (href.startsWith('#') || href.startsWith('/') || href.includes(baseHost)) internal++;
      else if (href.startsWith('http')) external++;
    } catch {}
  });

  // Word count
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText.split(/\s+/).length;
  if (wordCount < 300) { issues.push({ severity: 'info', rule: 'Thin Content', detail: `~${wordCount} words. Aim for 300+ for meaningful content.`, impact: 'medium' }); score -= 5; }
  else { passed.push({ rule: 'Content Length', detail: `~${wordCount} words` }); }

  score = Math.max(0, Math.min(100, score));
  return { score, issues, passed, meta: { title, metaDesc, canonical, lang, headingsCount: headings.length, imagesTotal: images.length, imagesMissingAlt: missingAlt, internalLinks: internal, externalLinks: external, wordCount, schemaBlocks: schema.length } };
}

module.exports = { runSEO };
