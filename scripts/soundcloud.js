/*
 * SoundCloud Go+ cho Shadowrocket / Surge / Loon / Quantumult X
 * Endpoint: https://api-mobile.soundcloud.com/configuration/ios
 *
 * Ghi đè plan + features trong response cấu hình iOS để app hiểu tài khoản
 * đang dùng SoundCloud Go+ (high_tier, go-plus):
 *   - offline_sync, no_audio_ads, hq_audio, system_playlist_in_library, new_home: bật
 *   - ads_krux, spotlight: tắt
 *   - upsells (các mục mời nâng cấp): làm rỗng
 *
 * Không phải JSON / body rỗng -> pass-through nguyên vẹn ($done({})).
 */
(function () {
  "use strict";

  var body = $response && $response.body;
  if (typeof body !== "string" || !body) {
    $done({});
    return;
  }

  var obj;
  try {
    obj = JSON.parse(body);
  } catch (e) {
    $done({});
    return;
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    $done({});
    return;
  }

  obj.plan = {
    vendor: "apple",
    id: "high_tier",
    manageable: true,
    plan_upsells: [],
    plan_id: "go-plus",
    upsells: [],
    plan_name: "SoundCloud Go+"
  };

  var wanted = {
    offline_sync: { enabled: true, plans: ["mid_tier", "high_tier"] },
    no_audio_ads: { enabled: true, plans: ["mid_tier", "high_tier"] },
    hq_audio: { enabled: true, plans: ["high_tier"] },
    system_playlist_in_library: { enabled: true, plans: [] },
    ads_krux: { enabled: false, plans: [] },
    new_home: { enabled: true, plans: [] },
    spotlight: { enabled: false, plans: [] }
  };

  var original = Array.isArray(obj.features) ? obj.features : [];
  var features = [];
  var seen = {};

  for (var i = 0; i < original.length; i++) {
    var item = original[i];
    if (!item || typeof item !== "object" || typeof item.name !== "string") {
      continue;
    }
    var name = item.name;
    if (seen[name]) {
      continue;
    }
    seen[name] = true;
    if (Object.prototype.hasOwnProperty.call(wanted, name)) {
      features.push({
        name: name,
        enabled: wanted[name].enabled,
        plans: wanted[name].plans.slice()
      });
    } else {
      // Field mới của app: giữ nguyên để không làm vỡ cấu trúc response.
      features.push(item);
    }
  }

  // Feature bắt buộc nhưng response gốc chưa có -> thêm vào.
  for (var key in wanted) {
    if (!Object.prototype.hasOwnProperty.call(wanted, key) || seen[key]) {
      continue;
    }
    features.push({
      name: key,
      enabled: wanted[key].enabled,
      plans: wanted[key].plans.slice()
    });
  }

  obj.features = features;
  obj.upsells = {};

  $done({ body: JSON.stringify(obj) });
})();
