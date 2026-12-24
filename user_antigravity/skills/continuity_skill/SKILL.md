---
name: continuity_skill
description: >-
  Checklist và quy trình để AI duy trì continuity (liên tục) qua nhiều cuộc trò chuyện.
  Đọc khi bắt đầu session mới để không hỏi lại những gì đã biết.
---

# Continuity Skill – Duy Trì Context Qua Nhiều Session

## Quy trình BẮT BUỘC khi bắt đầu session mới

### Bước 1 – Đọc context ngay lập tức
Trước khi trả lời bất kỳ request nào, đọc theo thứ tự:
1. `GEMINI.md` (ở gốc project) — đã tự động load
2. `user_antigravity/skills/context_hub/SKILL.md` — tổng quan nhanh
3. `user_antigravity/skills/project_context/SKILL.md` — chi tiết kỹ thuật

### Bước 2 – Kiểm tra trạng thái hiện tại
```powershell
# Kiểm tra các file cốt lõi có tồn tại không
Test-Path src/data/questionBank.js                    # phải True
Test-Path src/data/subjects/toan7_cuoi_hk1.json       # phải True
Test-Path src/components/lessons/LessonsHub.jsx       # phải True
Test-Path src/components/brainstorm/BrainstormHub.jsx # phải True
Test-Path src/lib/firebase.js                         # phải True
Test-Path src/lib/imageProcessor.js                   # phải True
```

### Bước 3 – KHÔNG hỏi lại những điều đã biết
Dưới đây là những thông tin ĐÃ BIẾT, không cần hỏi user:

| Thông tin | Giá trị đã biết |
|-----------|----------------|
| Gemini key format | `AQ.xxx` — hợp lệ với Google AI Studio mới |
| Database | Firebase Firestore, project `sotayontap-4c27e` (Supabase đã bỏ) |
| Firestore Rules | Đã mở quyền đọc/ghi cho các collection của app (`submissions`, `wrong_answers`, `lessons`, `brainstorms`) |
| Quyền Sửa/Xóa Bài giảng & Động não | Cả bố và con cùng soạn bài & ghi chú → **không dùng khóa PIN/phân quyền**, chỉ cần mặc định mở Bài giảng ở Reader Mode và có hộp thoại xác nhận khi Xóa |
| Build & Lint | `npm run lint` (0 errors) & `npm run build` → `dist/` ✅ |
| Deploy | `git push` lên nhánh `main` → Vercel tự deploy (`https://lop7-tin-hoc.vercel.app/`) |
| Port dev | 5174 (5173 có thể bị chiếm) |

## Những gì đã hoàn thành (tính đến 24/12/2026)
- [x] Tái cấu trúc app thành cổng đa môn (10 môn) + phân loại 4 kỳ học (`src/data/terms.js`: `HK1_GiuaKy`, `HK1_CuoiKy`, `HK2_GiuaKy`, `HK2_CuoiKy`)
- [x] Migrate hoàn toàn Supabase → Firebase Firestore Offline-First + Gemini 2.0 Flash chẩn đoán câu sai
- [x] Nạp đầy đủ dữ liệu **10/10 môn (1.022 câu local + Giữa HK1 Tiếng Anh trên Firestore)**:
  - **Toán (`toan`)**: **246 câu / 14 đề / 2 kỳ** (102 câu Giữa HK1 / 6 đề tại `toan7.js` + 144 câu Cuối HK1 / 8 đề [96 TN + 48 TL] tại `toan7_cuoi_hk1.json`, chuẩn ký hiệu Unicode sạch, 41 hình SVG tại `public/images/math7_ck1/`).
  - **GDCD (`gdcd`)**: **136 câu / 2 kỳ** (46 câu Giữa HK1 + 90 câu Cuối HK1 / **6 đề** Đề 01 → Đề 06 qua `GdcdExam`, commit `c78103c`).
  - **Ngữ văn 7 (`ngu_van`)**: **131 câu / 16 đề / 2 kỳ** (53 câu Giữa HK1 / 6 đề tại `nguvan7.json` + 78 câu Cuối HK1 / 10 đề [68 Đọc hiểu + 10 Viết] tại `nguvan7_cuoi_hk1.json`, đồng bộ nhãn hiển thị `"Ngữ văn 7"` tại `subjects.js` [commit `1342aee`]).
  - **Khoa học Tự nhiên (`khoa_hoc_tu_nhien`)**: **125 câu / 2 kỳ** (64 câu Giữa HK1 + 61 câu Cuối HK1 [40 TN + 6 Đ/S + 15 TL] tại `khtn7_cuoi_hk1.json`, 4 hình SVG tại `public/images/khtn7/`).
  - **Tiếng Anh (`tieng_anh`)**: **113 câu Cuối HK1 local** (73 TN + 3 Đ/S + 37 TL tại `tienganh7_cuoi_hk1.json`, 6 hình SVG tại `public/images/english7_ck1/`) + ghép song song Giữa HK1 từ Firestore `tienganh7_gki` không ghi đè dữ liệu local; bổ sung `formatText.jsx` hiển thị gạch chân `__text__`.
  - **Công nghệ (`cong_nghe`)**: **106 câu / 2 kỳ** (46 câu Giữa HK1 + 60 câu Cuối HK1 [50 TN + 5 Đ/S + 5 TL] tại `congnghe7_cuoi_hk1.json`).
  - **Tin học (`tin_hoc`)**: **70 câu** trắc nghiệm.
  - **Lịch sử & Địa lí (`lich_su_dia_li`)**: **49 câu Cuối HK1** (44 TN + 1 Đ/S + 4 TL tại `ls_dl7_cuoi_hk1.json`).
  - **GD địa phương (`gd_dia_phuong`)**: **26 câu Cuối HK1** (2 chuyên đề TP.HCM tại `gd_dia_phuong7_cuoi_hk1.json`).
  - **PET B1 (`pet_b1`)**: **20 câu** mẫu theo kỹ năng.
- [x] Nâng cấp `ToanExam.jsx`, `NguVanExam.jsx`, `GdcdExam.jsx` lọc danh sách đề theo kỳ (`term`) đang chọn; sửa UX `App.jsx` không hiển thị tab rỗng `(0)` với môn chỉ có 1 dạng câu hỏi.
- [x] Nâng cấp toàn diện dạng bài Đúng / Sai (`TrueFalseQuestion.jsx` hỗ trợ `context` + `question.image`, chấm thang Bộ GD&ĐT qua `lib/trueFalse.js`).
- [x] **Mở rộng PWA thành 3 Tab chính** (`📝 Luyện tập & Thi thử`, `📖 Bài giảng`, `🧠 Động não`) dùng chung 10 thẻ môn học và tách chunk `React.lazy()`:
  - **Tab 📖 Bài giảng** (`src/components/lessons/`): TipTap v3 + KaTeX, Reader Mode mặc định + nút `✏️ Chỉnh sửa`, H1–H3, màu chữ, highlight, checklist, bảng, 4 Callout boxes, công thức Toán/KHTN, ảnh WebP 2 tầng (căn cỡ 50%/75%/100% + chú thích), nhúng video YouTube/Vimeo/MP4.
  - **Tab 🧠 Động não** (`src/components/brainstorm/`): Sơ đồ tư duy (`@xyflow/react` + nhập dàn ý nhanh), Bảng trắng & Sticky Notes (`@excalidraw/excalidraw` `vi-VN`), Ghi chú nhanh Outline (`QuickOutlineEditor.jsx`), hỗ trợ Auto-save + Toàn màn hình.
  - **Xử lý ảnh thông minh & Offline-First**: `src/lib/imageProcessor.js` (timeout Firebase Storage 3.5s + ghi nhớ fallback phiên sang WebP DataURL + kiểm tra `< 850 KB`), mở rộng `firebase.js` (`lessons`, `brainstorms`) và `public/sw.js` (`sotay-v4`).
- [x] **Nạp 3 bài giảng Ngữ văn 7 lên Firestore `lessons`** (upsert idempotent `setDoc(..., { merge: true })`, đồng bộ `chapter: "Ngữ văn 7 – Ôn tập HK1"`, chỉ nội dung bài giảng Phần A, chuẩn Unicode NFC): `nguvan7_hk1_pho_tu` (`is_pinned: true`), `nguvan7_hk1_dau_cau`, `nguvan7_hk1_bien_phap_tu_tu`.
- [x] **Nạp 3 Sơ đồ tư duy (Mind Map) Ngữ văn 7 lên Firestore `brainstorms`** (Cách A: thu gọn sẵn cấp 3–4 tại cấp 2): `nguvan7_hk1_mindmap_bieu_cam` (`is_pinned: true`), `nguvan7_hk1_mindmap_dan_y_me` (51 nhánh), `nguvan7_hk1_mindmap_me_ca_dao` (49 nhánh).
- [x] **Nâng cấp UI/UX Động não & MindMapEditor** (commits `4f8724b` → `caf1b60`): tách CSS độc lập `.bs-note-card`, Undo/Redo (`MAX_HISTORY = 40` + `Ctrl+Z`/`Ctrl+Y`), Mở hết/Thu gọn, Đổi màu nhanh 6 màu theo nhánh chọn, Tải lại bản lưu, Sao chép dàn ý Unicode NFC, auto-layout theo kích thước thực tế chống chồng lấn, kéo tự do `root` & giữ `customPos` chống xung đột cục bộ.
- [x] Dọn sạch 2 file nháp cũ (`extract_toan7.py`, `temp.txt`, commit `3e80a52`).
- [x] **Nạp 2 Mind Map & 2 Bài giảng Tiếng Anh 7 – Ôn tập HK1 lên Firestore** (`is_pinned: true`, chuẩn Unicode NFC + IPA):
  - `brainstorms`: `mm_ta7_hk1_pronunciation_stress` (100 nhánh), `mm_ta7_hk1_stress` (72 nhánh).
  - `lessons`: `lec_ta7_hk1_pronunciation_stress` (33 blocks, 1 bảng 8 bẫy), `lec_ta7_hk1_stress` (31 blocks, 2 bảng 6 cặp bẫy & Đáp án Câu II.1–II.6).
- [x] **Nạp Bài giảng Hình học Toán 7 – Ôn tập HK1 & Nâng cấp xem ảnh bài giảng** (commit `3ec32c9`):
  - Lưu ảnh `public/images/math7/so-tay-hinh-hoc-lop7-hk1.jpg` (181 KB) và upsert `lessons/lec_toan7_hk1_hinh_hoc_infographic` (`is_pinned: true`, kèm trọn bộ lý thuyết chi tiết 6 nhóm Hình học HK1 & mẹo trình bày).
  - Nâng cấp `FigureImageView` (`LessonNodeViews.jsx` + `Lessons.css`): hỗ trợ **🔍 Xem toàn màn hình (➕ Phóng to 160%)**, **⬇️ Tải ảnh chất lượng cao** và **🖨️ In tài liệu** ở Reader Mode.
- [x] **Nạp thêm 2 Bài giảng Hình học Toán 7 lên Firestore `lessons` + ảnh infographic tĩnh** (tổng **3 bài giảng Toán 7**):
  - `lessons/lec_toan7_chuong4_tam_giac_bang_nhau` (*Tổng Hợp Kiến Thức Chương IV: Tam Giác Bằng Nhau*, `public/images/math7/tong-hop-chuong-4-tam-giac-bang-nhau.jpg`, commit `27520ce`).
  - `lessons/lec_toan7_khai_niem_hinh_hoc_cot_loi` (*Tóm Tắt Khái Niệm Hình Học Cốt Lõi*, `public/images/math7/tom-tat-hinh-hoc-co-ban-toan-7.jpg`, đầy đủ 5 mục + Bảng Tra Cứu Nhanh 9 dòng, commit `942beae`).
- [x] **Nạp trọn bộ 4 Sơ đồ tư duy Lịch sử & Địa lí 7 lên Firestore `brainstorms` kèm đủ 4/4 ảnh Infographic** (upsert idempotent, mở sẵn tổng quan):
  - `mm_lsdl7_diali_01_bac_a` (*Địa lí – 1: Đặc điểm khu vực Bắc Á*, 21 nhánh, `2.315 bytes`, gắn `/infographics/mm_lsdl7_diali_01_bac_a.jpg`, commit `418537d`).
  - `mm_lsdl7_diali_02_tay_a` (*Địa lí – 2: Đặc điểm khu vực Tây Á*, 17 nhánh, `1.963 bytes`, gắn `/infographics/mm_lsdl7_diali_02_tay_a.jpg`, commit `acc77ad`).
  - `mm_lsdl7_lichsu_01_lao` (*Lịch sử – 1: Thành tựu văn hóa của Vương quốc Lào*, 12 nhánh, `1.474 bytes`, gắn `/infographics/mm_lsdl7_lichsu_01_lao.jpg`, commit `fc0393d`).
  - `mm_lsdl7_lichsu_02_campuchia` (*Lịch sử – 2: Thành tựu văn hóa của Vương quốc Cam-pu-chia*, 14 nhánh, `1.692 bytes`, gắn `/infographics/mm_lsdl7_lichsu_02_campuchia.jpg`, commit `bfcb723`).
- [x] **Tính năng Infographic tổng quan cho Mind Map** (commit `99fb7bc`): hỗ trợ trường tùy chọn `infographicUrl` ở cấp root `brainstorms/{id}`, lưu ảnh tĩnh độ nét gốc tại `public/infographics/`, hiển thị badge `🖼️ Infographic` trong `BrainstormHub.jsx` và nút `🖼️ Infographic tổng quan` mở Lightbox toàn màn hình (phóng to 160%, pinch-zoom, tải ảnh, in khổ ngang, `Esc`) trong `MindMapEditor.jsx`.

## Việc còn lại (TODO)
- [ ] Nạp bổ sung đề cương **Ôn tập cuối HK1** môn **Tin học 7** hoặc thêm câu hỏi **PET B1** nếu phụ huynh gửi thêm tài liệu.
- [ ] Giai đoạn Học kỳ 2: nạp đề cương **Ôn tập giữa HK2** (`HK2_GiuaKy`) và **Ôn tập cuối HK2** (`HK2_CuoiKy`) theo đúng chuẩn `src/data/terms.js`.

## Quy tắc ứng xử
1. **Ngôn ngữ**: Luôn trả lời tiếng Việt với user này
2. **Không cảnh báo thừa**: Key `AQ.xxx` là ĐÚNG, không cần cảnh báo
3. **Đọc file trước**: Trước khi sửa bất kỳ file nào, đọc nội dung hiện tại
4. **PowerShell 5.1**: Không dùng `&&` hay `||` khi chạy lệnh terminal trên Windows PowerShell 5.1 (dùng `;` và kiểm tra `$LASTEXITCODE`)
5. **Lint & Build check**: Sau khi sửa code, chạy `npm run lint` và `npm run build` để xác nhận 0 lỗi mới
6. **Graceful fallback**: Mọi Firebase/Gemini call phải có try/catch và check `isFirebaseConfigured` / `isGeminiConfigured`

## Cách cập nhật memory này
Sau mỗi session có thay đổi lớn, cập nhật đồng bộ:
1. `user_antigravity/PROJECT_MEMORY.md`
2. `user_antigravity/skills/context_hub/SKILL.md`
3. `user_antigravity/skills/continuity_skill/SKILL.md`
4. `user_antigravity/skills/project_context/SKILL.md` (và các skill chuyên biệt nếu API/schema thay đổi)
