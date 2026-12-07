// Câu hỏi môn Lịch sử & Địa lí 7 — phân tách theo kỳ ôn tập
// - Cuối HK1: src/data/subjects/ls_dl7_cuoi_hk1.json (49 câu: 44 trắc nghiệm + 1 Đúng/Sai + 4 tự luận)
// - Giữa HK2 / Cuối HK2: bổ sung file JSON riêng vào mảng lsDlSources bên dưới

import lsDl7CuoiHk1Data from './subjects/ls_dl7_cuoi_hk1.json';
import { getTermLabel } from './terms';

// Chuẩn hóa 1 nguồn dữ liệu (object đơn hoặc mảng nhiều đề thi) thành danh sách câu hỏi LS&ĐL
const normalizeLsDlSource = (source) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.flatMap((set) => {
    const term = set.term || 'HK1_CuoiKy';
    const testId = set.test_id || set.id || null;
    const category = set.category || getTermLabel(term);
    return (set.questions || []).map((q) => ({
      ...q,
      subject: 'lich_su_dia_li',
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

// Danh sách các bộ dữ liệu theo kỳ (thêm file mới vào đây khi bổ sung đề thi hoặc HK2)
const lsDlSources = [
  lsDl7CuoiHk1Data,
];

// Xuất toàn bộ câu hỏi LS&ĐL đã gắn đầy đủ term + category + examGroupId
export const lichSuDiaLiQuestions = lsDlSources.flatMap(normalizeLsDlSource);

// Metadata các bộ đề / kỳ ôn tập của môn LS&ĐL
export const lichSuDiaLiTestMeta = lsDlSources.flatMap((source) => {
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
