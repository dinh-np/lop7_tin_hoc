// Câu hỏi môn Công nghệ 7 — phân tách theo kỳ ôn tập
// - Giữa HK1: src/data/subjects/congnghe7.json (46 câu: 40 TN + 4 Đ/S + 2 TL — giữ nguyên 100%)
// - Cuối HK1: src/data/subjects/congnghe7_cuoi_hk1.json (60 câu: 50 TN + 5 Đ/S + 5 TL)
// - Giữa HK2 / Cuối HK2: bổ sung file JSON riêng vào mảng congNgheSources bên dưới

import congNgheGiuaHk1Data from './subjects/congnghe7.json';
import congNgheCuoiHk1Data from './subjects/congnghe7_cuoi_hk1.json';
import { getTermLabel } from './terms';

// Chuẩn hóa 1 nguồn dữ liệu (hỗ trợ cả dạng mảng questions[] lẫn dạng tách 3 mảng cũ)
const normalizeCongNgheSource = (source) => {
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
      subject: 'cong_nghe',
      topic: q.topic || category,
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
const congNgheSources = [
  congNgheGiuaHk1Data,
  congNgheCuoiHk1Data,
];

// Xuất toàn bộ câu hỏi Công nghệ đã gắn đầy đủ term + category + examGroupId
export const congNgheQuestions = congNgheSources.flatMap(normalizeCongNgheSource);

// Metadata các bộ đề / kỳ ôn tập của môn Công nghệ
export const congNgheTestMeta = congNgheSources.flatMap((source) => {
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
