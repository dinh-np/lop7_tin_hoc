# Dự án: Sổ Tay Ôn Tập Của Con

## Tổng quan
PWA ôn thi đa môn cho học sinh lớp 7. Stack: React 19 + Vite 8 + Firebase Firestore (Offline-First) + Gemini AI.

**Cập nhật 2026-10-02**: Migrate hoàn toàn từ Supabase Local → Firebase Firestore. Đã test local + Vercel production.
**Cập nhật 2026-10-03**: Thêm dữ liệu KHTN, LS&ĐL, GDCD, Ngữ văn (6 đề); tách phần Trắc nghiệm/Tự luận; Split-View + thi theo đề cho Ngữ văn.
**Cập nhật 2026-10-04**: 
- Fix lỗi IndexedDB cache trên iOS (sử dụng `navigator.storage.persist()`).
- Tích hợp môn Toán 7 với 6 đề thi, hiển thị dưới dạng card chọn đề giống Ngữ văn.
- Cải tiến cơ chế đồng bộ Firestore (`fetchSubjectDataFromFirestore` & `syncSubjectData`), ưu tiên lấy mảng `questions` thay thế mảng tĩnh, tự động đồng bộ khi mở môn. Thêm nút Force Refresh (Đồng bộ đề mới) + Toast notification.
**Cập nhật 2026-10-06**: Tích hợp môn Công nghệ 7 (Giữa kỳ 1) với dữ liệu lấy từ Firestore. Bổ sung hỗ trợ dạng bài Đúng/Sai (`TrueFalseQuestion`) và giao diện chia 3 tab (Trắc nghiệm, Đúng / Sai, Tự luận) trên Dashboard.
**Cập nhật 2026-10-07**: Kích hoạt môn Tiếng Anh 7 (Giữa kỳ 1) trên Dashboard. Sử dụng data placeholder để kích hoạt UI "Sẵn sàng" ban đầu (114 câu), sau đó tự động tải mảng `questions` thực tế từ Firestore (`tienganh7_gki`) qua hàm `syncSubjectData` khi người dùng chọn môn.
**Cập nhật 2026-10-15**: Nâng cấp dạng Đúng/Sai. Fix lỗi tab "Đúng / Sai" hiện textarea tự luận (Quiz/Exam/Review rơi vào nhánh "không có options"). Tạo component riêng `TrueFalseQuestion.jsx/.css` + helper `lib/trueFalse.js`; cập nhật 4 câu Đ/S Công nghệ (`cn7_tf_01..04`, có `topic`, `context`, `key`, `explanation` từng ý).
**Cập nhật 2026-12-06**:
- Xây dựng hệ thống phân loại theo 4 kỳ học (`src/data/terms.js`: `HK1_GiuaKy`, `HK1_CuoiKy`, `HK2_GiuaKy`, `HK2_CuoiKy`) kèm bộ lọc kỳ trong `questionBank.js` (`getQuestionsForSubject(id, part, term)`, `getTermsForSubject(id)`) và thanh chọn kỳ trên `App.jsx` (mặc định mở kỳ mới nhất, tuyệt đối không trộn câu giữa các kỳ).
- Chuẩn hóa 46 câu GDCD cũ (`gdcd7.json`) về kỳ `HK1_GiuaKy` (*Ôn tập giữa HK1*), giữ nguyên 100% nội dung và ID cũ (`gdcd7_tn01..40`, `gdcd7_tl01..06`).
- Nạp **Đề 01** và **Đề 02** môn GDCD 7 kỳ **Ôn tập cuối HK1** (Bài 4: Giữ chữ tín, Bài 5: Bảo tồn di sản văn hóa, Bài 6: Ứng phó với tâm lí căng thẳng) tại `src/data/subjects/gdcd7_cuoi_hk1.json` (mỗi đề 12 TN + 3 TL, 45 phút → 30 câu Cuối HK1, tổng GDCD = 76 câu).
- Tạo `GdcdExam.jsx` (chọn đề thi thử theo kỳ), nâng cấp chế độ thi theo đề (`Exam.jsx` nhánh `examId`) hỗ trợ đầy đủ Trắc nghiệm + Đúng/Sai + Tự luận; bổ sung bộ lọc theo đề trong `Quiz.jsx` và cơ chế `clearAll` theo phạm vi kỳ/phần đang xem trong `Review.jsx`. Commit `d7dab32` đã push lên `main`.
**Cập nhật 2026-12-07**:
- Thay thế dữ liệu Giữa HK1 cũ (`ls_dl7.json`) của môn **Lịch sử & Địa lí 7** bằng bộ đề cương **Ôn tập cuối HK1 (2026–2027)** tại `src/data/subjects/ls_dl7_cuoi_hk1.json` (**49 câu**: 44 TN [22 LS + 22 ĐL] + 1 Đúng/Sai + 4 Tự luận, đối chiếu chuẩn SGK KNTT).
- Chuẩn hóa `lichSuDiaLiQuestions.js` theo mẫu phân loại kỳ `terms.js` (`HK1_CuoiKy` / `"Ôn tập cuối HK1"`), loại bỏ nhánh sync doc cũ `ls_dl_7_gki` trong `questionBank.js` để tránh Firestore ghi đè dữ liệu mới.
- Nạp trọn bộ **26 câu trắc nghiệm** môn **Giáo dục địa phương 7 – Ôn tập cuối HK1** (`gd_dia_phuong7_cuoi_hk1.json` + loader `gdDiaPhuongQuestions.js`, 2 chuyên đề: *Lịch sử TP.HCM X–XVI* [15 câu] và *Bảo tồn di sản văn hóa TP.HCM* [11 câu], ID `gddp7_ck1_tn01..26`) → hoàn thiện **10/10 môn sẵn sàng**.
**Cập nhật 2026-12-08**:
- Nạp trọn bộ **60 câu hỏi** môn **Công nghệ 7 – Ôn tập cuối HK1** tại `src/data/subjects/congnghe7_cuoi_hk1.json` (`50` TN + `5` Đúng/Sai + `5` Tự luận, ID `cn7_ck1_tn01..50`, `tf01..05`, `tl01..05`, đối chiếu chuẩn SGK KNTT) song song với **46 câu Giữa HK1** cũ (`congnghe7.json`, giữ nguyên 100%) → tổng **106 câu / 2 kỳ**.
- Chuẩn hóa `congNgheQuestions.js` theo `terms.js` (`HK1_GiuaKy` & `HK1_CuoiKy`, fallback `topic` cho dữ liệu cũ) và loại bỏ nhánh ghi đè doc cũ `congnghe_7_hk1` trong `syncSubjectData()` của `questionBank.js`.
- Nạp trọn bộ **61 câu hỏi** môn **Khoa học Tự nhiên 7 – Ôn tập cuối HK1** tại `src/data/subjects/khtn7_cuoi_hk1.json` (`40` TN + `6` Đúng/Sai + `15` Tự luận, ID `khtn7_ck1_tn01..40`, `tf01..06`, `tl01..15`, đối chiếu chuẩn SGK KNTT) song song với **64 câu Giữa HK1** cũ (`khtn7.json`, giữ nguyên 100%) → tổng **125 câu / 2 kỳ**; chuẩn hóa `khoaHocTuNhienQuestions.js` theo `terms.js` (`HK1_GiuaKy` & `HK1_CuoiKy`, fallback `topic: q.topic || q.part || category`).
- Bổ sung 4 hình vẽ SVG trực quan tại `public/images/khtn7/` (`ck1_tf01_nacl.svg`, `ck1_tf02_o2.svg`, `ck1_tf05_song_am.svg`, `ck1_tl07_do_thi_st.svg`) và hỗ trợ hiển thị `question.image` trong `TrueFalseQuestion.jsx/.css` (hiển thị toàn chiều rộng khi có hình sơ đồ/đồ thị, tránh lặp thẻ `<img>` ở `Quiz.jsx`, `Exam.jsx`, `Review.jsx`).
- Nạp trọn bộ **8 đề Toán 7 – Ôn tập cuối HK1** tại `src/data/subjects/toan7_cuoi_hk1.json` (**144 câu**: `96` TN + `48` TL, 90 phút/đề, ID `toan7_ck1_de01_tn01..tl06` → `de08`, chuẩn Unicode toán học sạch không LaTeX thô, đối chiếu SGK Toán 7 KNTT) song song với **6 đề Giữa HK1** cũ (`toan7.js`, 102 câu, 60 phút/đề, giữ nguyên 100%) → tổng **246 câu / 14 đề / 2 kỳ**; tạo **41 hình vẽ & biểu đồ SVG** trong `public/images/math7_ck1/`.
- Chuẩn hóa `toanQuestions.js` theo `terms.js` (`HK1_GiuaKy` & `HK1_CuoiKy`) và nâng cấp `ToanExam.jsx` + `App.jsx` theo chuẩn `GdcdExam.jsx` (lọc đề theo kỳ đang chọn, mặc định mở `Ôn tập cuối HK1`).
- Nạp trọn bộ **10 đề Ngữ văn 7 – Ôn tập cuối HK1** tại `src/data/subjects/nguvan7_cuoi_hk1.json` (**78 câu**: `68` Đọc hiểu tản văn/tùy bút + `10` Phần II. Viết bài văn biểu cảm, 90 phút/đề, ID `nv7_ck1_de01_c01..viet` → `de10`, `reading_passage` ghi tên tác phẩm, tác giả, tóm tắt ngắn, chú thích từ khó và chỉ dẫn trang đề cương PDF, đối chiếu SGK Ngữ văn 7 KNTT) song song với **6 đề Giữa HK1** cũ (`nguvan7.json`, 53 câu, giữ nguyên 100%) → tổng **131 câu / 16 đề / 2 kỳ**.
- Chuẩn hóa `nguVanQuestions.js` theo `terms.js`, nâng cấp `NguVanExam.jsx` lọc đề theo kỳ, và sửa logic chia dạng câu hỏi ở `App.jsx` để môn thuần tự luận (`mcqCount === 0`) mở thẳng câu tự luận không bị kẹt ở tab Trắc nghiệm (0) rỗng.
- Nạp trọn bộ **Tiếng Anh 7 – Ôn tập cuối HK1** tại `src/data/subjects/tienganh7_cuoi_hk1.json` + loader `src/data/tiengAnhQuestions.js` (**113 câu / 8 phần**: `73` TN + `3` Đúng/Sai [12 ý] + `37` Tự luận, ID `ta7_ck1_p1_01..p8_17`, đối chiếu SGK Global Success) và tạo **6 hình SVG** trong `public/images/english7_ck1/` (4 biển báo câu 42–45 + 2 khung từ điển *lifestyle*, *community*).
- Bổ sung helper nhẹ `src/lib/formatText.jsx` (`renderFormattedText`) hỗ trợ gạch chân `<u>` cho `__text__` (phát âm/cụm gạch chân) và `<strong>` cho `**text**` trên `Quiz.jsx`, `Exam.jsx`, `Review.jsx`, `QuestionRenderer.jsx`; nâng cấp `syncSubjectData('tieng_anh')` trong `questionBank.js` sang ghép song song `HK1_GiuaKy` (Firestore `tienganh7_gki`, chuẩn hóa chống trùng ID) + `HK1_CuoiKy` (local offline-first) — tuyệt đối không ghi đè mất dữ liệu local. Toàn app 10 môn đạt **962 câu local** (cộng thêm Giữa HK1 Tiếng Anh từ Firestore khi đồng bộ).
**Cập nhật 2026-12-15**:
- Mở rộng PWA thành **3 Tab chính** ngay dưới Header (`App.jsx` + `SubjectPicker.jsx` tái sử dụng 10 ô thẻ môn học cho cả 3 phân hệ): **📝 Luyện tập & Thi thử** (mặc định, giữ nguyên 100% 962 câu / 10 môn), **📖 Bài giảng**, và **🧠 Động não**. Toàn bộ thư viện nặng được tách chunk qua `React.lazy()` + `Suspense`.
- Xây dựng phân hệ **📖 Bài giảng (`src/components/lessons/`)** dùng **TipTap v3 (`@tiptap/react`) + KaTeX**: mặc định mở ở **Reader Mode** sạch đẹp kèm nút **✏️ Chỉnh sửa** trên thanh đầu; hỗ trợ H1–H3, màu chữ, tô sáng, checklist, bảng biểu, 4 kiểu Callout Box (`💡 Ghi nhớ`, `⚠️ Lưu ý`, `📌 Ví dụ`, `🎯 Mẹo`), công thức Toán/KHTN (KaTeX live preview), chèn ảnh nén WebP 2 tầng (`imageProcessor.js`: Storage timeout 3.5s → fallback WebP DataURL < 850 KB) có căn cỡ 50%/75%/100% + chú thích, và nhúng video YouTube/Vimeo/MP4 trực tiếp.
- Xây dựng phân hệ **🧠 Động não (`src/components/brainstorm/`)** với 3 công cụ tư duy theo từng môn: **🌿 Sơ đồ tư duy** (`@xyflow/react` + dựng cây nhanh từ dàn ý + thu gọn/mở rộng/đổi màu nhánh), **🎨 Bảng trắng & Sticky Notes** (`@excalidraw/excalidraw` giao diện `vi-VN`, thanh dán nhanh Sticky Notes, nén ảnh đính kèm & kiểm tra `< 850 KB`), và **📝 Ghi chú nhanh (Outline)** phân cấp cảm ứng iPad, hỗ trợ Auto-save + nút Lưu + chế độ Toàn màn hình.
- Mở rộng `firebase.js` thêm realtime listener Offline-First (`onSnapshot` từ IndexedDB) và CRUD cho 2 collection mới `lessons` và `brainstorms`; nâng cấp `public/sw.js` (`sotay-v4`) cache ảnh bài giảng từ Firebase Storage để xem offline.
**Cập nhật 2026-12-18**:
- Nạp thêm **Đề 03, Đề 04, Đề 05, Đề 06** môn **GDCD 7 – Ôn tập cuối HK1** vào `src/data/subjects/gdcd7_cuoi_hk1.json` (commit `c78103c`, +60 câu = 48 TN + 12 TL, mỗi đề 45 phút) → môn GDCD đạt **136 câu** (`46` Giữa HK1 + `90` Cuối HK1 / **6 đề**), tổng toàn ứng dụng đạt **1.022 câu local** (+ Giữa HK1 Tiếng Anh ghép song song từ Firestore).
- Đồng bộ nhãn hiển thị môn Ngữ văn trong `src/data/subjects.js` thành **"Ngữ văn 7"** (giữ nguyên khóa nội bộ `id: 'ngu_van'`, commit `1342aee`) để phân biệt rõ với lớp 8, 9 sau này.
- Nạp **3 bài giảng Ngữ văn 7** (chỉ nội dung bài giảng Phần A, chuẩn hóa Unicode NFC sang TipTap JSON) trực tiếp lên Firestore `lessons` bằng upsert idempotent (`setDoc(..., { merge: true })`), đồng bộ `chapter: "Ngữ văn 7 – Ôn tập HK1"`:
  + `lessons/nguvan7_hk1_pho_tu` (*Phó từ*, `is_pinned: true`)
  + `lessons/nguvan7_hk1_dau_cau` (*Dấu câu*, `is_pinned: false`)
  + `lessons/nguvan7_hk1_bien_phap_tu_tu` (*Biện pháp tu từ*, `is_pinned: false`)
- Nạp **3 Sơ đồ tư duy (Mind Map) Ngữ văn 7** trực tiếp lên Firestore `brainstorms` bằng upsert idempotent (`setDoc(..., { merge: true })`, Cách A: mở gốc + cấp 1 + cấp 2, thu gọn sẵn cấp 3–4):
  + `brainstorms/nguvan7_hk1_mindmap_bieu_cam` (*Viết bài văn biểu cảm về con người hoặc sự việc*, `is_pinned: true`)
  + `brainstorms/nguvan7_hk1_mindmap_dan_y_me` (*Dàn ý: Biểu cảm về người mẹ*, 51 nhánh, `is_pinned: false`)
  + `brainstorms/nguvan7_hk1_mindmap_me_ca_dao` (*Dàn ý: Biểu cảm về người mẹ — mạch ca dao*, 49 nhánh, `is_pinned: false`)
- Nâng cấp toàn diện UI/UX phân hệ **🧠 Động não** (`BrainstormHub.jsx`, `MindMapEditor.jsx`, `Brainstorm.css`):
  + Tách CSS độc lập `.bs-note-card` có `cursor: pointer`, viền sáng và hiệu ứng hover (commit `4f8724b`).
  + Bổ sung Undo/Redo (`MAX_HISTORY = 40`, phím tắt `Ctrl+Z` / `Ctrl+Y` / `Cmd+Shift+Z`, commit `2660f24`).
  + Thêm 4 công cụ nhanh: **📂 Mở hết / 📁 Thu gọn**, **🎨 Đổi màu nhanh 6 màu** cho nhánh đang chọn & nhánh con, **↺ Tải lại bản lưu**, **📋 Sao chép dàn ý** Unicode NFC (commit `4d84522`).
  + Nâng cấp auto-layout đệ quy 2 pha theo kích thước thực tế (`measuredDims` + `NODE_GAP_Y = 24px`, `RANK_GAP_X = 68px`) chống chồng lấn node nhiều dòng (commit `94f34b0`), cho phép kéo tự do node gốc `root`, bảo toàn `customPos` và chống xung đột cục bộ (commit `caf1b60`).
- Dọn dẹp repo: xóa 2 file nháp cũ `extract_toan7.py` và `temp.txt` (commit `3e80a52`).
**Cập nhật 2026-12-20**:
- Nạp **2 Sơ đồ tư duy (Mind Map) Tiếng Anh 7 – Ôn tập HK1** trực tiếp lên Firestore `brainstorms` bằng upsert idempotent (`setDoc(..., { merge: true })`, `subject: 'tieng_anh'`, `is_pinned: true`, chuẩn Unicode NFC giữ nguyên ký hiệu IPA):
  + `brainstorms/mm_ta7_hk1_pronunciation_stress` (*Quy tắc Ngữ âm & Trọng âm – Ôn tập HK1*, 100 nhánh, ~20,3 KB)
  + `brainstorms/mm_ta7_hk1_stress` (*Quy tắc Trọng âm từ Tiếng Anh (Stress) – Ôn tập HK1*, 72 nhánh, ~16 KB)
- Nạp **2 Bài giảng Tiếng Anh 7 – Ôn tập HK1** trực tiếp lên Firestore `lessons` (TipTap JSON đầy đủ bảng biểu, Callout boxes, IPA, `subject: 'tieng_anh'`, `chapter: 'Tiếng Anh 7 – Ôn tập HK1'`, `is_pinned: true`):
  + `lessons/lec_ta7_hk1_pronunciation_stress` (*Quy tắc Ngữ âm & Trọng âm*, 33 blocks, 1 bảng 8 bẫy, ~43,7 KB)
  + `lessons/lec_ta7_hk1_stress` (*Quy tắc Trọng âm từ Stress*, 31 blocks, 2 bảng 6 cặp bẫy & Đáp án Câu II.1–II.6, ~39,2 KB)
- Nạp **Bài giảng Hình học Toán 7 – Ôn tập HK1** (`lessons/lec_toan7_hk1_hinh_hoc_infographic`, `subject: 'toan'`, `is_pinned: true`, ~15,3 KB) gồm ảnh infographic tĩnh `public/images/math7/so-tay-hinh-hoc-lop7-hk1.jpg` (181 KB) + trọn bộ lý thuyết chi tiết 6 nhóm kiến thức (Câu Tự luận số 5) + hộp mẹo trình bày mục 7.
- Nâng cấp `FigureImageView` (`LessonNodeViews.jsx` + `Lessons.css`, commit `3ec32c9`): thêm chế độ **🔍 Xem toàn màn hình (➕ Phóng to 160%)**, **⬇️ Tải ảnh chất lượng cao** và **🖨️ In tài liệu** (khổ ngang landscape) cho mọi ảnh bài giảng ở Reader Mode.
**Cập nhật 2026-12-21**:
- Nạp **Bài giảng Toán 7 – Chương IV: Tam Giác Bằng Nhau** (`lessons/lec_toan7_chuong4_tam_giac_bang_nhau`, `subject: 'toan'`, `chapter: 'Toán 7 – Chương IV'`, `is_pinned: false`, ~9,9 KB) gồm ảnh infographic tĩnh `public/images/math7/tong-hop-chuong-4-tam-giac-bang-nhau.jpg` (173,6 KB, commit `27520ce`) + tóm tắt 4 khối kiến thức Bài 12–16.
- Nạp **Bài giảng Tóm Tắt Khái Niệm Hình Học Cốt Lõi (Toán 7)** (`lessons/lec_toan7_khai_niem_hinh_hoc_cot_loi`, `subject: 'toan'`, `chapter: 'Toán 7 – Khái niệm cốt lõi'`, `is_pinned: false`, ~13,0 KB) gồm ảnh infographic tĩnh `public/images/math7/tom-tat-hinh-hoc-co-ban-toan-7.jpg` (163,1 KB, commit `942beae`) + đầy đủ 5 mục kiến thức (Điểm, Đoạn thẳng, Tia, Đường, 3 điểm thẳng hàng) & Bảng Tra Cứu Nhanh 9 dòng bằng Unicode toán học sạch.
- Xác minh toàn bộ **3 bài giảng Toán 7** trên Firestore và cả 3 ảnh tĩnh trên Vercel CDN đều trả **HTTP 200**.
**Cập nhật 2026-12-23**:
- Nạp trọn bộ **4 Sơ đồ tư duy (Mind Map) Lịch sử & Địa lí 7** lên Firestore `brainstorms` (`subject: 'lich_su_dia_li'`, `type: 'mindmap'`, upsert idempotent `{ merge: true }`, mở sẵn tổng quan, chuẩn Unicode NFC):
  + `brainstorms/mm_lsdl7_diali_01_bac_a` (*Địa lí – 1: Đặc điểm khu vực Bắc Á — Bài 7, Mục 2a tr.119*, 21 nhánh, `2.315 bytes`)
  + `brainstorms/mm_lsdl7_diali_02_tay_a` (*Địa lí – 2: Đặc điểm khu vực Tây Á — Bài 7, Mục 2c tr.121*, 17 nhánh, `1.963 bytes`)
  + `brainstorms/mm_lsdl7_lichsu_01_lao` (*Lịch sử – 1: Thành tựu văn hóa của Vương quốc Lào — Bài 7 tr.41*, 12 nhánh, `1.474 bytes`, gắn `infographicUrl: "/infographics/mm_lsdl7_lichsu_01_lao.jpg"`, commit `fc0393d`)
  + `brainstorms/mm_lsdl7_lichsu_02_campuchia` (*Lịch sử – 2: Thành tựu văn hóa của Vương quốc Cam-pu-chia — Bài 8 tr.43*, 14 nhánh, `1.692 bytes`)
- Nâng cấp tính năng gắn **Infographic tổng quan** cho Mind Map (`firebase.js`, `BrainstormHub.jsx`, `MindMapEditor.jsx`, `Brainstorm.css`, `public/infographics/`, commit `99fb7bc`): hỗ trợ trường tùy chọn `infographicUrl` ở cấp root `brainstorms/{id}` (tương thích ngược 100%, không lưu base64), hiện badge `🖼️ Infographic` trên thẻ danh sách và nút `🖼️ Infographic tổng quan` mở Lightbox toàn màn hình (phóng to 160%, pinch-zoom iPad/Mobile, tải ảnh, in khổ ngang, `Esc`).
**Cập nhật 2026-12-24**:
- Hoàn thiện trọn bộ **4/4 ảnh Infographic tổng quan** (`public/infographics/`) gắn cho 4 Mind Map Lịch sử & Địa lí 7 trên Firestore `brainstorms`:
  + `mm_lsdl7_lichsu_02_campuchia.jpg` (180 KB, commit `bfcb723`)
  + `mm_lsdl7_diali_01_bac_a.jpg` (143,1 KB, commit `418537d`)
  + `mm_lsdl7_diali_02_tay_a.jpg` (161,8 KB, commit `acc77ad`)
  + *(cùng `mm_lsdl7_lichsu_01_lao.jpg`, 165,3 KB, commit `fc0393d`)*

## Tech Stack
- **Frontend**: React 19, Vite 8, Vanilla CSS (Be Vietnam Pro font), `react-markdown` + `remark-gfm` (đáp án tự luận), `@tiptap/react` v3 + `katex` (Bài giảng), `@xyflow/react` v13 + `@excalidraw/excalidraw` v0.18 (Động não — lazy-loaded)
- **AI**: Gemini 2.0 Flash (`VITE_GEMINI_API_KEY` — dạng `AQ.xxx`)
- **DB**: Firebase Firestore — project `sotayontap-4c27e` — IndexedDB persistent cache, offline-first
- **Deploy**: Vercel (auto-deploy từ GitHub push) → repo `dinh-np/lop7_tin_hoc`
- **PWA**: `beforeinstallprompt` + Apple meta tags + Service Worker (CacheFirst)

## Cấu trúc thư mục
```
src/
├── components/
│   ├── SubjectPicker.jsx     ← màn hình home chọn môn
│   ├── Quiz.jsx              ← luyện tập (subjectId, part: all|mcq|essay)
│   ├── Exam.jsx              ← thi thử + Firebase save + AI analysis; props: examId, examTitle, durationMinutes
│   │                            (có examId → layout compact: topbar sticky + drawer danh sách câu, KHÔNG shuffle)
│   ├── NguVanExam.jsx        ← Ngữ văn: chọn đề thi thử theo kỳ (Giữa HK1: 6 đề 90', Cuối HK1: 10 đề 90') → render <Exam examId=.../>
│   ├── ToanExam.jsx          ← Toán: chọn đề thi thử theo kỳ (Giữa HK1: 6 đề 60', Cuối HK1: 8 đề 90') → render <Exam examId=.../>
│   ├── GdcdExam.jsx          ← GDCD: chọn đề thi thử theo kỳ (Cuối HK1: Đề 01, Đề 02...) → render <Exam examId=.../>
│   ├── NguVanExamPicker.css  ← CSS thẻ chọn đề + topbar/drawer/split 39/61 khi thi theo đề
│   ├── Review.jsx            ← sổ tay câu sai (per-subject localStorage, lọc theo kỳ & phần)
│   ├── QuestionRenderer.jsx  ← multiple_choice / calculation / short_essay (+ hiện keyPoints)
│   ├── TrueFalseQuestion.jsx ← dạng câu Đúng/Sai độc lập (2 cột responsive; hỗ trợ hiển thị `question.image`)
│   ├── SplitView.jsx         ← bọc nội dung làm bài; nếu có `passage` → 2 cột (≥768px)
│   ├── PassagePanel.jsx/.css ← khung văn bản đọc hiểu (sticky, thu gọn/mở rộng trên mobile)
│   ├── lessons/              ← Phân hệ Bài giảng (lazy-loaded): LessonsHub, LessonViewerEditor, LessonToolbar, lessonExtensions, LessonNodeViews, Lessons.css
│   └── brainstorm/           ← Phân hệ Động não (lazy-loaded): BrainstormHub, MindMapEditor, WhiteboardCanvas, QuickOutlineEditor, Brainstorm.css
├── data/
│   ├── subjects.js           ← SUBJECTS array (10 môn + PET B1)
│   ├── terms.js              ← Chuẩn 4 kỳ học: HK1_GiuaKy, HK1_CuoiKy, HK2_GiuaKy, HK2_CuoiKy
│   ├── questionBank.js       ← index, getQuestionsForSubject(id, part, term), getTermsForSubject(), hasEssayQuestions(), hasTrueFalseQuestions()
│   ├── tinHocQuestions.js    ← 70 câu
│   ├── petB1Questions.js     ← 20 câu mẫu
│   ├── khoaHocTuNhienQuestions.js ← từ subjects/khtn7.json (64 Giữa HK1) + khtn7_cuoi_hk1.json (61 Cuối HK1) = 125 câu
│   ├── lichSuDiaLiQuestions.js    ← từ subjects/ls_dl7_cuoi_hk1.json (49 câu Cuối HK1: 44 TN + 1 Đ/S + 4 TL)
│   ├── gdcdQuestions.js           ← từ subjects/gdcd7.json (46 Giữa HK1) + gdcd7_cuoi_hk1.json (90 Cuối HK1 / 6 đề) = 136 câu
│   ├── nguVanQuestions.js         ← từ subjects/nguvan7.json (53 Giữa HK1 / 6 đề) + nguvan7_cuoi_hk1.json (78 Cuối HK1 / 10 đề) = 131 câu
│   ├── toanQuestions.js           ← từ subjects/toan7.js (102 Giữa HK1 / 6 đề) + toan7_cuoi_hk1.json (144 Cuối HK1 / 8 đề) = 246 câu
│   ├── tiengAnhQuestions.js       ← từ subjects/tienganh7_cuoi_hk1.json (113 Cuối HK1: 73 TN + 3 Đ/S + 37 TL) + merge song song Giữa HK1 từ Firestore
│   ├── congNgheQuestions.js       ← từ subjects/congnghe7.json (46 Giữa HK1) + congnghe7_cuoi_hk1.json (60 Cuối HK1) = 106 câu
│   ├── gdDiaPhuongQuestions.js    ← từ subjects/gd_dia_phuong7_cuoi_hk1.json (26 câu Cuối HK1)
│   └── subjects/             ← file JSON/JS nguồn (gdcd7, gdcd7_cuoi_hk1, khtn7, khtn7_cuoi_hk1, ls_dl7_cuoi_hk1, gd_dia_phuong7_cuoi_hk1, nguvan7, nguvan7_cuoi_hk1, toan7, toan7_cuoi_hk1, tienganh7_cuoi_hk1, congnghe7, congnghe7_cuoi_hk1)
├── lib/
│   ├── formatText.jsx        ← renderFormattedText(): render `__...__` -> `<u>` và `**...**` -> `<strong>`
│   ├── imageProcessor.js     ← nén ảnh WebP Canvas + lưu 2 tầng (Storage timeout 3.5s / WebP DataURL) + guard < 850 KB
│   ├── gemini.js             ← diagnoseWrongAnswer(), batchDiagnose()
│   └── firebase.js           ← submissions, wrong_answers, lessons & brainstorms (Offline-First CRUD + onSnapshot)
└── styles/
    └── theme.css             ← design system + responsive + touch optimization
public/
├── sw.js, manifest.json, icons/ (180/192/512)
supabase/                     ← Deprecated, giữ để tham khảo
user_data/                    ← file yêu cầu/đề cương riêng tư (không commit nội dung nhạy cảm)
user_antigravity/             ← Tài liệu nội bộ cho AI assistant
```

## Firebase Project
- **Project ID**: `sotayontap-4c27e`
- **Console**: https://console.firebase.google.com/project/sotayontap-4c27e/firestore
- **Trạng thái**: ✅ Đã test kết nối thành công (2026-10-02)
- **Vercel env vars**: ✅ Đã thêm đủ 6 biến VITE_FIREBASE_* vào Vercel Dashboard

## Môn học (SUBJECTS trong subjects.js)
| id | Tên | Icon | Câu hỏi |
|----|-----|------|---------|
| tin_hoc | Tin học | 💻 | 70 câu |
| pet_b1 | PET B1 English | 🎓 | 20 câu mẫu |
| khoa_hoc_tu_nhien | KHTN | 🔬 | 125 câu (64 Giữa HK1 + 61 Cuối HK1: 40 TN + 6 Đ/S + 15 TL) |
| lich_su_dia_li | Lịch sử & Địa lí | 🗺️ | 49 câu Cuối HK1 (44 TN + 1 Đ/S + 4 TL) + 4 Mind Map kèm 4 Infographic (`brainstorms`) |
| gdcd | GDCD | 🏛️ | 136 câu (46 Giữa HK1 + 90 Cuối HK1 / 6 đề: Đề 01 → Đề 06) |
| ngu_van | Ngữ văn 7 | 📖 | 131 câu tự luận / 16 đề (53 Giữa HK1 / 6 đề + 78 Cuối HK1 / 10 đề) + 3 bài giảng (`lessons`) + 3 Mind Map (`brainstorms`) |
| toan | Toán | 📐 | 246 câu / 14 đề (102 Giữa HK1 / 6 đề + 144 Cuối HK1 / 8 đề: 96 TN + 48 TL) + 3 bài giảng Hình học (`lessons`) |
| tieng_anh | Tiếng Anh | 🇬🇧 | 113 câu Cuối HK1 local (73 TN + 3 Đ/S [12 ý] + 37 TL) + merge Giữa HK1 Firestore + 2 bài giảng (`lessons`) + 2 Mind Map (`brainstorms`) |
| cong_nghe | Công nghệ | ⚙️ | 106 câu (46 Giữa HK1 + 60 Cuối HK1: 50 TN + 5 Đ/S + 5 TL) |
| gd_dia_phuong | GD địa phương | 🏠 | 26 câu Cuối HK1 (2 chuyên đề TP.HCM) |

## Cấu trúc câu hỏi chuẩn
```js
// Loại 1: Trắc nghiệm (mặc định)
{ id: 1, subject: 'tin_hoc', topic: '...', type: 'multiple_choice',
  skill: 'reading' /* chỉ PET B1 */, question: '...',
  options: ['A. ...', 'B. ...', 'C. ...', 'D. ...'],
  answer: 2,            // INDEX 0-3
  explanation: '...' }  // BẮT BUỘC (AI dùng)

// Loại 2: Tính toán
{ id: 'calc_1', subject: 'toan', topic: '...', type: 'calculation',
  question: '...', options: [...], answer: 0, solution: 'Bước 1...', explanation: '...' }

// Loại 3: Tự luận
{ id: 'essay_1', subject: 'ngu_van', topic: '...', type: 'short_essay',
  question: '...', modelAnswer: '... (markdown)', keyPoints: ['ý 1', 'ý 2'],
  explanation: '...' /* tùy chọn */ }

// Loại 4: Đúng / Sai  (render bằng components/TrueFalseQuestion.jsx — KHÔNG dùng QuestionRenderer)
{ id: 'cn7_tf_01', subject: 'cong_nghe', type: 'true_false', topic: '...',
  context: '... (ngữ cảnh, hộp vàng bên trái; field cũ `passage` vẫn được hỗ trợ)',
  items: [ { key: 'a', statement: '...', answer: true, explanation: 'ĐÚNG: ...' }, ... ] }
```

### Đúng / Sai (đặc thù)
- `TrueFalseQuestion` props: `question, subjectId, mode ('practice'|'review'|'exam'|'result'), value, onChange, onComplete, showBookmark`.
- Luyện tập: chọn ý nào → hiện kết quả + hộp "Tại sao Đúng/Sai" ngay; nút "Kiểm tra đáp án" hiện tất cả; sai ≥1 ý → nút "📌 Thêm vào Sổ Tay Sai" (không tự thêm).
- Thi thử: answers[idx] = `{a:true,b:false,...}`; chấm theo thang Bộ GD (1 ý 0.1, 2 ý 0.25, 3 ý 0.5, 4 ý 1 điểm câu) qua `scoreTrueFalse()`; MCQ/tự luận vẫn 1/0.
- Sổ tay sai: làm đúng cả 4 ý → tự gỡ khỏi `wrongQ_${subjectId}`.
- Công nghệ 7 hiện dùng 100% dữ liệu phân kỳ local (`congnghe7.json` + `congnghe7_cuoi_hk1.json`); đã loại bỏ nhánh ghi đè `congnghe_7_hk1` trong `syncSubjectData()` để dữ liệu Cuối HK1 không bị Firestore ghi đè.

### Ngữ văn, Toán & GDCD (thi theo đề chuẩn)
- **Ngữ văn (`ngu_van`)**: `nguvan7.json` (Giữa HK1: 6 đề / 53 câu, 90') + `nguvan7_cuoi_hk1.json` (Cuối HK1: 10 đề / 78 câu = 68 Đọc hiểu + 10 Viết, 90') → tổng **131 câu / 16 đề**. `nguVanQuestions.js` flatten và gắn `term`, `category`, `examGroupId`, `examId`, `examTitle`, `examShortTitle`, `passage = reading_passage`.
- **Toán (`toan`)**: `toan7.js` (Giữa HK1: 6 đề / 102 câu, 60') + `toan7_cuoi_hk1.json` (Cuối HK1: 8 đề / 144 câu = 96 TN + 48 TL, 90', kèm 41 hình SVG `public/images/math7_ck1/`) → tổng **246 câu / 14 đề**.
- **GDCD (`gdcd`)**: `gdcd7.json` (Giữa HK1: 46 câu) + `gdcd7_cuoi_hk1.json` (Cuối HK1: 6 đề / 90 câu, 45') → tổng **136 câu**.

## Phân loại theo kỳ học (Term) — Đa môn
- Danh mục chuẩn tại `src/data/terms.js`: `HK1_GiuaKy` (*Ôn tập giữa HK1*), `HK1_CuoiKy` (*Ôn tập cuối HK1*), `HK2_GiuaKy` (*Ôn tập giữa HK2*), `HK2_CuoiKy` (*Ôn tập cuối HK2*).
- Các môn đang có song song 2 kỳ (`HK1_GiuaKy` + `HK1_CuoiKy`): **Toán, Ngữ văn, KHTN, GDCD, Công nghệ, Tiếng Anh** (Tiếng Anh có `HK1_CuoiKy` local + `HK1_GiuaKy` ghép song song từ Firestore `tienganh7_gki`). Các môn `HK1_CuoiKy`: **Lịch sử & Địa lí, GD địa phương**.
- **Giao diện**: Khi môn có ≥2 kỳ, `App.jsx` hiện thanh chọn kỳ (`min-height: 48px`) và tự mặc định mở kỳ mới nhất (`HK1_CuoiKy`); `Exam` / `NguVanExam` / `ToanExam` / `GdcdExam` / `Quiz` / `Review` chỉ lọc trong kỳ đang chọn, gửi kèm `test_id` lên Firestore.

## Phân tách Trắc nghiệm / Đúng-Sai / Tự luận
- `App.jsx` đếm số dạng câu hỏi thực tế trong kỳ (`mcqCount`, `tfCount`, `essayCount`); chỉ hiện thanh tab chia phần khi có **từ 2 dạng câu hỏi trở lên**.
- Môn chỉ có 1 dạng duy nhất (VD: Ngữ văn chỉ có `short_essay`, hoặc Tin học/GD địa phương chỉ có `multiple_choice`) mở thẳng nội dung, không hiện tab rỗng `(0)`.
- Tự luận: HS tự đánh giá "Đã nắm được / Cần ôn thêm" (đúng nếu `mastered`); textarea tự giãn chiều cao.

## localStorage keys
- `wrongQ_${subjectId}` — mảng id câu sai/cần ôn theo môn

## Firebase Firestore Collections
```
submissions/
  subject, mode, score, correct_count, wrong_count,
  time_spent_seconds, submitted_at (serverTimestamp)

wrong_answers/
  submission_id, question_id, question_text, question_topic,
  student_answer, correct_answer, explanation,
  error_reason_type (null), ai_diagnostic (null), submitted_at

lessons/
  subject, chapter, title, summary, content_json (TipTap JSON string),
  content_text, is_pinned, size_bytes (< 850 KB),
  created_at, updated_at, updated_at_ms

brainstorms/
  subject, type ('mindmap'|'canvas'|'outline'), topic, title,
  data_serialized (JSON string), meta_label, is_pinned, size_bytes (< 850 KB),
  infographicUrl (tùy chọn, VD: '/infographics/mm_lsdl7_lichsu_01_lao.jpg'),
  created_at, updated_at, updated_at_ms
```

## .env.local (KHÔNG commit lên GitHub)
```env
VITE_GEMINI_API_KEY=AQ.xxx
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=sotayontap-4c27e.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=sotayontap-4c27e
VITE_FIREBASE_STORAGE_BUCKET=sotayontap-4c27e.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```
(Giá trị thật lấy từ file `.env.local` / Firebase Console — không ghi vào tài liệu.)

## Gemini AI flow
1. Sau nộp bài thi → `batchDiagnose(mcWrongs.slice(0,5))` (chỉ câu trắc nghiệm có `options`, max 5)
2. Prompt tiếng Việt, thân thiện HS lớp 7, max 120 từ/câu
3. Model: `gemini-2.0-flash`

## Firebase flow (Offline-First & Data Sync)
1. Sau nộp bài: `saveSubmission(data)` → `submissions`
2. Có câu sai: `saveWrongAnswers(submissionId, wrongs.slice(0,20))` → `wrong_answers`
3. Bài giảng & Động não: `subscribeLessons` / `subscribeBrainstorms` dùng `onSnapshot` từ IndexedDB cache; CRUD qua `saveLessonRecord`, `deleteLessonRecord`, `saveBrainstormRecord`, `deleteBrainstormRecord` (kiểm tra an toàn `size_bytes < 850 KB`).
4. Đồng bộ đề Tiếng Anh Giữa HK1: `syncSubjectData('tieng_anh')` gọi `fetchSubjectDataFromFirestore('tienganh7_gki')` và **ghép song song** (lọc trùng ID) với 113 câu Cuối HK1 local — tuyệt đối không ghi đè mất dữ liệu local.
5. Offline: Firestore ghi IndexedDB, tự sync khi có mạng; `public/sw.js` (`sotay-v4`) cache thêm ảnh bài giảng từ Firebase Storage (`MEDIA_CACHE`).
6. `persistentMultipleTabManager` tránh lỗi `failed-precondition` trên Safari; `navigator.storage.persist()` ngăn iOS/WebKit tự xóa IndexedDB cache.

## Thi thử
- **Môn thường**: random 30 câu, 45 phút, sidebar phải (timer + palette) trên tablet/desktop.
- **Ngữ văn** (`examId` truyền vào `Exam`): chọn 1 trong 6 đề, đủ toàn bộ câu theo thứ tự, đếm ngược theo `time_limit_minutes` (90').
  - Topbar sticky: tên đề + đồng hồ + nút "Danh sách câu (N)" kèm badge `done/N` + nút "Nộp bài".
  - Drawer overlay (bấm nhảy câu rồi tự đóng) thay cho sidebar.
  - Desktop >1025px: vùng làm bài rộng tối đa 1280px, 2 cột bài thơ 39% / câu hỏi 61%.

## Vercel Deploy
```json
{ "buildCommand":"npm run build", "outputDirectory":"dist",
  "rewrites":[{"source":"/(.*)","destination":"/index.html"}],
  "cleanUrls":true, "trailingSlash":false }
```
- **Auto-deploy**: push GitHub → Vercel tự build & deploy
- **KHÔNG cần Vercel CLI** — chỉ `git push` (CLI lỗi EPERM trên Windows)

## Responsive Breakpoints
- **Mobile < 768px**: palette scroll ngang, 1 cột; PassagePanel ở trên đầu, thu gọn/mở rộng được
- **≥ 768px**: SplitView 2 cột (bài thơ sticky trái | câu hỏi phải)
- **Tablet 768–1024px**: exam-split (question | timer+palette) cho môn thường
- **Desktop > 1024px**: container max 960px, keyboard shortcuts hiện

## Keyboard Shortcuts (Desktop, trong thi)
- `1`/`A`…`4`/`D` → chọn đáp án (chỉ câu trắc nghiệm)
- `←`/`↑` câu trước | `→`/`↓` câu tiếp

## PWA (iPhone/iPad/Android)
- `viewport-fit=cover`, `apple-mobile-web-app-*`, icons 180/192/512
- SW bỏ qua Firebase requests

## Thêm môn mới
1. Tạo `src/data/[ten]Questions.js` (hoặc JSON trong `src/data/subjects/` + file loader) với `subject: '[id]'`
2. Import trong `questionBank.js` → thêm vào `questionsBySubject`
3. Môn tự động hiển thị khi count > 0 (badge "Sẵn sàng")
4. Môn có văn bản đi kèm: thêm field `passage` + `examId` (xem Ngữ văn)
