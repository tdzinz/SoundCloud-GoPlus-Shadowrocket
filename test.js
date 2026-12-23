#!/usr/bin/env node
// Test logic 2 script SoundCloud + kiểm tra module/conf sinh ra.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const dir = __dirname;
const cfgSrc = fs.readFileSync(path.join(dir, "soundcloud.js"), "utf8");
const upsellSrc = fs.readFileSync(path.join(dir, "soundcloud-upsells.js"), "utf8");

function run(src, body, extra) {
  let result = null;
  const ctx = Object.assign(
    {
      $response: body === undefined ? {} : { body },
      $done: (v) => { result = v; },
      console
    },
    extra || {}
  );
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  // Object tạo trong vm context khác realm -> chuẩn hoá về object thường của Node.
  return result === undefined || result === null ? result : JSON.parse(JSON.stringify(result));
}

let passed = 0;
function t(name, fn) {
  fn();
  passed++;
  console.log("ok - " + name);
}

// ---------- soundcloud.js ----------
t("config: ép plan Go+ và các feature", () => {
  const input = {
    plan: { id: "free", plan_name: "Free" },
    features: [
      { name: "offline_sync", enabled: false, plans: [] },
      { name: "no_audio_ads", enabled: false, plans: [] },
      { name: "hq_audio", enabled: false, plans: [] }
    ],
    upsells: { upgrade: { title: "Go+" } },
    track_authorization: "abc",
    country: "VN"
  };
  const out = run(cfgSrc, JSON.stringify(input));
  const obj = JSON.parse(out.body);
  assert.strictEqual(obj.plan.id, "high_tier");
  assert.strictEqual(obj.plan.plan_id, "go-plus");
  assert.strictEqual(obj.plan.vendor, "apple");
  assert.strictEqual(obj.plan.plan_name, "SoundCloud Go+");
  assert.deepStrictEqual(obj.plan.plan_upsells, []);
  assert.deepStrictEqual(obj.plan.upsells, []);
  const f = Object.fromEntries(obj.features.map((x) => [x.name, x]));
  assert.strictEqual(f.offline_sync.enabled, true);
  assert.deepStrictEqual(f.offline_sync.plans, ["mid_tier", "high_tier"]);
  assert.strictEqual(f.no_audio_ads.enabled, true);
  assert.strictEqual(f.hq_audio.enabled, true);
  assert.deepStrictEqual(f.hq_audio.plans, ["high_tier"]);
  assert.strictEqual(f.system_playlist_in_library.enabled, true);
  assert.strictEqual(f.ads_krux.enabled, false);
  assert.strictEqual(f.new_home.enabled, true);
  assert.strictEqual(f.spotlight.enabled, false);
  assert.deepStrictEqual(obj.upsells, {});
  assert.strictEqual(obj.track_authorization, "abc");
  assert.strictEqual(obj.country, "VN");
});

t("config: giữ feature lạ của app, thêm feature thiếu", () => {
  const input = {
    features: [
      { name: "offline_sync", enabled: false, plans: [] },
      { name: "future_feature", enabled: true, plans: ["high_tier"] }
    ]
  };
  const obj = JSON.parse(run(cfgSrc, JSON.stringify(input)).body);
  const names = obj.features.map((x) => x.name);
  assert.ok(names.includes("future_feature"));
  assert.ok(names.includes("hq_audio"));
  assert.strictEqual(new Set(names).size, names.length);
  const future = obj.features.find((x) => x.name === "future_feature");
  assert.deepStrictEqual(future, { name: "future_feature", enabled: true, plans: ["high_tier"] });
});

t("config: body không phải JSON -> pass-through", () => {
  const out = run(cfgSrc, "<html>oops</html>");
  assert.deepStrictEqual(out, {});
});

t("config: body rỗng / thiếu -> pass-through", () => {
  assert.deepStrictEqual(run(cfgSrc, ""), {});
  assert.deepStrictEqual(run(cfgSrc, undefined), {});
  assert.deepStrictEqual(run(cfgSrc, null), {});
});

t("config: JSON mảng hoặc null -> pass-through", () => {
  assert.deepStrictEqual(run(cfgSrc, "[]"), {});
  assert.deepStrictEqual(run(cfgSrc, "null"), {});
});

t("config: không có features -> vẫn tạo đủ 7 feature", () => {
  const obj = JSON.parse(run(cfgSrc, JSON.stringify({ plan: { id: "free" } })).body);
  assert.strictEqual(obj.features.length, 7);
  assert.strictEqual(obj.plan.id, "high_tier");
});

// ---------- soundcloud-upsells.js ----------
t("graphql: appleUpsellsLegacy -> navBar/tabBar = null", () => {
  const input = {
    data: {
      appleUpsellsLegacy: {
        navBar: { id: "listen_without_ads" },
        tabBar: { id: "upgrade" },
        somethingElse: 1
      }
    }
  };
  const out = run(upsellSrc, JSON.stringify(input));
  const obj = JSON.parse(out.body);
  assert.strictEqual(obj.data.appleUpsellsLegacy.navBar, null);
  assert.strictEqual(obj.data.appleUpsellsLegacy.tabBar, null);
  assert.strictEqual(obj.data.appleUpsellsLegacy.somethingElse, 1);
});

t("graphql: response khác -> pass-through", () => {
  const body = JSON.stringify({ data: { me: { id: 1 } } });
  assert.deepStrictEqual(run(upsellSrc, body), {});
});

t("graphql: body không phải JSON nhưng có marker -> pass-through", () => {
  assert.deepStrictEqual(run(upsellSrc, '"appleUpsellsLegacy" not json'), {});
});

t("graphql: marker đúng nhưng data lạ -> pass-through", () => {
  const body = JSON.stringify({ data: { appleUpsellsLegacy: null } });
  assert.deepStrictEqual(run(upsellSrc, body), {});
  const body2 = JSON.stringify({ data: { appleUpsellsLegacy: [] } });
  assert.deepStrictEqual(run(upsellSrc, body2), {});
});

t("graphql: body rỗng -> pass-through", () => {
  assert.deepStrictEqual(run(upsellSrc, ""), {});
  assert.deepStrictEqual(run(upsellSrc, undefined), {});
});

// ---------- build output ----------
t("module: có 2 script, MITM %APPEND%, pattern đúng", () => {
  const m = fs.readFileSync(path.join(dir, "SoundCloudGoPlus.module"), "utf8");
  assert.ok(m.includes("script-path=https://raw.githubusercontent.com/tdzinz/SoundCloud-GoPlus-Shadowrocket/refs/heads/main/scripts/soundcloud.js?v=1"));
  assert.ok(m.includes("scripts/soundcloud-upsells.js?v=1"));
  assert.ok(m.includes("pattern=^https?:\\/\\/api-mobile\\.soundcloud\\.com\\/configuration\\/ios"));
  assert.ok(m.includes("pattern=^https?:\\/\\/graph\\.soundcloud\\.com\\/graphql"));
  assert.ok(m.includes("hostname = %APPEND% api-mobile.soundcloud.com, graph.soundcloud.com"));
  assert.ok(m.includes("requires-body=true"));
});

t("conf: có [MITM] enable = true, hostname không %APPEND%, chặn QUIC", () => {
  const c = fs.readFileSync(path.join(dir, "SoundCloudGoPlus.conf"), "utf8");
  assert.ok(c.includes("[MITM]\nenable = true\nhostname = api-mobile.soundcloud.com, graph.soundcloud.com"));
  assert.ok(!c.includes("%APPEND%"));
  assert.ok(c.includes("AND,((DOMAIN,api-mobile.soundcloud.com),(PROTOCOL,UDP),(DEST-PORT,443)),REJECT"));
  assert.ok(c.includes("AND,((DOMAIN,graph.soundcloud.com),(PROTOCOL,UDP),(DEST-PORT,443)),REJECT"));
  assert.ok(c.includes("scripts/soundcloud.js?v=1"));
  assert.ok(c.includes("scripts/soundcloud-upsells.js?v=1"));
});

console.log(`\n${passed} tests passed`);
