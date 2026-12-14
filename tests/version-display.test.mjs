import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const js = fs.readFileSync(path.join(root, "assets/app.js"), "utf8");
const product = JSON.parse(fs.readFileSync(path.join(root, "product.json"), "utf8"));

const BEFORE = {
  chip: "2.3.1",
  campSub: "版本 2.3.1 现已发布",
  campLead: "版本 2.3.1 不追求功能数量",
  winHref: "https://app.qfremote.top/dl/QFRemote-Setup-v2.3.1.exe",
  apkHref: "https://app.qfremote.top/dl/QFRemote-v2.3.1.apk"
};

function loadFill() {
  const start = js.indexOf("function fillReleaseVersion");
  const end = js.indexOf("function applyLang");
  assert.ok(start >= 0 && end > start);
  const context = {};
  vm.createContext(context);
  vm.runInContext(js.slice(start, end), context);
  return context.fillReleaseVersion;
}

test("current version display is no longer hardcoded to 2.3.1", () => {
  assert.equal(html.includes(">" + BEFORE.chip + "<"), false);
  assert.equal(html.includes(BEFORE.winHref), false);
  assert.equal(html.includes(BEFORE.apkHref), false);
  assert.match(html, /<b data-ver-plain>—<\/b>/);
  assert.match(html, /id="dlBtn" href="#download"/);
  assert.match(html, /id="dlBtnA" href="#download"/);
  assert.equal(js.includes(BEFORE.campSub), false);
  assert.equal(js.includes(BEFORE.campLead), false);
  assert.equal(js.includes("Version 2.3.1 is now available"), false);
  assert.match(js, /版本 \{ver\} 现已发布/);
  assert.match(js, /data-ver-plain/);
});

test("rendered current version follows product.json, not a literal", () => {
  const fill = loadFill();
  assert.equal(product.version, "2.4.4");
  assert.equal(product.platforms.windows.version, "2.4.4");
  assert.equal(product.platforms.windows.downloadUrl, "https://app.qfremote.top/dl/QFRemote-Setup-v2.4.4.exe");
  assert.equal(product.platforms.android.downloadUrl, "https://app.qfremote.top/dl/QFRemote-v2.4.4.apk");
  assert.equal(fill("版本 {ver} 现已发布", product.version), "版本 2.4.4 现已发布");
  assert.equal(fill("版本 {ver} 不追求功能数量", product.version), "版本 2.4.4 不追求功能数量");
  assert.equal(fill("Version {ver} is now available", product.version), "Version 2.4.4 is now available");
  assert.equal(fill("版本 {ver} 现已发布", ""), "版本 — 现已发布");
  assert.equal("v" + product.version, "v2.4.4");
});

test("membership and trial-web copy is unchanged", () => {
  const kept = [
    "免费试用期间可以登录网页版，与软件端共用试用期限",
    "自 2.3.1 版本起，QFRemote 实行一次性付费模式",
    "已注册用户升级至 2.3.1 后，同样需购买密钥激活，方可继续使用。",
    "During the free trial, the web console is available and shares the same trial period as the apps"
  ];
  for (const sentence of kept) assert.equal(js.includes(sentence), true, sentence);
  assert.equal(html.includes("免费试用期间可以登录网页版，与软件端共用试用期限"), true);
});
