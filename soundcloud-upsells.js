/*
 * SoundCloud - ẩn các mục mời nâng cấp tải từ GraphQL.
 * Endpoint: https://graph.soundcloud.com/graphql
 *
 * Các bản iOS mới lấy tab "Upgrade" (tabBar) và badge "listen without ads"
 * (navBar) từ query appleUpsellsLegacy. Script chỉ sửa đúng response chứa
 * query này, mọi response GraphQL khác được pass-through nguyên vẹn.
 */
(function () {
  "use strict";

  var MARKER = '"appleUpsellsLegacy"';
  var body = $response && $response.body;

  if (typeof body !== "string" || body.indexOf(MARKER) === -1) {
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

  var upsells = obj && obj.data && obj.data.appleUpsellsLegacy;
  if (!upsells || typeof upsells !== "object" || Array.isArray(upsells)) {
    $done({});
    return;
  }

  upsells.navBar = null;
  upsells.tabBar = null;

  $done({ body: JSON.stringify(obj) });
})();
