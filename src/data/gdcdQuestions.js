// Câu hỏi môn Giáo dục công dân 7 — phân tách theo kỳ ôn tập
// - Giữa HK1: src/data/subjects/gdcd7.json (46 câu: 40 trắc nghiệm + 6 tự luận — giữ nguyên 100%)
// - Cuối HK1: src/data/subjects/gdcd7_cuoi_hk1.json (các đề kiểm tra cuối HK1: Đề 01, ...)
// - Giữa HK2 / Cuối HK2: bổ sung file JSON riêng vào mảng gdcdSources bên dưới

import gdcd7GiuaHk1Data from './subjects/gdcd7.json';
import gdcd7CuoiHk1Data from './subjects/gdcd7_cuoi_hk1.json';
import { getTermLabel } from './terms';

// Chuẩn hóa 1 nguồn dữ liệu (object đơn hoặc mảng nhiều đề thi) thành danh sách câu hỏi GDCD
const normalizeGdcdSource = (source) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.flatMap((set) => {
    const term = set.term || 'HK1_GiuaKy';
    const testId = set.test_id || set.id || null;
    const category = set.category || getTermLabel(term);
    return (set.questions || []).map((q) => ({
      ...q,
      subject: 'gdcd',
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

// Danh sách các bộ dữ liệu theo kỳ (thêm file mới vào đây khi bổ sung Giữa HK2, Cuối HK2)
const gdcdSources = [
  gdcd7GiuaHk1Data,
  gdcd7CuoiHk1Data,
];

// Xuất toàn bộ câu hỏi GDCD đã gắn đầy đủ term + category + examGroupId (+ examId cho đề thi chuẩn)
export const gdcdQuestions = gdcdSources.flatMap(normalizeGdcdSource);

// Metadata các bộ đề / kỳ ôn tập của môn GDCD
export const gdcdTestMeta = gdcdSources.flatMap((source) => {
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
