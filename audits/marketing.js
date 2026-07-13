// Server-side Marketing Readiness check
function generateMarketingScore(html, url) {
  const checks = [];

  // 1. Headline Clarity
  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';
  if (title.length > 0) {
    const titleScore = title.length >= 30 && title.length <= 60 ? 100 : title.length > 0 ? 60 : 0;
    checks.push({
      id: 'headline', score: titleScore,
      severity: titleScore >= 70 ? 'info' : 'warning',
      status: titleScore >= 70 ? 'pass' : titleScore >= 40 ? 'warning' : 'critical',
      detail: title ? `Title: "${title}" (${title.length} chars)` : 'No title found',
      impact: titleScore >= 70 ? 'good' : titleScore >= 40 ? 'medium' : 'high',
      recommendation: titleScore >= 70 ? 'No fix needed' : 'Add a clear, descriptive title (30-60 chars)'
    });
  } else {
    checks.push({ id: 'headline', score: 0, severity: 'critical', status: 'critical', detail: 'No title tag found', impact: 'high', recommendation: 'Add a descriptive title tag' });
  }

  // 2. CTA Visibility (heuristic on server-side)
  const ctaKeywords = /get\s*started|sign\s*up|buy\s*now|try\s*free|contact\s*us|learn\s*more|download|subscribe|request|demo|book|order|add\s*to\s*cart|join|signup/i;
  const hasCTA = ctaKeywords.test(html);
  const ctaScore = hasCTA ? 80 : 30;
  checks.push({
    id: 'cta', score: ctaScore,
    severity: hasCTA ? 'info' : 'warning',
    status: hasCTA ? 'pass' : 'warning',
    detail: hasCTA ? 'CTA-like text patterns detected' : 'No obvious call-to-action text found',
    impact: hasCTA ? 'good' : 'medium',
    recommendation: 'Add prominent CTA buttons with action-oriented text'
  });

  // 3. Contact Info
  const contactPatterns = /contact|email|phone|tel:|mailto:|support|help\s*desk/i;
  const hasContact = contactPatterns.test(html);
  const contactScore = hasContact ? 80 : 20;
  checks.push({
    id: 'contact', score: contactScore,
    severity: hasContact ? 'info' : 'critical',
    status: hasContact ? 'pass' : 'critical',
    detail: hasContact ? 'Contact information patterns detected' : 'No obvious contact information found',
    impact: hasContact ? 'good' : 'high',
    recommendation: 'Add visible phone number, email, or contact form'
  });

  // 4. Trust Signals
  const trustPatterns = /testimonial|review|rating|star|trust|certified|certification|award|accredit|guarantee|money.?back|satisfaction|ssl|secure/i;
  const hasTrust = trustPatterns.test(html);
  const trustScore = hasTrust ? 75 : 35;
  checks.push({
    id: 'trust', score: trustScore,
    severity: hasTrust ? 'info' : 'warning',
    status: hasTrust ? 'pass' : 'warning',
    detail: hasTrust ? 'Trust signal patterns detected' : 'No obvious trust signals found',
    impact: hasTrust ? 'good' : 'medium',
    recommendation: 'Add testimonials, reviews, certifications, or trust badges'
  });

  // 5. Social Preview
  const hasOG = /og:title|og:description|og:image/i.test(html);
  const hasTwitter = /twitter:card|twitter:title/i.test(html);
  const socialScore = hasOG ? (hasTwitter ? 100 : 80) : (hasTwitter ? 60 : 20);
  checks.push({
    id: 'social_preview', score: socialScore,
    severity: socialScore >= 60 ? 'info' : 'warning',
    status: socialScore >= 60 ? 'pass' : 'warning',
    detail: hasOG ? (hasTwitter ? 'Open Graph and Twitter Card tags detected' : 'Open Graph tags detected') : 'No social preview tags found',
    impact: socialScore >= 60 ? 'good' : 'medium',
    recommendation: 'Add og:title, og:description, og:image, and twitter:card meta tags'
  });

  // 6. Mobile Friendliness
  const hasViewport = /<meta[^>]*name=["']viewport["'][^>]*content=["'][^"']*width\s*=\s*device-width/i.test(html);
  const mobileScore = hasViewport ? 80 : 30;
  checks.push({
    id: 'mobile', score: mobileScore,
    severity: hasViewport ? 'info' : 'warning',
    status: hasViewport ? 'pass' : 'warning',
    detail: hasViewport ? 'Viewport meta tag present' : 'Viewport meta tag missing or improper',
    impact: hasViewport ? 'good' : 'medium',
    recommendation: 'Ensure viewport meta tag is set for mobile responsiveness'
  });

  // 7. Lead Generation
  const leadPatterns = /form|input|email.*signup|newsletter|subscribe|free.*trial|download.*now|lead\s*magnet/i;
  const hasLeadGen = leadPatterns.test(html);
  const leadScore = hasLeadGen ? 70 : 30;
  checks.push({
    id: 'lead_gen', score: leadScore,
    severity: hasLeadGen ? 'info' : 'warning',
    status: hasLeadGen ? 'pass' : 'warning',
    detail: hasLeadGen ? 'Lead generation elements detected' : 'No obvious lead generation forms found',
    impact: hasLeadGen ? 'good' : 'medium',
    recommendation: 'Add email signup forms, free trial buttons, or contact forms'
  });

  // 8. Conversion Quality
  const conversionPatterns = /cta|call.to.action|get.started|sign.up|buy.now|try.free|contact|newsletter|form.*submit/i;
  const hasConversion = conversionPatterns.test(html);
  const h1Count = (html.match(/<h1/gi) || []).length;
  const conversionScore = hasConversion ? (h1Count === 1 ? 85 : 65) : 30;
  checks.push({
    id: 'conversion', score: conversionScore,
    severity: hasConversion ? 'info' : 'warning',
    status: hasConversion ? 'pass' : 'warning',
    detail: hasConversion ? `Conversion elements found${h1Count === 1 ? ', clear H1 hierarchy' : ''}` : 'No clear conversion path detected',
    impact: hasConversion ? 'good' : 'medium',
    recommendation: 'Use clear visual hierarchy: headline → benefit → social proof → CTA'
  });

  const overallScore = Math.round(checks.reduce((sum, c) => sum + c.score, 0) / checks.length);
  return {
    score: overallScore,
    checks,
    issues: checks.filter(c => c.severity !== 'info').map(c => ({
      rule: c.id,
      severity: c.severity,
      detail: c.detail,
      impact: c.impact || ''
    })),
    passed: checks.filter(c => c.severity === 'info').map(c => ({
      rule: c.id,
      detail: c.detail
    }))
  };
}

module.exports = { generateMarketingScore };
