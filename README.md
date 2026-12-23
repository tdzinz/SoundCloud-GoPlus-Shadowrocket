# SoundCloud Go+ cho Shadowrocket

Mở khóa **SoundCloud Go+ (Go Plus)** trên iOS bằng Shadowrocket: ép `plan` thành `high_tier` / `go-plus`, bật `offline_sync`, `no_audio_ads`, `hq_audio`, `system_playlist_in_library`, `new_home`; tắt `ads_krux`, `spotlight`; ẩn tab **Upgrade** và badge **"listen without ads"**.

## Link dùng ngay

| Thứ | Link raw |
|---|---|
| **Module (chính)** | `https://raw.githubusercontent.com/tdzinz/SoundCloud-GoPlus-Shadowrocket/refs/heads/main/SoundCloudGoPlus.module` |
| **Config riêng** (không cần module) | `https://raw.githubusercontent.com/tdzinz/SoundCloud-GoPlus-Shadowrocket/refs/heads/main/SoundCloudGoPlus.conf` |

## Cách dùng module

1. Shadowrocket → **Module** → dấu **+** → dán link raw của `SoundCloudGoPlus.module` → tải về → bật module.
2. Chắc chắn **config đang dùng** đã bật **HTTPS Decryption** và CA của config đó đã cài + tin cậy trong iOS.
3. Bật VPN → **tắt hẳn SoundCloud** rồi mở lại → vào **Library / Settings** kiểm tra tài khoản hiện **Go+**, không còn quảng cáo, bật được High Quality audio.

> Bật module không làm hại request khác: script chỉ sửa `/configuration/ios` và response GraphQL chứa `appleUpsellsLegacy`; mọi response khác pass-through nguyên vẹn.

## Cách dùng config riêng

1. Shadowrocket → **Cấu hình (Config)** → dấu **+** → dán link raw của `SoundCloudGoPlus.conf` → tải về → **Dùng cấu hình**.
2. Bấm `ⓘ` của config vừa dùng → **HTTPS Decryption** → bật → **Certificate** → **Generate new CA certificate** → **Install certificate**.
3. iOS **Cài đặt → Cài đặt chung → VPN & Quản lý thiết bị** → cài profile → **Cài đặt chung → Thông tin → Cài đặt tin cậy chứng chỉ** → bật tin cậy cho Shadowrocket CA.
4. Bật VPN → tắt hẳn SoundCloud → mở lại.

Lưu ý:
- `SoundCloudGoPlus.conf` sẽ **thay config đang dùng**. `[Rule]` là `FINAL,PROXY` (mọi traffic đi qua node proxy đang chọn). Nếu không cần proxy cho toàn bộ máy, đổi thành `FINAL,DIRECT`.
- File không chứa CA sẵn; phải tự tạo/cài/tin cậy CA như bước 2–3.
- Chặn QUIC (UDP 443) cho `api-mobile.soundcloud.com` và `graph.soundcloud.com` để app không đi HTTP/3 vòng qua MITM.

## Vì sao cần 2 script

- `scripts/soundcloud.js` — sửa response `https://api-mobile.soundcloud.com/configuration/ios`: đặt `plan` = `{ id: "high_tier", plan_id: "go-plus", plan_name: "SoundCloud Go+" }`, bật/tắt `features`, làm rỗng `upsells`. Giữ nguyên các field lạ khác trong response.
- `scripts/soundcloud-upsells.js` — bản SoundCloud mới tải tab Upgrade / badge từ GraphQL `https://graph.soundcloud.com/graphql` (query `appleUpsellsLegacy`); script chỉ sửa response chứa `"appleUpsellsLegacy"`, đặt `navBar = null`, `tabBar = null`.

## Ghi chú khu vực

SoundCloud Go+ chỉ khả dụng ở một số quốc gia. Nếu tài khoản/đăng ký ở khu vực không có Go+, app vẫn có thể hiện Go+ sau khi vá nhưng khi phát nhạc có thể bị giới hạn theo vùng — khi đó cần node proxy ở khu vực có Go+ (Mỹ / EU).

## Cấu trúc

```
SoundCloudGoPlus.module  # module Shadowrocket (script remote) - bản chính
SoundCloudGoPlus.conf    # config riêng, có [MITM] enable = true
scripts/soundcloud.js    # script configuration/ios
scripts/soundcloud-upsells.js  # script ẩn upsells GraphQL
build.js                 # sinh module + conf từ scripts
test.js                  # test logic 2 script + kiểm tra module/conf
```

Nguồn tham khảo: script `Marol62926/MarScrpt` (bản gốc phổ biến trong các module whatshub/yfamilys/deezertidal) và `devchristian1337/loon-plugins` (bản cập nhật xử lý GraphQL upsells).
