// Câu hỏi môn Khoa học Tự nhiên 7 — phân tách theo kỳ ôn tập
// - Giữa HK1: src/data/subjects/khtn7.json (64 câu: 55 TN + 9 TL — giữ nguyên 100%)
// - Cuối HK1: src/data/subjects/khtn7_cuoi_hk1.json (61 câu: 40 TN + 6 Đ/S + 15 TL)
// - Giữa HK2 / Cuối HK2: bổ sung file JSON riêng vào mảng khtnSources bên dưới

import khtnGiuaHk1Data from './subjects/khtn7.json';
import khtnCuoiHk1Data from './subjects/khtn7_cuoi_hk1.json';
import { getTermLabel } from './terms';

// Chuẩn hóa 1 nguồn dữ liệu KHTN theo schema chung của ứng dụng
const normalizeKhtnSource = (source) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.flatMap((set) => {
    const term = set.term || 'HK1_GiuaKy';
    const testId = set.test_id || set.id || null;
    const category = set.category || getTermLabel(term);

    const rawQuestions = Array.isArray(set.questions)
      ? set.questions
      : [
          ...(set.multiple_choice || []).map((q) => ({ ...q, type: 'multiple_choice' })),
          ...(set.true_false || []).map((q) => ({ ...q, type: 'true_false' })),
          ...(set.short_essay || []).map((q) => ({ ...q, type: 'short_essay' })),
        ];

    return rawQuestions.map((q) => ({
      ...q,
      subject: 'khoa_hoc_tu_nhien',
      topic: q.topic || q.part || category,
      term: q.term || term,
      category: q.category || category,
      examGroupId: q.examGroupId || testId,
      ...(set.isExamPaper && testId
        ? {
            examId: q.examId || testId,
            examTitle: set.title,
            examShortTitle: set.short_title || set.title,
          }
        : {}),
    }));
  });
};

// Danh sách các bộ dữ liệu theo kỳ (thêm file mới vào đây khi bổ sung HK2)
const khtnSources = [
  khtnGiuaHk1Data,
  khtnCuoiHk1Data,
];

// Xuất toàn bộ câu hỏi Khoa học Tự nhiên đã gắn đầy đủ term + category + examGroupId
export const khoaHocTuNhienQuestions = khtnSources.flatMap(normalizeKhtnSource);

// Metadata các bộ đề / kỳ ôn tập của môn Khoa học Tự nhiên
export const khoaHocTuNhienTestMeta = khtnSources.flatMap((source) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.map((set) => ({
    test_id: set.test_id || set.id,
    title: set.title,
    short_title: set.short_title || set.title,
    subtitle: set.subtitle || '',
    term: set.term,
    category: set.category || getTermLabel(set.term),
    time_limit_minutes: set.time_limit_minutes || 45,
    isExamPaper: Boolean(set.isExamPaper),
  }));
});
