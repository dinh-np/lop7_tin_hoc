---
name: context_hub
description: >-
  Hub tổng hợp toàn bộ context của dự án Cổng Ôn Tập Lớp 7.
  Đọc file này TRƯỚC TIÊN khi bắt đầu bất kỳ task nào trong project này
  để nắm đủ bối cảnh mà không cần hỏi lại user.
---

# Context Hub – Cổng Ôn Tập Lớp 7

## Dự án là gì?
PWA ôn thi **đa môn cho học sinh lớp 7** (con của user).
User là **phụ huynh** — muốn giám sát kết quả học của con từ xa qua **Firebase Console** (Firestore).

## Tech Stack (hiện tại)
| Thành phần | Version | Ghi chú |
|------------|---------|---------|
| React | 19 | |
| Vite | 8 | build output → `dist/` |
| Firebase Firestore | web SDK | Offline-First, project `sotayontap-4c27e` |
| Gemini | 2.0 Flash | `gemini-2.0-flash` |
| react-markdown + remark-gfm | | render đáp án tự luận |
| CSS | Vanilla | Be Vietnam Pro font |

> Supabase đã bị thay thế bằng Firebase (thư mục `supabase/` chỉ để tham khảo).

## File quan trọng nhất
| File | Vai trò |
|------|---------|
| `src/data/subjects.js` | Danh sách 10 môn + PET B1 |
| `src/data/terms.js` | Chuẩn 4 kỳ ôn tập (`HK1_GiuaKy`, `HK1_CuoiKy`, `HK2_GiuaKy`, `HK2_CuoiKy`) |
| `src/data/questionBank.js` | Index, `getQuestionsForSubject(id, part, term)`, `getTermsForSubject(id)`, `hasEssayQuestions(id, term)`, `hasTrueFalseQuestions(id, term)`, `syncSubjectData()` |
| `src/data/*Questions.js` | Loader từng môn; một số đọc JSON trong `src/data/subjects/` |
| `src/data/subjects/khtn7.json`, `khtn7_cuoi_hk1.json` | KHTN 7: 64 câu Giữa HK1 + 61 câu Cuối HK1 (40 TN + 6 Đ/S + 15 TL, kèm 4 SVG `public/images/khtn7/`) = 125 câu |
| `src/data/subjects/gdcd7.json`, `gdcd7_cuoi_hk1.json` | GDCD 7: 46 câu Giữa HK1 + 2 đề Cuối HK1 (Đề 01, Đề 02 — 30 câu) |
| `src/data/subjects/ls_dl7_cuoi_hk1.json` | Lịch sử & Địa lí 7: 49 câu Ôn tập cuối HK1 (44 TN + 1 Đ/S + 4 TL) |
| `src/data/subjects/gd_dia_phuong7_cuoi_hk1.json` | GD địa phương 7: 26 câu trắc nghiệm Ôn tập cuối HK1 (2 chuyên đề TP.HCM) |
| `src/data/subjects/nguvan7.json` | 6 đề Ngữ văn (reading_passage + câu hỏi) |
| `src/data/subjects/congnghe7.json`, `congnghe7_cuoi_hk1.json`| Công nghệ 7: 46 câu Giữa HK1 + 60 câu Cuối HK1 (50 TN + 5 Đ/S + 5 TL) = 106 câu |
| `src/components/TrueFalseQuestion.jsx` | Component độc lập xử lý câu hỏi Đúng / Sai (hỗ trợ `context` & `image`) |
| `src/lib/trueFalse.js` | Helper chuẩn hóa & tính điểm Đúng / Sai theo Bộ GD&ĐT |
| `src/lib/firebase.js` | `saveSubmission()`, `saveWrongAnswers()`, `isFirebaseConfigured`, `fetchSubjectDataFromFirestore()` |
| `src/lib/gemini.js` | `diagnoseWrongAnswer()`, `batchDiagnose()` |
| `src/components/Exam.jsx` | Thi thử (+ chế độ compact theo `examId` cho Ngữ văn / Toán / GDCD Cuối HK1; hỗ trợ đủ TN, Đ/S, TL) |
| `src/components/NguVanExam.jsx`, `ToanExam.jsx`, `GdcdExam.jsx` | Chọn đề thi thử Ngữ văn, Toán & GDCD (theo kỳ) |
| `src/components/SplitView.jsx`, `PassagePanel.*` | Bố cục 2 cột bài thơ / câu hỏi |
| `src/components/QuestionRenderer.jsx` | Render câu hỏi multiple_choice, calculation, short_essay |
| `vercel.json` | SPA rewrites + outputDirectory:dist |
| `GEMINI.md` | Rules tự động load mỗi session |

## .env.local
Chứa `VITE_GEMINI_API_KEY` (dạng `AQ.xxx`) và 6 biến `VITE_FIREBASE_*`. Không ghi giá trị thật vào tài liệu; không commit file này.
> Key `AQ.xxx` là format MỚI của Google AI Studio — hợp lệ.

## Môn học & trạng thái câu hỏi
| id | Môn | Câu hỏi |
|----|-----|---------|
| `tin_hoc` | Tin học 💻 | ✅ 70 câu |
| `pet_b1` | PET B1 English 🎓 | ✅ 20 câu mẫu |
| `khoa_hoc_tu_nhien` | KHTN 🔬 | ✅ 125 câu (64 Giữa HK1 + 61 Cuối HK1: 40 TN + 6 Đ/S + 15 TL) |
| `lich_su_dia_li` | Lịch sử & Địa lí 🗺️ | ✅ 49 câu Cuối HK1 (44 TN + 1 Đ/S + 4 TL) |
| `gdcd` | GDCD 🏛️ | ✅ 76 câu (46 Giữa HK1 + 30 Cuối HK1 / 2 đề: Đề 01, Đề 02) |
| `ngu_van` | Ngữ văn 📖 | ✅ 53 câu tự luận (6 đề) |
| `toan` | Toán 📐 | ✅ 102 câu (72 TN + 30 TL / 6 đề) |
| `tieng_anh` | Tiếng Anh 🇬🇧 | ✅ 114 câu (sync từ Firestore `tienganh7_gki`) |
| `cong_nghe` | Công nghệ ⚙️ | ✅ 106 câu (46 Giữa HK1 + 60 Cuối HK1: 50 TN + 5 Đ/S + 5 TL) |
| `gd_dia_phuong` | GD địa phương 🏠 | ✅ 26 câu Cuối HK1 (2 chuyên đề TP.HCM) |

## Luồng hoạt động app
```
Home (SubjectPicker)
  → chọn môn → SubjectView
      ├─ (môn có phân loại kỳ, VD: GDCD) thanh chọn kỳ: "Ôn tập giữa HK1" | "Ôn tập cuối HK1" | ...
      ├─ (môn có nhiều dạng câu) tab "Phần Trắc nghiệm (N)" / "Đúng / Sai (N)" / "Phần Tự luận (N)"
      ├─ "Luyện Tập"  → Quiz.jsx  (lọc theo kỳ → đề → topic, lưu sai vào localStorage)
      ├─ "Thi Thử"    → Exam.jsx (random 30 câu, 45') | NguVanExam / ToanExam / GdcdExam (chọn đề chuẩn)
      └─ "Sổ Tay Sai" → Review.jsx (wrongQ_${subjectId}, lọc theo kỳ & phần)
```

## Các skills có sẵn
- `continuity_skill` — checklist mỗi đầu session
- `project_context` — context chi tiết từng thành phần
- `them-cau-hoi` — thêm câu hỏi môn mới
- `deploy-vercel` — deploy lên Vercel
- `gemini-ai` — debug Gemini AI
- `supabase-local` — (lỗi thời; skill `firebase-firestore` trong skills.json trỏ vào thư mục này)
