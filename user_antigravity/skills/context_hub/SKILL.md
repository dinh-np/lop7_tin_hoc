---
name: context_hub
description: >-
  Hub tổng hợp toàn bộ context của dự án Cổng Ôn Tập Lớp 7.
  Đọc file này TRƯỚC TIÊN khi bắt đầu bất kỳ task nào trong project này
  để nắm đủ bối cảnh mà không cần hỏi lại user.
---

# Context Hub – Cổng Ôn Tập Lớp 7

## Dự án là gì?
PWA tự học & ôn thi **đa môn cho học sinh lớp 7** (con của user) gồm **3 phân hệ chính**:
1. **📝 Luyện tập & Thi thử** (10 môn / **1.022 câu local** + đề Giữa HK1 Tiếng Anh đồng bộ từ Firestore).
2. **📖 Bài giảng** (Trình đọc & soạn bài giảng tương tác đa phương tiện với TipTap v3 + KaTeX).
3. **🧠 Động não** (Sơ đồ tư duy React Flow, Bảng trắng & Sticky Notes Excalidraw, Ghi chú nhanh Outline).

User là **phụ huynh** — cùng con soạn bài/ghi chú trên Laptop & iPad, đồng thời giám sát kết quả thi từ xa qua **Firebase Console** (Firestore).

## Tech Stack (hiện tại)
| Thành phần | Version | Ghi chú |
|------------|---------|---------|
| React | 19 | Code-splitting `React.lazy()` + `Suspense` cho Tab Bài giảng & Động não |
| Vite | 8 | Build output → `dist/` |
| Firebase Firestore + Storage | web SDK | Offline-First (`persistentLocalCache` + `persistentMultipleTabManager`), project `sotayontap-4c27e` |
| Gemini | 2.0 Flash | `gemini-2.0-flash` chẩn đoán tối đa 5 câu trắc nghiệm sai |
| TipTap + KaTeX | `@tiptap/react` ^3.35 + `katex` ^0.19 | Phân hệ **📖 Bài giảng** (Rich Text, Callout, Bảng, Toán/KHTN, Ảnh, Video) |
| React Flow + Excalidraw | `@xyflow/react` ^13.1 + `@excalidraw/excalidraw` ^0.18 | Phân hệ **🧠 Động não** (Mind Map & Bảng trắng `vi-VN`) |
| react-markdown + remark-gfm | | Render đáp án mẫu & bảng biểu GFM cho câu tự luận |
| CSS | Vanilla | Be Vietnam Pro font, WCAG tap target `min-height: 48px` |

> Supabase đã bị thay thế hoàn toàn bằng Firebase (thư mục `supabase/` chỉ giữ để tham khảo).

## File quan trọng nhất
| File | Vai trò |
|------|---------|
| `src/App.jsx` | Shell 3 Tab chính (`practice`, `lessons`, `brainstorm`), điều hướng môn, kỳ học (`term`) và dạng bài |
| `src/components/SubjectPicker.jsx` | Trang chủ hiển thị 10 thẻ môn học dùng chung cho cả 3 Tab (`X câu hỏi` / `X bài giảng` / `X ghi chú`) |
| `src/data/subjects.js` | Danh sách 10 môn học (`tin_hoc`, `toan`, `khoa_hoc_tu_nhien`, `ngu_van`, `tieng_anh`, `lich_su_dia_li`, `gdcd`, `cong_nghe`, `gd_dia_phuong`, `pet_b1`) |
| `src/data/terms.js` | Chuẩn 4 kỳ ôn tập (`HK1_GiuaKy`, `HK1_CuoiKy`, `HK2_GiuaKy`, `HK2_CuoiKy`) |
| `src/data/questionBank.js` | Index 10 môn, lọc theo `part` & `term`, `syncSubjectData()` (ghép song song `tienganh7_gki` an toàn) |
| `src/data/subjects/toan7.js`, `toan7_cuoi_hk1.json` | Toán 7: 102 câu Giữa HK1 (6 đề) + 144 câu Cuối HK1 (8 đề: 96 TN + 48 TL, 41 SVG `public/images/math7_ck1/`) = **246 câu** |
| `src/data/subjects/nguvan7.json`, `nguvan7_cuoi_hk1.json` | Ngữ văn 7: 53 câu Giữa HK1 (6 đề) + 78 câu Cuối HK1 (10 đề: 68 Đọc hiểu + 10 Viết) = **131 câu** |
| `src/data/subjects/tienganh7_cuoi_hk1.json` | Tiếng Anh 7: **113 câu** Cuối HK1 (73 TN + 3 Đ/S + 37 TL, 6 SVG `public/images/english7_ck1/`) + merge Giữa HK1 từ Firestore |
| `src/data/subjects/khtn7.json`, `khtn7_cuoi_hk1.json` | KHTN 7: 64 câu Giữa HK1 + 61 câu Cuối HK1 (40 TN + 6 Đ/S + 15 TL, 4 SVG `public/images/khtn7/`) = **125 câu** |
| `src/data/subjects/congnghe7.json`, `congnghe7_cuoi_hk1.json` | Công nghệ 7: 46 câu Giữa HK1 + 60 câu Cuối HK1 (50 TN + 5 Đ/S + 5 TL) = **106 câu** |
| `src/data/subjects/gdcd7.json`, `gdcd7_cuoi_hk1.json` | GDCD 7: 46 câu Giữa HK1 + 90 câu Cuối HK1 (6 đề: Đề 01 → Đề 06) = **136 câu** |
| `src/data/subjects/ls_dl7_cuoi_hk1.json` | Lịch sử & Địa lí 7: **49 câu** Cuối HK1 (44 TN + 1 Đ/S + 4 TL) |
| `src/data/subjects/gd_dia_phuong7_cuoi_hk1.json` | GD địa phương 7: **26 câu** Cuối HK1 (2 chuyên đề TP.HCM) |
| `src/components/lessons/*` | Phân hệ **📖 Bài giảng** (`LessonsHub`, `LessonViewerEditor`, `LessonToolbar`, `lessonExtensions`, `LessonNodeViews`) |
| `src/components/brainstorm/*` | Phân hệ **🧠 Động não** (`BrainstormHub`, `MindMapEditor`, `WhiteboardCanvas`, `QuickOutlineEditor`) |
| `src/components/Exam.jsx`, `NguVanExam.jsx`, `ToanExam.jsx`, `GdcdExam.jsx` | Thi thử ngẫu nhiên 30 câu hoặc thi trọn vẹn theo đề chuẩn từng kỳ (`term`) |
| `src/components/TrueFalseQuestion.jsx` + `src/lib/trueFalse.js` | Dạng câu Đúng / Sai độc lập (hỗ trợ `context` & `image`, chấm thang Bộ GD&ĐT) |
| `src/lib/formatText.jsx` | `renderFormattedText()`: hiển thị gạch chân `__text__` → `<u>` (Tiếng Anh) và in đậm `**text**` → `<strong>` |
| `src/lib/imageProcessor.js` | Nén ảnh WebP Canvas 2 tầng (Storage timeout 3.5s → fallback WebP DataURL) + chốt chặn `< 850 KB` |
| `src/lib/firebase.js` | Firestore Offline-First cho `submissions`, `wrong_answers`, `lessons`, `brainstorms` + Storage helper |
| `src/lib/gemini.js` | `diagnoseWrongAnswer()`, `batchDiagnose()` |
| `public/sw.js` | Service Worker `sotay-v4` (App Shell + `MEDIA_CACHE` lưu ảnh bài giảng offline) |
| `GEMINI.md` | Rules tự động load mỗi session |

## .env.local
Chứa `VITE_GEMINI_API_KEY` (dạng `AQ.xxx`) và 6 biến `VITE_FIREBASE_*`. Không ghi giá trị thật vào tài liệu; không commit file này.
> Key `AQ.xxx` là format MỚI của Google AI Studio — hợp lệ.

## Môn học & trạng thái câu hỏi (Tổng local: 1.022 câu / 10 môn)
| id | Môn | Câu hỏi |
|----|-----|---------|
| `tin_hoc` | Tin học 💻 | ✅ 70 câu |
| `toan` | Toán 📐 | ✅ 246 câu / 14 đề (102 Giữa HK1 / 6 đề + 144 Cuối HK1 / 8 đề: 96 TN + 48 TL) + **3 bài giảng Hình học** (`lessons`) |
| `khoa_hoc_tu_nhien` | KHTN 🔬 | ✅ 125 câu (64 Giữa HK1 + 61 Cuối HK1: 40 TN + 6 Đ/S + 15 TL) |
| `ngu_van` | Ngữ văn 7 📖 | ✅ 131 câu tự luận / 16 đề (53 Giữa HK1 / 6 đề + 78 Cuối HK1 / 10 đề) + **3 bài giảng** (`lessons`) + **3 Mind Map** (`brainstorms`) |
| `tieng_anh` | Tiếng Anh 🇬🇧 | ✅ 113 câu Cuối HK1 local (73 TN + 3 Đ/S + 37 TL) + merge Giữa HK1 Firestore + **2 bài giảng** (`lessons`) + **2 Mind Map** (`brainstorms`) |
| `cong_nghe` | Công nghệ ⚙️ | ✅ 106 câu (46 Giữa HK1 + 60 Cuối HK1: 50 TN + 5 Đ/S + 5 TL) |
| `gdcd` | GDCD 🏛️ | ✅ 136 câu (46 Giữa HK1 + 90 Cuối HK1 / 6 đề: Đề 01 → Đề 06) |
| `lich_su_dia_li` | Lịch sử & Địa lí 🗺️ | ✅ 49 câu Cuối HK1 (44 TN + 1 Đ/S + 4 TL) + **4 Mind Map** (`brainstorms`) |
| `gd_dia_phuong` | GD địa phương 🏠 | ✅ 26 câu Cuối HK1 (2 chuyên đề TP.HCM) |
| `pet_b1` | PET B1 English 🎓 | ✅ 20 câu mẫu |

## Luồng hoạt động app
```
Header ("Ôn Tập Lớp 7" + nút "Cài App")
  └── Thanh 3 Tab chính (Top-level Navigation):
       ├── 1. 📝 Luyện tập & Thi thử (Mặc định)
       │     └── SubjectPicker (10 môn) → chọn môn:
       │          ├─ Thanh chọn kỳ (nếu môn có ≥2 kỳ, mặc định mở kỳ mới nhất HK1_CuoiKy)
       │          ├─ Thanh chọn dạng bài (chỉ hiện khi kỳ có ≥2 dạng: Trắc nghiệm / Đúng-Sai / Tự luận)
       │          ├─ "Luyện Tập"  → Quiz.jsx (lọc theo kỳ → đề → topic, lưu sai vào localStorage)
       │          ├─ "Thi Thử"    → NguVanExam / ToanExam / GdcdExam (nếu có đề chuẩn) | Exam.jsx (random 30 câu, 45')
       │          └─ "Sổ Tay Sai" → Review.jsx (wrongQ_${subjectId}, lọc theo kỳ & phần)
       │
       ├── 2. 📖 Bài giảng (Lazy-loaded)
       │     └── SubjectPicker (10 môn, đếm "X bài giảng") → LessonsHub (tìm kiếm, lọc chương, ghim, xóa có confirm)
       │          └── LessonViewerEditor (mặc định Reader Mode sạch đẹp → bấm "✏️ Chỉnh sửa" mở TipTap + KaTeX)
       │
       └── 3. 🧠 Động não (Lazy-loaded)
             └── SubjectPicker (10 môn, đếm "X ghi chú") → BrainstormHub (tạo mới 1 trong 3 loại, lọc, ghim, xóa có confirm)
                  ├─ 🌿 Sơ đồ tư duy → MindMapEditor.jsx (@xyflow/react + nhập nhanh dàn ý)
                  ├─ 🎨 Bảng trắng   → WhiteboardCanvas.jsx (@excalidraw/excalidraw vi-VN + Sticky Notes bar)
                  └─ 📝 Ghi chú nhanh → QuickOutlineEditor.jsx (dàn ý phân cấp cảm ứng)
```

## Các skills có sẵn
- `continuity_skill` — checklist mỗi đầu session
- `project_context` — context chi tiết từng thành phần, schema & props
- `them-cau-hoi` — thêm câu hỏi/đề thi mới theo chuẩn `terms.js`
- `firebase-firestore` — quản lý Firestore (`submissions`, `wrong_answers`, `lessons`, `brainstorms`) & nén ảnh 2 tầng
- `deploy-vercel` — quy trình deploy tự động lên Vercel qua GitHub
- `gemini-ai` — cấu hình & debug Gemini 2.0 Flash
