import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const js = fs.readFileSync(path.join(root, "assets/app.js"), "utf8");
const product = JSON.parse(fs.readFileSync(path.join(root, "product.json"), "utf8"));
const publicCopy = html + "\n" + js;

const TRIAL_WEB_BANNED = [
  "免费试用期间可以登录网页版",
  "与软件端共用试用期限",
  "试用范围为电脑端与手机端软件及网页版",
  "During the free trial, the web console is available",
  "shares the same trial period as the apps",
  "the trial covers the desktop and mobile apps and the web console"
];

const KEY_LOOKUP_BANNED = [
  "三端登录页",
  "sign-in screens on all three platforms",
  "sign-in screens of all three ends"
];

test("public pages no longer say the free trial can sign in to the web version", () => {
  for (const phrase of TRIAL_WEB_BANNED) {
    assert.equal(publicCopy.includes(phrase), false, phrase);
  }
  for (const file of [html, js]) {
    assert.equal(file.includes("免费试用期间不能登录网页版"), true);
    assert.equal(file.includes("网页版须已激活的真实付费来源密钥"), true);
  }
  assert.match(html, /可以使用手机控制吗[\s\S]{0,500}免费试用期间不能登录网页版/);
  assert.match(js, /可以使用手机控制吗[\s\S]{0,700}免费试用期间不能登录网页版/);
  assert.match(js, /The free trial does not include the web version/);
  assert.equal(js.includes("自 2.3.1 版本起"), true);
  assert.equal(product.version, "2.4.4");
  assert.equal(product.changelog.some((item) => item.version === "2.3.1"), true);
});

test("key lookup is not claimed on every client login page", () => {
  for (const phrase of KEY_LOOKUP_BANNED) {
    assert.equal(publicCopy.includes(phrase), false, phrase);
  }
  for (const file of [html, js]) {
    assert.equal(file.includes("Windows、Android 与网页登录页"), true);
    assert.equal(file.includes("Apple 客户端登录页没有「查询密钥」"), true);
  }
  assert.match(js, /The Apple client sign-in page does not have/);
  assert.match(js, /Windows, Android, and web sign-in pages/);
});
