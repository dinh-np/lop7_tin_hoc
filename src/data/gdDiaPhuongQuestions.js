// Câu hỏi môn Giáo dục địa phương 7 — phân tách theo kỳ ôn tập
// - Cuối HK1: src/data/subjects/gd_dia_phuong7_cuoi_hk1.json (26 câu trắc nghiệm từ 2 chuyên đề)
// - Giữa HK2 / Cuối HK2: bổ sung file JSON riêng vào mảng gdDiaPhuongSources bên dưới

import gdDiaPhuong7CuoiHk1Data from './subjects/gd_dia_phuong7_cuoi_hk1.json';
import { getTermLabel } from './terms';

// Chuẩn hóa 1 nguồn dữ liệu (object đơn hoặc mảng nhiều đề thi) thành danh sách câu hỏi GD địa phương
const normalizeGdDiaPhuongSource = (source) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.flatMap((set) => {
    const term = set.term || 'HK1_CuoiKy';
    const testId = set.test_id || set.id || null;
    const category = set.category || getTermLabel(term);
    return (set.questions || []).map((q) => ({
      ...q,
      subject: 'gd_dia_phuong',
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
const gdDiaPhuongSources = [
  gdDiaPhuong7CuoiHk1Data,
];

// Xuất toàn bộ câu hỏi GD địa phương đã gắn đầy đủ term + category + examGroupId
export const gdDiaPhuongQuestions = gdDiaPhuongSources.flatMap(normalizeGdDiaPhuongSource);

// Metadata các bộ đề / kỳ ôn tập của môn GD địa phương
export const gdDiaPhuongTestMeta = gdDiaPhuongSources.flatMap((source) => {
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
