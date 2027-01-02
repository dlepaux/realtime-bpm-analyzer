// The developer-channel line on the API reference's index page: the reference is generated, so the line comes in
// through typedoc-plugin-markdown's hook rather than a hand-edited page. It is the same line as the readmes' and the
// getting-started guide's, with a utm_content of its own (bin/tessarel-line.test.mjs holds every surface to that). Nothing
// here reaches the published package: this file is outside its "files". The npm pages show the readmes' line, and a
// readme changes there only with a release, so a new wording needs one.
// A template literal, so the copy may hold an apostrophe as it is.
export const TESSAREL_LINE =
  `Need musical key too? [Tessarel](https://tessarel.io/?utm_source=realtime-bpm-analyzer.com&utm_medium=dev_channel&utm_campaign=tessarel_waitlist&utm_content=api-index) is a key detection SDK from the same maker, licensed for closed-source commercial products.`;

/** @param {import('typedoc-plugin-markdown').MarkdownApplication} app */
export function load(app) {
  app.renderer.markdownHooks.on('index.page.end', () => `\n${TESSAREL_LINE}\n`);
}
