---
name: firebase-firestore
description: >-
  Hướng dẫn setup, kết nối và truy vấn Firebase Firestore & Storage cho dự án (thay Supabase).
  Dùng khi cần xem kết quả thi của con, quản lý Bài giảng / Động não, debug kết nối, hoặc cấu hình Firebase mới.
---

# Skill: Firebase Firestore – Offline-First Setup & Quản lý

> **Đã migrate từ Supabase Local** (2026-10-02).
> Toàn bộ dữ liệu đồng bộ qua `src/lib/firebase.js` + nén ảnh thông minh qua `src/lib/imageProcessor.js`.

## Firebase Project hiện tại

| Thông số | Giá trị |
|----------|---------|
| Project ID | `sotayontap-4c27e` |
| Console | https://console.firebase.google.com/project/sotayontap-4c27e/firestore |
| Trạng thái | ✅ Đã kết nối & chạy ổn định trên Local + Vercel |

## Lấy Firebase Config (khi setup lại / máy mới)

1. Vào [Firebase Console](https://console.firebase.google.com/project/sotayontap-4c27e)
2. **⚙️ Project Settings → General → Your apps → Web app** → Copy `firebaseConfig`
3. Điền vào `.env.local` theo mẫu dưới đây (không ghi khóa thật vào tài liệu được commit lên Git):

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=sotayontap-4c27e.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=sotayontap-4c27e
VITE_FIREBASE_STORAGE_BUCKET=sotayontap-4c27e.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

⚠️ **Vercel production**: 6 biến `VITE_FIREBASE_*` đã được thêm vào Vercel Dashboard.

## Collections Firestore

### 1. `submissions` — Kết quả mỗi lần thi
```
subject            string   — 'tin_hoc', 'toan', 'ngu_van', ...
mode               string   — 'practice' | 'exam'
test_id            string?  — mã đề thi hoặc mã kỳ (VD: 'toan7_ck1_de01')
score              number   — 0.00 – 10.00
correct_count      number
wrong_count        number
time_spent_seconds number
submitted_at       Timestamp (serverTimestamp)
```

### 2. `wrong_answers` — Chi tiết câu sai (tối đa 20 câu/lần nộp)
```
submission_id      string
question_id        string | number
question_text      string
question_topic     string
student_answer     number | string
correct_answer     number | string
explanation        string
error_reason_type  null
ai_diagnostic      null
submitted_at       Timestamp
```

### 3. `lessons` — Phân hệ 📖 Bài giảng
```
subject            string   — khớp id trong subjects.js (VD: 'ngu_van')
chapter            string   — tên chương / chuyên đề (VD: 'Ngữ văn 7 – Ôn tập HK1')
title              string   — tiêu đề bài giảng
summary            string   — tóm tắt ngắn hiển thị ở thẻ danh sách
content_json       string   — JSON.stringify(tiptapDoc) (tránh lỗi nested arrays Firestore)
content_text       string   — văn bản thuần phục vụ tìm kiếm nhanh (≤ 8.000 ký tự)
is_pinned          boolean
size_bytes         number   — kiểm tra an toàn < 850 KB trước khi ghi
created_at         Timestamp
updated_at         Timestamp
created_at_ms      number   — mốc tạo (giữ nguyên khi upsert lại)
updated_at_ms      number   — phục vụ sắp xếp ổn định ngay khi đang offline
```
- **Bài giảng đã nạp sẵn bằng upsert idempotent (`setDoc(..., { merge: true })`)**:
  - `ngu_van`: `nguvan7_hk1_pho_tu` (*Phó từ*, `is_pinned: true`), `nguvan7_hk1_dau_cau` (*Dấu câu*), `nguvan7_hk1_bien_phap_tu_tu` (*Biện pháp tu từ*).
  - `tieng_anh`: `lec_ta7_hk1_pronunciation_stress` (*Ngữ âm & Trọng âm HK1*, `is_pinned: true`), `lec_ta7_hk1_stress` (*Quy tắc Trọng âm Stress HK1*, `is_pinned: true`).
  - `toan`: `lec_toan7_hk1_hinh_hoc_infographic` (*Bí quyết cùng con chinh phục Hình học Lớp 7 HK1*, infographic + 6 nhóm lý thuyết chi tiết, `is_pinned: true`), `lec_toan7_chuong4_tam_giac_bang_nhau` (*Tổng Hợp Kiến Thức Chương IV: Tam Giác Bằng Nhau*), `lec_toan7_khai_niem_hinh_hoc_cot_loi` (*Tóm Tắt Khái Niệm Hình Học Cốt Lõi*, 5 mục + Bảng Tra Cứu Nhanh 9 dòng).

### 4. `brainstorms` — Phân hệ 🧠 Động não
```
subject            string   — khớp id trong subjects.js (VD: 'ngu_van')
type               string   — 'mindmap' | 'canvas' | 'outline'
topic              string   — chủ đề / bài học (VD: 'Ngữ văn 7 – Ôn tập Cuối HK1')
title              string   — tiêu đề ghi chú
data_serialized    string   — JSON.stringify(payload) của React Flow / Excalidraw / Outline
meta_label         string   — thông tin tóm tắt ('49 nhánh', '51 nhánh', '6 đối tượng'...)
infographicUrl     string?  — tùy chọn, đường dẫn ảnh tĩnh tổng quan ('/infographics/<docId>.jpg'), KHÔNG lưu base64
is_pinned          boolean
size_bytes         number   — kiểm tra an toàn < 850 KB trước khi ghi
created_at         Timestamp
updated_at         Timestamp
created_at_ms      number   — mốc tạo (giữ nguyên khi upsert lại)
updated_at_ms      number   — phục vụ sắp xếp ổn định ngay khi đang offline
```
- **Sơ đồ tư duy đã nạp sẵn bằng upsert idempotent (`setDoc(..., { merge: true })`)**:
  - `ngu_van`: `nguvan7_hk1_mindmap_bieu_cam` (`is_pinned: true`), `nguvan7_hk1_mindmap_dan_y_me` (51 nhánh), `nguvan7_hk1_mindmap_me_ca_dao` (49 nhánh).
  - `tieng_anh`: `mm_ta7_hk1_pronunciation_stress` (100 nhánh, `is_pinned: true`), `mm_ta7_hk1_stress` (72 nhánh, `is_pinned: true`).
  - `lich_su_dia_li`: đủ 4/4 Mind Map kèm `infographicUrl` (`/infographics/<id>.jpg`) — `mm_lsdl7_diali_01_bac_a` (*Địa lí – 1: Bắc Á*, 21 nhánh), `mm_lsdl7_diali_02_tay_a` (*Địa lí – 2: Tây Á*, 17 nhánh), `mm_lsdl7_lichsu_01_lao` (*Lịch sử – 1: Vương quốc Lào*, 12 nhánh), `mm_lsdl7_lichsu_02_campuchia` (*Lịch sử – 2: Vương quốc Cam-pu-chia*, 14 nhánh).

## API xuất ra từ `src/lib/firebase.js`

```js
import {
  isFirebaseConfigured,           // boolean — LUÔN check trước khi gọi Firebase
  saveSubmission,                 // lưu kết quả thi → trả về submissionId
  saveWrongAnswers,               // lưu chi tiết câu sai (max 20)
  fetchSubmissions,               // lấy N bài nộp gần nhất
  fetchSubjectDataFromFirestore,  // tải đề từ collection `tests` (ưu tiên server, fallback cache)
  checkFirebaseStatus,            // kiểm tra kết nối { connected, reason }
  // Phân hệ Bài giảng:
  subscribeLessons,               // realtime onSnapshot theo subjectId (hỗ trợ IndexedDB offline)
  saveLessonRecord,               // tạo mới / cập nhật bài giảng
  deleteLessonRecord,             // xóa bài giảng theo id
  // Phân hệ Động não:
  subscribeBrainstorms,           // realtime onSnapshot theo subjectId
  saveBrainstormRecord,           // tạo mới / cập nhật bản ghi động não
  deleteBrainstormRecord,         // xóa bản ghi động não theo id
  // Hình ảnh:
  uploadImageBlobToStorage,       // tải blob WebP lên Firebase Storage (dùng bởi imageProcessor.js)
} from './src/lib/firebase.js';
```

## Xử lý Hình ảnh 2 tầng & Giới hạn 850 KB (`src/lib/imageProcessor.js`)

- Firestore giới hạn cứng 1 MB / document. Do đó:
  1. Khi chèn ảnh vào **Bài giảng** (hoặc dán ảnh vào **Excalidraw**), `processAndStoreImage()` nén ảnh sang `WebP` qua HTML5 Canvas.
  2. Thử upload lên **Firebase Storage** với **timeout 3.5 giây**. Nếu Storage chưa kích hoạt hoặc mất mạng, hệ thống ghi nhớ trạng thái fallback trong phiên để chuyển ngay sang **WebP DataURL** nén gọn (~60–140 KB) mà không làm treo UI.
  3. Trước khi lưu vào `lessons` hoặc `brainstorms`, hàm `estimateByteSize()` kiểm tra tổng payload `< 850 KB` (`MAX_SAFE_FIRESTORE_BYTES`). Nếu vượt ngưỡng, hiển thị thông báo rõ ràng để người dùng tách bớt sang bài giảng / bảng trắng mới.

## Đồng bộ dữ liệu câu hỏi (`syncSubjectData` trong `questionBank.js`)

- Các môn có bộ đề local đầy đủ (Toán, Ngữ văn, KHTN, Công nghệ, GDCD, LS&ĐL, GD địa phương, Tin học, PET B1) dùng trực tiếp nguồn local ổn định, **đã gỡ các nhánh ghi đè cũ** để Firestore không làm mất dữ liệu Cuối HK1.
- Riêng môn **Tiếng Anh (`tieng_anh`)**: `syncSubjectData('tieng_anh')` tải bộ đề Giữa HK1 (`tienganh7_gki`) từ Firestore, chuẩn hóa `term: 'HK1_GiuaKy'` và **ghép song song** (lọc trùng ID) với 113 câu Cuối HK1 local (`tienganh7_cuoi_hk1.json`), tuyệt đối không dùng phép gán đè `=` làm mất dữ liệu local.

## Quản lý Cache Offline-First

- `persistentLocalCache` + `persistentMultipleTabManager` → lưu toàn bộ câu hỏi đã tải, bài giảng và sơ đồ động não vào IndexedDB, không lỗi đa tab trên Safari/iPadOS.
- `navigator.storage.persist()` (trong `storagePersist.js`) → ngăn iOS/WebKit tự xóa IndexedDB khi thiếu bộ nhớ.
- `public/sw.js` (`sotay-v4`) → bỏ qua API Firestore để SDK tự quản lý queue offline, nhưng **có cache riêng (`MEDIA_CACHE`)** cho file ảnh từ `firebasestorage.googleapis.com` để học sinh đọc bài giảng có ảnh ngay cả khi mất mạng.

## Xem kết quả thi của con

1. **Firebase Console**: Vào https://console.firebase.google.com/project/sotayontap-4c27e/firestore/data/submissions và sắp xếp theo `submitted_at` giảm dần.
2. **Browser Console (F12)**:
```js
const { fetchSubmissions } = await import('/src/lib/firebase.js');
const data = await fetchSubmissions(20);
console.table(data.map(d => ({
  subject: d.subject,
  test: d.test_id || '-',
  score: d.score,
  correct: d.correct_count,
  wrong: d.wrong_count,
  time: d.time_spent_seconds + 's',
  at: d.submitted_at?.toDate?.()?.toLocaleString('vi-VN')
})));
```

## Troubleshooting

| Lỗi | Giải pháp |
|-----|-----------|
| `isFirebaseConfigured = false` | Kiểm tra `.env.local` có đủ 6 biến `VITE_FIREBASE_*`, restart dev server |
| `failed-precondition` | Hard-refresh browser (Ctrl+Shift+R) — đã được xử lý bởi `persistentMultipleTabManager` |
| Báo vượt dung lượng 850 KB | Giảm bớt số ảnh nhúng inline trong 1 bài giảng/bảng trắng hoặc bật Firebase Storage để lưu ảnh bằng URL |
| App không lưu khi offline | Bình thường — Firestore SDK tự xếp hàng pending writes trong IndexedDB và đồng bộ ngay khi có mạng |
