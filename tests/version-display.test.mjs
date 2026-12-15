import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const js = fs.readFileSync(path.join(root, "assets/app.js"), "utf8");
const product = JSON.parse(fs.readFileSync(path.join(root, "product.json"), "utf8"));

const STALE_CURRENT = [
  ">2.3.1<",
  "版本 2.3.1 现已发布",
  "版本 2.3.1 不追求功能数量",
  "Version 2.3.1 is now available",
  "Version 2.3.1 does not chase",
  "https://app.qfremote.top/dl/QFRemote-Setup-v2.3.1.exe",
  "https://app.qfremote.top/dl/QFRemote-v2.3.1.apk",
  "QFRemote-Setup-v2.3.1.exe",
  "QFRemote-v2.3.1.apk"
];

function loadFill() {
  const start = js.indexOf("function fillReleaseVersion");
  const end = js.indexOf("function applyLang");
  assert.ok(start >= 0 && end > start, "fillReleaseVersion must be defined before applyLang");
  const context = {};
  vm.createContext(context);
  vm.runInContext(js.slice(start, end), context);
  return context.fillReleaseVersion;
}

function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

test("no-script fallback matches published 2.4.4 and does not show 2.3.1", () => {
  assert.equal(product.version, "2.4.4");
  assert.notEqual(product.version, "3.0.0");
  assert.equal(product.platforms.windows.version, product.version);
  assert.equal(product.platforms.android.version, product.version);
  assert.equal(html.includes("3.0.0"), false);
  assert.equal(js.includes("3.0.0"), false);
  for (const stale of STALE_CURRENT) {
    assert.equal(html.includes(stale), false, "index.html still has " + stale);
    assert.equal(js.includes(stale), false, "app.js still has " + stale);
  }
  const win = product.platforms.windows;
  const apk = product.platforms.android;
  assert.match(html, /<b data-ver-plain>2\.4\.4<\/b>/);
  assert.match(html, /版本 2\.4\.4 现已发布/);
  assert.match(html, /版本 2\.4\.4 不追求功能数量/);
  assert.match(html, new RegExp('id="dlBtn" href="' + escRe(win.downloadUrl) + '"'));
  assert.match(html, new RegExp('id="dlBtnA" href="' + escRe(apk.downloadUrl) + '"'));
  assert.equal(html.includes('id="dlBtn" href="#download"'), false);
  assert.equal(html.includes('id="dlBtnA" href="#download"'), false);
  assert.match(html, /data-ver>v2\.4\.4</);
  assert.match(html, /data-ver-a>v2\.4\.4</);
  assert.equal(html.includes(win.fileName), true);
  assert.equal(html.includes(apk.fileName), true);
  assert.equal(html.includes(win.sha256), true);
  assert.equal(html.includes(apk.sha256), true);
  assert.equal(html.includes(win.sizeText), true);
  assert.equal(html.includes(apk.sizeText), true);
  assert.equal(html.includes(win.releaseDate), true);
  assert.equal(/id="dlCardAndroid"[^>]*display:\s*none/.test(html), false);
  assert.equal(/id="heroDlA"[^>]*display:\s*none/.test(html), false);
  assert.match(js, /版本 \{ver\} 现已发布/);
  assert.match(js, /版本 \{ver\} 不追求功能数量/);
  assert.match(js, /Version \{ver\} is now available/);
  assert.match(js, /Version \{ver\} does not chase/);
  assert.match(js, /data-ver-plain/);
});

test("script does not fall back to 2.3.1 when product.json has no version", () => {
  const fill = loadFill();
  assert.equal(fill("版本 {ver} 现已发布", product.version), "版本 2.4.4 现已发布");
  assert.equal(fill("版本 {ver} 不追求功能数量", product.version), "版本 2.4.4 不追求功能数量");
  assert.equal(fill("Version {ver} is now available", product.version), "Version 2.4.4 is now available");
  assert.equal(fill("版本 {ver} 现已发布", ""), null);
  assert.equal(fill("版本 {ver} 现已发布", null), null);
  assert.equal(fill("版本 {ver} 现已发布", undefined), null);
  assert.equal(String(fill("版本 {ver} 现已发布", "")).includes("2.3.1"), false);
  assert.equal(js.includes('|| "2.3.1"'), false);
  assert.equal(js.includes("|| '2.3.1'"), false);
  assert.equal(js.includes('return "2.3.1"'), false);
});
