// Points the API reference's links at the heading ids VitePress gives. The two slug a heading differently: typedoc
// keeps an underscore, as GitHub does, and VitePress turns it into a hyphen, so a link to RELATION_TOLERANCE named
// an anchor no page had. The links change and not the ids, which others may have linked to. Anchors that really hold
// an underscore keep it: on other sites, in a table row, whose id typedoc writes itself, and on a heading that starts
// with a digit, which VitePress prefixes with one. CI fails on a link to an anchor its page lacks (verify:seo).
import {MarkdownPageEvent} from 'typedoc-plugin-markdown';

const HEADING_LINK = /(\]\((?!https?:)[^()\s#]*#)(?!_|property-|enumeration-member-|type-parameter-)([^()\s]+)\)/g;

/** @param {string} markdown */
export const vitepressAnchors = (markdown) =>
  markdown.replace(HEADING_LINK, (_, link, anchor) => `${link}${anchor.replace(/_+/g, '-')})`);

/** @param {import('typedoc-plugin-markdown').MarkdownApplication} app */
export function load(app) {
  app.renderer.on(MarkdownPageEvent.END, (page) => {
    page.contents = vitepressAnchors(page.contents ?? '');
  });
}
