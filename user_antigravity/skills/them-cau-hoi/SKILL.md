---
name: them-cau-hoi
description: >-
  Hướng dẫn thêm câu hỏi mới cho một môn học vào ngân hàng câu hỏi.
  Dùng khi user muốn thêm câu hỏi Toán, Khoa học, Ngữ văn, hay bất kỳ môn nào.
---

# Skill: Thêm câu hỏi mới vào ngân hàng

## Bước 1 – Xác định môn học

Xem danh sách id môn trong `src/data/subjects.js`:
- `tin_hoc`, `toan`, `khoa_hoc_tu_nhien`, `ngu_van`, `tieng_anh`
- `lich_su_dia_li`, `gdcd`, `cong_nghe`, `gd_dia_phuong`, `pet_b1`

## Bước 2 – Tạo hoặc mở file câu hỏi

File đặt tại: `src/data/[subjectId]Questions.js`

Ví dụ cho môn Toán: `src/data/toanQuestions.js`

## Bước 3 – Cấu trúc câu hỏi theo loại

### Loại 1: Trắc nghiệm `multiple_choice` (mặc định)

```js
export const toanQuestions = [
  {
    id: 'toan_7_gki_01_1',           // UNIQUE toàn bộ app, dạng 'monhoc_số'
    subject: 'toan',        // PHẢI khớp với id trong subjects.js
    topic: 'Số hữu tỉ',    // Chủ đề (dùng trong dropdown lọc Quiz)
    // type: 'multiple_choice',  // có thể bỏ qua, đây là mặc định
    question: 'Nội dung câu hỏi...',
    options: [
      'A. Đáp án A',
      'B. Đáp án B',
      'C. Đáp án C',
      'D. Đáp án D',
    ],
    answer: 0,              // INDEX 0–3 của đáp án đúng (KHÔNG phải chữ cái)
    explanation: 'Giải thích tại sao đáp án đúng...', // BẮT BUỘC
    examId: 'toan7_de_01'   // (Dành riêng cho môn có cấu trúc đề thi, VD: Toán, Ngữ Văn)
  },
];
```

**Cho PET B1**, thêm field `skill`:
```js
skill: 'reading',  // 'reading' | 'grammar' | 'vocabulary' | 'writing' | 'listening' | 'speaking'
```

### Loại 2: Tính toán `calculation`

```js
{
  id: 'toan_calc_1',
  subject: 'toan',
  topic: 'Phương trình bậc nhất',
  type: 'calculation',
  question: 'Giải phương trình: 2x + 5 = 11',
  options: ['A. x = 2', 'B. x = 3', 'C. x = 4', 'D. x = 8'],  // tùy chọn
  answer: 1,
  solution: 'Bước 1: 2x = 11 - 5 = 6\nBước 2: x = 6 ÷ 2 = 3',  // hiện khi toggle
  explanation: 'Chuyển vế hằng số rồi chia cả hai vế cho hệ số của x.',
}
```

### Loại 3: Tự luận ngắn `short_essay`

```js
{
  id: 'van_essay_1',
  subject: 'ngu_van',
  topic: 'Viết đoạn văn',
  type: 'short_essay',
  question: 'Viết đoạn văn ngắn (5-7 câu) nêu cảm nhận về mùa thu.',
  modelAnswer: 'Mùa thu là mùa của lá vàng rơi...',  // reveal khi bấm nút
  explanation: 'Đoạn văn cần có: mở đoạn, phát triển ý, kết đoạn.',
}
```

**Tự luận có bài đọc hiểu (Ngữ văn)** — thêm `keyPoints` (ý chính để HS tự chấm) và:
```js
passage: '...văn bản...',   // hiện ở PassagePanel/SplitView
examId: 'van7_de_01',       // nhóm câu theo đề; Exam lọc theo examId, giữ thứ tự
keyPoints: ['Ý 1', 'Ý 2'],
```

### Loại 4: Đúng / Sai `true_false`

```js
{
  id: 'cn7_tf_01',                  // UNIQUE toàn bộ app
  subject: 'cong_nghe',             // Khớp id môn
  type: 'true_false',
  topic: 'Kỹ thuật làm đất',
  context: 'Đoạn văn bản đọc hiểu / tình huống dẫn đề...', // hoặc passage
  items: [
    {
      key: 'a',
      statement: 'Nội dung nhận định a...',
      answer: true,                 // boolean: true hoặc false
      explanation: 'ĐÚNG: Giải thích chi tiết vì sao nhận định này Đúng...'
    },
    {
      key: 'b',
      statement: 'Nội dung nhận định b...',
      answer: false,
      explanation: 'SAI: Giải thích chi tiết vì sao nhận định này Sai...'
    },
    {
      key: 'c',
      statement: 'Nội dung nhận định c...',
      answer: true,
      explanation: 'ĐÚNG: ...'
    },
    {
      key: 'd',
      statement: 'Nội dung nhận định d...',
      answer: true,
      explanation: 'ĐÚNG: ...'
    }
  ]
}
```

**Đặc điểm loại Đúng / Sai**:
- Sử dụng component độc lập: `src/components/TrueFalseQuestion.jsx` + `TrueFalseQuestion.css` (không dùng QuestionRenderer để đảm bảo an toàn cho trắc nghiệm).
- Giao diện 2 cột responsive (trên ≥768px): bên trái là hộp ngữ cảnh vàng `context`, bên phải là các ý a, b, c, d với 2 nút **Đúng (Đ)** (xanh lục `#22c55e`) và **Sai (S)** (đỏ `#ef4444`).
- Hỗ trợ trường `image` (VD: `"/images/khtn7/ck1_tf01_nacl.svg"`): khi câu Đúng/Sai có `image`, sơ đồ/đồ thị được render sắc nét toàn chiều rộng bên trong `TrueFalseQuestion.jsx` (không bị lặp ảnh ở `Quiz`/`Exam`/`Review`).
- Thang điểm chuẩn Bộ GD&ĐT: đúng 1 ý = 0.1, 2 ý = 0.25, 3 ý = 0.5, 4 ý = 1.0 (tính qua helper `src/lib/trueFalse.js`).


## Cách nạp từ file JSON (mẫu đang dùng)

Dữ liệu lớn đặt tại `src/data/subjects/[ten].json` hoặc `.js`, loader `src/data/[ten]Questions.js` chuẩn hóa:
```js
import data from './subjects/gdcd7.json';
export const gdcdQuestions = data.questions.map((q) => ({ ...q, subject: 'gdcd' }));
```
Môn theo đề (Ngữ văn, Toán, GDCD Cuối HK1): JSON/JS là mảng N đề → `flatMap` và gắn `topic`, `examId`, `passage` (xem `nguVanQuestions.js`, `toanQuestions.js`, `gdcdQuestions.js`).

### Phân loại theo kỳ học (`term`) — Chuẩn cho Cuối HK1 / Giữa HK2 / Cuối HK2
Sử dụng 4 mã kỳ chuẩn trong `src/data/terms.js`:
- `HK1_GiuaKy` → `"Ôn tập giữa HK1"`
- `HK1_CuoiKy` → `"Ôn tập cuối HK1"`
- `HK2_GiuaKy` → `"Ôn tập giữa HK2"`
- `HK2_CuoiKy` → `"Ôn tập cuối HK2"`

Mẫu 1 đề thi chuẩn (ví dụ thêm Đề 03 vào mảng `src/data/subjects/gdcd7_cuoi_hk1.json`):
```json
{
  "test_id": "gdcd_7_hk1_cuoiky_de_03",
  "title": "Ôn tập cuối HK1 - Đề 03",
  "short_title": "Đề 03",
  "subtitle": "Bài 4: ... · Bài 5: ... · Bài 6: ...",
  "subject": "gdcd",
  "term": "HK1_CuoiKy",
  "category": "Ôn tập cuối HK1",
  "exam_number": 3,
  "isExamPaper": true,
  "time_limit_minutes": 45,
  "is_active": true,
  "questions": [
    { "id": "gdcd7_ck1_de03_tn01", "part": "Phần I. Trắc nghiệm", "type": "multiple_choice", ... },
    { "id": "gdcd7_ck1_de03_tl01", "part": "Phần II. Tự luận", "type": "short_essay", ... }
  ]
}
```
Khi thêm kỳ mới (VD: `gdcd7_giua_hk2.json`), tạo file JSON riêng rồi thêm vào mảng `gdcdSources` trong `src/data/gdcdQuestions.js` — không sửa câu hỏi hay ID cũ để giữ nguyên Sổ Tay Sai (`wrongQ_${subjectId}`).

Môn có từ **2 dạng câu hỏi trở lên** trong kỳ đang chọn (`activePartTypes > 1`) sẽ tự hiện thanh tab chia phần (`Phần Trắc nghiệm` / `Đúng / Sai` / `Phần Tự luận`); môn chỉ có 1 dạng duy nhất (VD: Ngữ văn chỉ có `short_essay`) sẽ mở thẳng nội dung không hiện tab `(0)` rỗng. Môn thi theo đề chuẩn sẽ dùng màn hình `ExamPicker` lọc theo `term` (như `ToanExam`, `NguVanExam`, `GdcdExam`).

## Bước 4 – Đăng ký vào questionBank.js

Mở `src/data/questionBank.js` và:

```js
// 1. Import file mới
import { toanQuestions } from './toanQuestions';

// 2. Thêm vào questionsBySubject:
export const questionsBySubject = {
  tin_hoc: tinHocQuestions,
  toan: toanQuestions,      // ← thêm vào đây
  // ...
};
```

## Bước 5 – Kiểm tra & Deploy

```bash
npm run build   # phải 0 lỗi
git add -A
git commit -m "feat: thêm X câu hỏi môn Toán"
git push        # Vercel tự deploy
```

Mở app → Home → card môn vừa thêm → badge **"Sẵn sàng"** xuất hiện.

## Lưu ý quan trọng

- `id` phải **UNIQUE** trong toàn bộ `questionsBySubject` (nên đặt prefix theo môn + kỳ, VD: `toan7_ck1_de01_tn01`, `ta7_ck1_p1_01`)
- `answer` của trắc nghiệm là **INDEX** (`0, 1, 2, 3`), không phải chữ cái A, B, C, D
- `explanation` là **bắt buộc** — Gemini AI dùng để bổ sung phân tích
- **Định dạng gạch chân / in đậm trong câu hỏi & phương án**: Dùng `__âm gạch chân__` để hiển thị `<u>...</u>` (rất hữu ích cho bài Pronunciation / cụm từ gạch chân môn Tiếng Anh) và `**từ khóa**` để in đậm qua `src/lib/formatText.jsx`
- **Công thức Toán học trong JSON câu hỏi**: Ưu tiên ký hiệu Unicode toán học sạch (`∈, ∉, √, ≠, ≤, ≥, ≈, °, //, ⊥, △, ∠, ×, ·, ⇒, x², x³, |x|, a/b`) và bảng Markdown GFM trong `modelAnswer` thay vì chuỗi LaTeX thô vì `QuestionRenderer` không chạy KaTeX (KaTeX chỉ dùng trong Tab `📖 Bài giảng`)
- **Hình vẽ minh họa / đồ thị / biển báo**: Tạo file SVG sắc nét trong `public/images/<mon_ky>/` (VD: `khtn7/`, `math7_ck1/`, `english7_ck1/`) và gắn đường dẫn bắt đầu bằng `"/images/..."` vào trường `image`
