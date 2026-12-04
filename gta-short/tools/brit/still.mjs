// usage: node tools/brit/still.mjs BUNDLE COMP "f1,f2,..." OUTDIR [scale]  — one browser, many stills, prints ms per frame
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
const [, , serveUrl, id, framesCsv, outDir, scaleS] = process.argv;
const CH = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await openBrowser('chrome', {browserExecutable: CH});
const composition = await selectComposition({serveUrl, id, puppeteerInstance: browser, browserExecutable: CH});
for (const fr of framesCsv.split(',').map(Number)) {
  const t = Date.now();
  await renderStill({composition, serveUrl, output: `${outDir}/${id}_${fr}.png`, frame: fr, puppeteerInstance: browser, browserExecutable: CH, scale: Number(scaleS || 1), overwrite: true});
  console.log(`frame ${fr}: ${Date.now() - t} ms`);
}
await browser.close({silent: true});
