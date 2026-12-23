#!/usr/bin/env node
// Đóng gói script SoundCloud thành module + conf cho Shadowrocket.
// Chạy: node build.js
const fs = require("fs");
const path = require("path");

const dir = __dirname;
const cfgJs = fs.readFileSync(path.join(dir, "soundcloud.js"), "utf8");
const upsellJs = fs.readFileSync(path.join(dir, "soundcloud-upsells.js"), "utf8");

const RAW_BASE = "https://raw.githubusercontent.com/tdzinz/SoundCloud-GoPlus-Shadowrocket/refs/heads/main";
const CFG_URL = RAW_BASE + "/scripts/soundcloud.js?v=1";
const UPSELL_URL = RAW_BASE + "/scripts/soundcloud-upsells.js?v=1";

const CFG_PATTERN = "^https?:\\/\\/api-mobile\\.soundcloud\\.com\\/configuration\\/ios";
const GRAPH_PATTERN = "^https?:\\/\\/graph\\.soundcloud\\.com\\/graphql";
const HOSTS = "api-mobile.soundcloud.com, graph.soundcloud.com";

const cfgLine =
  `SoundCloud Go+ = type=http-response, pattern=${CFG_PATTERN}, requires-body=true, max-size=-1, timeout=60, script-path=${CFG_URL}`;
const graphLine =
  `SoundCloud Upsells = type=http-response, pattern=${GRAPH_PATTERN}, requires-body=true, max-size=-1, timeout=30, script-path=${UPSELL_URL}`;

const MODULE = `# =========================================================
# SoundCloud Go+ cho Shadowrocket - v1.0 (2026-12-23)
# Mở khóa SoundCloud Go+ (plan high_tier / go-plus, offline_sync, no_audio_ads, hq_audio).
# Ẩn tab Upgrade + badge "listen without ads" (GraphQL appleUpsellsLegacy).
# Yêu cầu: config đang dùng có HTTPS Decryption BẬT + CA đã cài & tin cậy.
# =========================================================
#!name=SoundCloud Go+
#!desc=Mở khóa SoundCloud Go+ (Go Plus): plan high_tier, offline_sync, no_audio_ads, hq_audio; ẩn tab Upgrade. Cần HTTPS Decryption + tin cậy CA của config đang dùng.
#!author=tdzinz
#!version=1.0
#!date=2026-12-23

[Script]
${cfgLine}
${graphLine}

[MITM]
hostname = %APPEND% ${HOSTS}
`;

const CONF = `# =========================================================
# SoundCloud Go+ cho Shadowrocket - config riêng (không cần module)
# CÁCH DÙNG: Cấu hình -> dấu + -> dán link raw của file này -> tải về -> Dùng cấu hình.
# Sau đó bấm ⓘ ở config vừa dùng -> HTTPS Decryption -> bật công tắc -> Certificate
# -> Generate new CA certificate -> Install certificate -> cài profile + bật tin cậy
# trong iOS (Cài đặt -> Cài đặt chung -> Thông tin -> Cài đặt tin cậy chứng chỉ).
# LƯU Ý: file này THAY config đang dùng. [Rule] đang là FINAL,PROXY.
# =========================================================
#!name=SoundCloud Go+ Config
#!desc=Config riêng mở khóa SoundCloud Go+ (Go Plus). Có [MITM] enable = true; cần tự tạo/cài/tin cậy CA cho config này.
#!author=tdzinz
#!version=1.0
#!date=2026-12-23

[General]
bypass-system = true
skip-proxy = 127.0.0.1, 192.168.0.0/16, 10.0.0.0/8, 172.16.0.0/12, localhost, *.local
tun-excluded-routes = 10.0.0.0/8, 100.64.0.0/10, 127.0.0.0/8, 169.254.0.0/16, 172.16.0.0/12, 192.168.0.0/16, 198.18.0.0/15
dns-server = 1.1.1.1, 8.8.8.8
ipv6 = false

[Rule]
AND,((DOMAIN,api-mobile.soundcloud.com),(PROTOCOL,UDP),(DEST-PORT,443)),REJECT
AND,((DOMAIN,graph.soundcloud.com),(PROTOCOL,UDP),(DEST-PORT,443)),REJECT
FINAL,PROXY

[Script]
${cfgLine}
${graphLine}

[MITM]
enable = true
hostname = ${HOSTS}
`;

fs.writeFileSync(path.join(dir, "SoundCloudGoPlus.module"), MODULE, "utf8");
fs.writeFileSync(path.join(dir, "SoundCloudGoPlus.conf"), CONF, "utf8");

console.log(`OK: SoundCloudGoPlus.module ${Buffer.byteLength(MODULE)} bytes`);
console.log(`OK: SoundCloudGoPlus.conf ${Buffer.byteLength(CONF)} bytes`);
console.log(`soundcloud.js ${cfgJs.length} chars; soundcloud-upsells.js ${upsellJs.length} chars`);
