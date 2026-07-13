const cheerio = require('cheerio');

async function runAccessibility(html, url) {
  const $ = cheerio.load(html);
  const issues = [];
  const passed = [];
  let score = 100;

  // Language
  const lang = $('html').attr('lang');
  if (!lang) { issues.push({ severity: 'critical', rule: 'No Language Declaration', detail: 'Add lang attribute to <html>. Screen readers need this.', impact: 'high' }); score -= 10; }
  else { passed.push({ rule: 'Language', detail: `lang="${lang}"` }); }

  // Title
  const title = $('title').text().trim();
  if (!title) { issues.push({ severity: 'critical', rule: 'No Page Title', detail: 'Screen readers announce the page title.', impact: 'high' }); score -= 12; }
  else { passed.push({ rule: 'Page Title', detail: title.substring(0, 50) }); }

  // Skip nav
  if (!$('a[href="#content"],a[href="#main"],a[href="#main-content"]').length) {
    issues.push({ severity: 'warning', rule: 'No Skip Navigation', detail: 'Add "Skip to main content" as first focusable element.', impact: 'medium' }); score -= 5;
  } else { passed.push({ rule: 'Skip Navigation', detail: 'Found' }); }

  // Landmarks
  const hasMain = $('main,[role="main"]').length > 0;
  const hasNav = $('nav,[role="navigation"]').length > 0;
  const hasBanner = $('header,[role="banner"]').length > 0;
  const hasFooter = $('footer,[role="contentinfo"]').length > 0;

  if (!hasMain) { issues.push({ severity: 'critical', rule: 'No Main Landmark', detail: 'Use <main> or role="main".', impact: 'high' }); score -= 10; }
  else { passed.push({ rule: 'Main Landmark', detail: 'Found' }); }
  if (!hasNav) { issues.push({ severity: 'warning', rule: 'No Nav Landmark', detail: 'Use <nav> for navigation blocks.', impact: 'medium' }); score -= 3; }
  if (!hasFooter) { issues.push({ severity: 'info', rule: 'No Footer Landmark', detail: 'Use <footer> or role="contentinfo".', impact: 'low' }); score -= 1; }

  // Heading hierarchy
  const headings = [];
  $('h1,h2,h3,h4,h5,h6').each((i, el) => { headings.push({ level: parseInt(el.tagName[1]), text: $(el).text().trim().substring(0, 60) }); });
  if (headings.length === 0) { issues.push({ severity: 'critical', rule: 'No Headings', detail: 'Headings provide document outline for screen readers.', impact: 'high' }); score -= 10; }
  else {
    let skip = false;
    for (let i = 1; i < headings.length; i++) { if (headings[i].level - headings[i-1].level > 1) { skip = true; break; } }
    if (skip) { issues.push({ severity: 'warning', rule: 'Heading Level Skip', detail: 'Heading levels skip (e.g., H1→H3).', impact: 'medium' }); score -= 5; }
    else { passed.push({ rule: 'Headings', detail: `${headings.length} headings in order` }); }
  }

  // Images alt
  const images = $('img');
  let missingAlt = 0;
  images.each((i, el) => { if ($(el).attr('alt') === undefined || $(el).attr('alt') === null) missingAlt++; });
  if (missingAlt > 0) { issues.push({ severity: 'critical', rule: 'Images No Alt', detail: `${missingAlt} image(s) lack alt attributes.`, impact: 'high' }); score -= Math.min(15, missingAlt * 3); }
  else if (images.length > 0) { passed.push({ rule: 'Image Alt Text', detail: `All ${images.length} images covered` }); }

  // Form labels
  const inputs = $('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]),textarea,select');
  let unlabeled = 0;
  inputs.each((i, el) => {
    const id = $(el).attr('id');
    const hasFor = id ? $(`label[for="${id}"]`).length > 0 : false;
    const hasParent = $(el).closest('label').length > 0;
    const hasAria = $(el).attr('aria-label') || $(el).attr('aria-labelledby') || $(el).attr('title');
    if (!hasFor && !hasParent && !hasAria) unlabeled++;
  });
  if (unlabeled > 0) { issues.push({ severity: 'critical', rule: 'Unlabeled Inputs', detail: `${unlabeled} input(s) lack labels.`, impact: 'high' }); score -= Math.min(15, unlabeled * 3); }
  else if (inputs.length > 0) { passed.push({ rule: 'Form Labels', detail: `All ${inputs.length} inputs labeled` }); }

  // Click handlers on non-interactive
  const onClickDivs = $('div[onclick],span[onclick],p[onclick]');
  if (onClickDivs.length > 0) { issues.push({ severity: 'warning', rule: 'Non-Interactive Clicks', detail: `${onClickDivs.length} div/span/p with onclick. Use <button> or <a>.`, impact: 'medium' }); score -= 5; }

  // ARIA roles
  const ariaRoles = $('[role]');
  const validRoles = ['alert','alertdialog','application','article','banner','button','cell','checkbox','columnheader','combobox','complementary','contentinfo','definition','dialog','directory','document','feed','figure','form','grid','gridcell','group','heading','img','link','list','listbox','listitem','log','main','marquee','math','menu','menubar','menuitem','menuitemcheckbox','menuitemradio','navigation','none','note','option','presentation','progressbar','radio','radiogroup','region','row','rowgroup','rowheader','scrollbar','search','searchbox','separator','slider','spinbutton','status','switch','tab','table','tablist','tabpanel','term','textbox','timer','toolbar','tooltip','tree','treegrid','treeitem'];
  let invalidRoles = 0;
  ariaRoles.each((i, el) => { if (!validRoles.includes($(el).attr('role'))) invalidRoles++; });
  if (invalidRoles > 0) { issues.push({ severity: 'warning', rule: 'Invalid ARIA Roles', detail: `${invalidRoles} element(s) with invalid roles.`, impact: 'medium' }); score -= 5; }

  // Iframes without title
  let untitledIframes = 0;
  $('iframe').each((i, el) => { if (!$(el).attr('title')) untitledIframes++; });
  if (untitledIframes > 0) { issues.push({ severity: 'warning', rule: 'Untitled Iframes', detail: `${untitledIframes} iframe(s) lack title.`, impact: 'medium' }); score -= 5; }

  // Tables without headers
  let badTables = 0;
  $('table').each((i, el) => { if (!$(el).find('th').length) badTables++; });
  if (badTables > 0) { issues.push({ severity: 'warning', rule: 'Tables No Headers', detail: `${badTables} table(s) lack <th>.`, impact: 'medium' }); score -= 5; }

  // Autoplay media
  const autoplay = $('[autoplay]').length;
  if (autoplay > 0) { issues.push({ severity: 'warning', rule: 'Autoplay Media', detail: `${autoplay} element(s) autoplay.`, impact: 'medium' }); score -= 8; }

  score = Math.max(0, Math.min(100, score));
  return {
    score, issues, passed,
    meta: {
      lang, landmarks: { main: hasMain, nav: hasNav, banner: hasBanner, footer: hasFooter },
      headingsCount: headings.length, imagesTotal: images.length, imagesMissingAlt: missingAlt,
      formInputs: inputs.length, unlabeledInputs: unlabeled, ariaRolesCount: ariaRoles.length
    }
  };
}

module.exports = { runAccessibility };
