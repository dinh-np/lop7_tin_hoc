---
name: project_context
description: >-
  Context kỹ thuật chi tiết từng thành phần của dự án.
  Dùng khi cần hiểu sâu về một component, data flow, hoặc API cụ thể
  trước khi thực hiện thay đổi.
---

# Project Context – Chi Tiết Kỹ Thuật

## Data Flow & Kiến trúc 3 Phân hệ

```
questionBank.js (index — 1.022 câu local / 10 môn)
  ├── tinHocQuestions.js         → 'tin_hoc'           (70 câu TN)
  ├── petB1Questions.js          → 'pet_b1'            (20 câu mẫu có field skill)
  ├── toanQuestions.js           → 'toan'              (subjects/toan7.js [102 Giữa HK1 / 6 đề] + toan7_cuoi_hk1.json [144 Cuối HK1 / 8 đề, 41 SVG])
  ├── nguVanQuestions.js         → 'ngu_van'           (subjects/nguvan7.json [53 Giữa HK1 / 6 đề] + nguvan7_cuoi_hk1.json [78 Cuối HK1 / 10 đề])
  ├── khoaHocTuNhienQuestions.js → 'khoa_hoc_tu_nhien' (subjects/khtn7.json [64 Giữa HK1] + khtn7_cuoi_hk1.json [61 Cuối HK1, 4 SVG])
  ├── tiengAnhQuestions.js       → 'tieng_anh'         (subjects/tienganh7_cuoi_hk1.json [113 Cuối HK1, 6 SVG] + ghép song song Firestore `tienganh7_gki`)
  ├── congNgheQuestions.js       → 'cong_nghe'         (subjects/congnghe7.json [46 Giữa HK1] + congnghe7_cuoi_hk1.json [60 Cuối HK1])
  ├── gdcdQuestions.js           → 'gdcd'              (subjects/gdcd7.json [46 Giữa HK1] + gdcd7_cuoi_hk1.json [90 Cuối HK1 / 6 đề])
  ├── lichSuDiaLiQuestions.js    → 'lich_su_dia_li'    (subjects/ls_dl7_cuoi_hk1.json [49 Cuối HK1: 44 TN + 1 Đ/S + 4 TL])
  ├── gdDiaPhuongQuestions.js    → 'gd_dia_phuong'     (subjects/gd_dia_phuong7_cuoi_hk1.json [26 Cuối HK1])
  └── terms.js                   → chuẩn 4 kỳ học (HK1_GiuaKy, HK1_CuoiKy, HK2_GiuaKy, HK2_CuoiKy)

getQuestionsForSubject(subjectId, part='all'|'mcq'|'essay'|'tf', term='all') → Question[]
getTermsForSubject(subjectId) → { id, label, shortLabel, count, examGroupId }[]
hasEssayQuestions(subjectId, term='all') → true nếu có tự luận trong kỳ
hasTrueFalseQuestions(subjectId, term='all') → true nếu có câu đúng/sai trong kỳ

App.jsx
  ├── mainSection state: 'practice' (mặc định) | 'lessons' | 'brainstorm'
  │   └── Thanh 3 Tab chính (.main-section-tabs) ngay dưới Header
  │
  ├── Khi selectedSubject === null:
  │   └── <SubjectPicker section={mainSection} countsBySubject={...} onSelect={...} />
  │
  ├── Khi mainSection === 'practice' & có subjectId:
  │   ├── Thanh chọn kỳ (nếu môn có ≥2 kỳ, tự mặc định mở kỳ mới nhất HK1_CuoiKy)
  │   ├── Thanh chọn phần: chỉ hiển thị khi activePartTypes > 1 ("🔘 Phần Trắc nghiệm" | "⚖️ Đúng / Sai" | "✍️ Phần Tự luận")
  │   ├── mode 'quiz'   → <Quiz subjectId part term termLabel />
  │   ├── mode 'exam'   → NguVanExam | ToanExam | GdcdExam (nếu kỳ có đề chuẩn) | <Exam subjectId part term termLabel testId />
  │   └── mode 'review' → <Review subjectId part term termLabel />
  │
  ├── Khi mainSection === 'lessons' & có subjectId (React.lazy + Suspense):
  │   └── <LessonsHub subjectId onBack /> → <LessonViewerEditor lesson subjectId onBack />
  │
  └── Khi mainSection === 'brainstorm' & có subjectId (React.lazy + Suspense):
      └── <BrainstormHub subjectId onBack />
            ├── type 'mindmap' → <MindMapEditor /> (@xyflow/react)
            ├── type 'canvas'  → <WhiteboardCanvas /> (@excalidraw/excalidraw)
            └── type 'outline' → <QuickOutlineEditor />
```

## localStorage Schema
```
wrongQ_tin_hoc    → [1, 5, 12, ...]           (array of question ids)
wrongQ_toan       → ['toan7_ck1_de01_tn03']
wrongQ_ngu_van    → ['v7_d1_c3', 'nv7_ck1_de01_c02']
wrongQ_tieng_anh  → ['ta7_ck1_p1_01', ...]
```

## Firestore Schema (Offline-First)
```
submissions/
  subject, mode, test_id, score, correct_count, wrong_count, time_spent_seconds, submitted_at

wrong_answers/
  submission_id, question_id, question_text, question_topic,
  student_answer, correct_answer, explanation, error_reason_type, ai_diagnostic, submitted_at

lessons/
  subject, chapter, title, summary,
  content_json (JSON.stringify của TipTap doc — tránh lỗi nested arrays của Firestore),
  content_text (plain text phục vụ tìm kiếm nhanh),
  is_pinned, size_bytes (< 850 KB), created_at, updated_at, updated_at_ms

brainstorms/
  subject, type ('mindmap' | 'canvas' | 'outline'), topic, title,
  data_serialized (JSON.stringify của nodes/edges, Excalidraw elements/files hoặc items),
  meta_label (VD: '12 nhánh', '8 đối tượng', '15 mục'),
  infographicUrl (tùy chọn, VD: '/infographics/mm_lsdl7_lichsu_01_lao.jpg' — ảnh tĩnh độ nét gốc, không lưu base64),
  is_pinned, size_bytes (< 850 KB), created_at, updated_at, updated_at_ms
```

## Smart Image Pipeline (`src/lib/imageProcessor.js`)
- Nén mọi ảnh tải lên qua HTML5 Canvas sang `image/webp` (`maxWidth: 1200px`, `quality: 0.78`).
- **2 tầng lưu trữ tự động**:
  1. **Tầng 1 (Firebase Storage)**: Upload lên `lessons/{subjectId}/{timestamp}.webp` với **timeout 3.5 giây**. Nếu Storage chưa bật hoặc mạng lỗi, ghi nhớ cờ fallback trong phiên (`storageUnavailableInSession = true`) để các lần chèn ảnh sau không bị chờ.
  2. **Tầng 2 (Inline WebP DataURL)**: Nén gọn (`maxWidth: 960px`, ~60–140 KB/ảnh) nhúng trực tiếp vào document Firestore để hoạt động 100% offline.
- **Chốt chặn dung lượng**: `MAX_SAFE_FIRESTORE_BYTES = 850 * 1024` (~850 KB, dưới ngưỡng 1 MB của Firestore) áp dụng cho cả `lessons` và `brainstorms` (kể cả Excalidraw có dán ảnh).

## Định dạng văn bản nhẹ (`src/lib/formatText.jsx`)
- `renderFormattedText(text)` chuyển `__chuỗi__` thành `<u>chuỗi</u>` (dùng cho phần gạch chân phát âm / từ gạch chân môn Tiếng Anh) và `**chuỗi**` thành `<strong>chuỗi</strong>`, không dùng `dangerouslySetInnerHTML`.
- Được tích hợp trong `Quiz.jsx`, `Exam.jsx`, `Review.jsx` và `QuestionRenderer.jsx`.

## Gemini API chi tiết (`src/lib/gemini.js`)
- **Endpoint**: `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={KEY}`
- **Giới hạn**: Tối đa 5 câu/lần (`mcWrongs.slice(0, 5)`), chỉ áp dụng cho câu trắc nghiệm có `options`, delay 300ms giữa các request, max 300 output tokens.

## Component Props chính

### `<SubjectPicker section countsBySubject onSelect />`
- Tái sử dụng 10 thẻ môn học từ `SUBJECTS` cho cả 3 Tab (`practice` → `X câu hỏi`, `lessons` → `X bài giảng`, `brainstorm` → `X ghi chú`).
- Ở Tab `lessons` và `brainstorm`, cả 10 môn luôn mở sẵn sàng để tạo bài giảng/ghi chú đầu tiên bất cứ lúc nào.

### `<Quiz subjectId part term termLabel />`
- Đọc câu hỏi từ `getQuestionsForSubject(subjectId, part, term)`.
- Nếu kỳ có ≥2 đề chuẩn (`examTitle`), hiện dropdown lọc theo đề trước khi lọc theo `topic`.
- Câu Đúng/Sai render qua `<TrueFalseQuestion mode="practice" />`; câu có `passage` bọc qua `<SplitView>`.

### `<Exam subjectId part term? termLabel? testId? examId? examTitle? durationMinutes? />`
- Không `examId`: random 30 câu trong kỳ đang chọn, timer 45 phút.
- Có `examId`: giữ nguyên thứ tự câu của đề, timer `durationMinutes` (45' / 60' / 90'), topbar sticky + drawer danh sách câu, hỗ trợ đồng thời Trắc nghiệm + Đúng/Sai + Tự luận.

### `<NguVanExam />`, `<ToanExam />`, `<GdcdExam />` (nhận `subjectId, term, termLabel`)
- Lọc danh sách đề chuẩn theo đúng `term` đang chọn (`HK1_CuoiKy` mặc định hoặc `HK1_GiuaKy`).
- Toán: 8 đề Cuối HK1 (90') + 6 đề Giữa HK1 (60'). Ngữ văn 7: 10 đề Cuối HK1 (90') + 6 đề Giữa HK1 (90'). GDCD: 6 đề Cuối HK1 (45').

### `<TrueFalseQuestion question subjectId mode value onChange onComplete showBookmark />`
- Xử lý độc lập `type: 'true_false'`, hỗ trợ cả `context`/`passage` và `question.image` (hiển thị sơ đồ/đồ thị rõ nét toàn chiều rộng).
- Chấm điểm chuẩn Bộ GD&ĐT (1 ý = 0.1, 2 ý = 0.25, 3 ý = 0.5, 4 ý = 1.0) qua `scoreTrueFalse()`.

### Phân hệ `📖 Bài giảng` (`src/components/lessons/`)
- `LessonsHub.jsx`: Danh sách bài giảng realtime theo môn (`subscribeLessons`), tìm kiếm theo tiêu đề/nội dung, lọc theo chương, ghim bài quan trọng, xóa có hộp thoại xác nhận.
- `LessonViewerEditor.jsx`: Mặc định mở **Reader Mode** thoáng mắt; bấm **"✏️ Chỉnh sửa"** trên thanh đầu để bật TipTap Editor, thanh đo dung lượng (`% / 850 KB`) và nút Lưu.
- `lessonExtensions.jsx` + `LessonNodeViews.jsx`: Custom extensions TipTap cho `CalloutExtension` (4 kiểu hộp ghi chú), `MathInlineExtension` (KaTeX), `FigureImageExtension` (cỡ `50%|75%|100%`, chú thích, hỗ trợ **Xem toàn màn hình / Phóng to 160% / Tải ảnh chất lượng cao / In tài liệu** ở Reader Mode), `VideoEmbedExtension` (YouTube/Vimeo/MP4).

### Phân hệ `🧠 Động não` (`src/components/brainstorm/`)
- `BrainstormHub.jsx`: Quản lý ghi chú theo môn (`subscribeBrainstorms`), bộ CSS độc lập `.bs-note-card` (`cursor: pointer`, hover mượt không phụ thuộc `Lessons.css`), hiển thị badge `🖼️ Infographic` khi có `infographicUrl`, chọn tạo mới 1 trong 3 công cụ, lọc theo loại, ghim/xóa có `stopPropagation`.
- `MindMapEditor.jsx`: Sơ đồ tư duy `@xyflow/react` hỗ trợ:
  - **Infographic tổng quan** (`infographicUrl`, ảnh tĩnh trong `public/infographics/`): chỉ hiện nút `🖼️ Infographic tổng quan` khi sơ đồ có ảnh, mở Lightbox toàn màn hình (phóng to 160%, pinch-zoom iPad/Mobile, tải ảnh, in khổ ngang, phím `Esc`), tự động bảo toàn `infographicUrl` khi auto-save.
  - Undo/Redo (`MAX_HISTORY = 40` snapshot, phím tắt `Ctrl+Z` / `Ctrl+Y` / `Cmd+Shift+Z`).
  - Auto-layout 2 pha theo kích thước thực tế (`measuredDims` + fallback `estimateNodeSize`, `NODE_GAP_Y = 24px`, `RANK_GAP_X = 68px`) chống chồng lấn node nhiều dòng; kéo tự do `root` và giữ `customPos` với Pass 3 chống xung đột cục bộ.
  - Công cụ nhanh: Thêm nhánh, **✨ Căn đều nhánh**, **🎯 Vừa khung hình**, **📂 Mở hết / 📁 Thu gọn**, **🎨 Đổi màu nhanh 6 màu** cho nhánh đang chọn + nhánh con, **↺ Tải lại bản lưu**, **📋 Sao chép dàn ý** (Unicode NFC), và **⚡ Nhập nhanh từ dàn ý**.
- `WhiteboardCanvas.jsx`: Bảng trắng `@excalidraw/excalidraw` (`langCode="vi-VN"`), thanh dán nhanh Sticky Notes 5 màu, tự nén ảnh dán vào bảng và kiểm tra `< 850 KB`.
- `QuickOutlineEditor.jsx`: Dàn ý phân cấp nhanh thân thiện bàn phím & cảm ứng iPad (`Tab`/`Shift+Tab` hoặc nút `⬅️`/`➡️`, tích hoàn thành, tô nổi bật).

## Package.json dependencies (chính)
```json
{
  "dependencies": {
    "@excalidraw/excalidraw": "^0.18.0",
    "@tiptap/extension-color": "^3.22.3",
    "@tiptap/extension-highlight": "^3.22.3",
    "@tiptap/extension-placeholder": "^3.22.3",
    "@tiptap/extension-table": "^3.22.3",
    "@tiptap/extension-task-item": "^3.22.3",
    "@tiptap/extension-task-list": "^3.22.3",
    "@tiptap/extension-text-align": "^3.22.3",
    "@tiptap/extension-text-style": "^3.22.3",
    "@tiptap/extension-underline": "^3.22.3",
    "@tiptap/react": "^3.22.3",
    "@tiptap/starter-kit": "^3.22.3",
    "@xyflow/react": "^12.10.2",
    "firebase": "^12.11.0",
    "katex": "^0.16.45",
    "react": "^19.2.4",
    "react-dom": "^19.2.4",
    "react-markdown": "^10.1.0",
    "remark-gfm": "^4.0.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^6.0.1",
    "oxlint": "^1.57.0",
    "vite": "^8.0.2"
  }
}
```

## Git & Deploy
- **GitHub**: `dinh-np/lop7_tin_hoc` (branch `main`)
- **Vercel**: `lop7-tin-hoc` (`https://lop7-tin-hoc.vercel.app/`)
- **Deploy checklist**:
  1. `npm run lint` → 0 errors
  2. `npm run build` → 0 errors
  3. `git push origin main` → Vercel tự động build & deploy
