// Câu hỏi môn Ngữ văn 7 — phân tách song song theo kỳ ôn tập
// - Giữa HK1: src/data/subjects/nguvan7.json (6 đề thơ, 53 câu tự luận — giữ nguyên 100%)
// - Cuối HK1: src/data/subjects/nguvan7_cuoi_hk1.json (10 đề tản văn/tùy bút, 78 câu: 68 Đọc hiểu + 10 Viết)
// Mỗi câu hỏi mang theo `passage` (ngữ liệu / tóm tắt hướng dẫn đọc hiểu của đề) để hiển thị Split View.

import nguvan7GiuaHk1Data from './subjects/nguvan7.json';
import nguvan7CuoiHk1Data from './subjects/nguvan7_cuoi_hk1.json';
import { getTermLabel } from './terms';

const normalizeNguVanSource = (source, defaultGroupId) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.flatMap((exam, idx) => {
    const term = exam.term || 'HK1_GiuaKy';
    const testId = exam.test_id || exam.id;
    const category = exam.category || getTermLabel(term);
    const examGroupId = exam.examGroupId || defaultGroupId || testId;
    const examTitle = exam.title || `Đề ${idx + 1}`;
    const shortTitle = exam.short_title || `Đề ${String(exam.exam_number || idx + 1).padStart(2, '0')}`;

    return (exam.questions || []).map((q) => ({
      ...q,
      subject: 'ngu_van',
      term: q.term || term,
      category: q.category || category,
      examGroupId: q.examGroupId || examGroupId,
      examId: q.examId || testId,
      examTitle: q.examTitle || examTitle,
      examShortTitle: q.examShortTitle || shortTitle,
      part: q.part || 'I. Đọc hiểu văn bản và Tiếng Việt',
      topic: q.topic || examTitle,
      passage: q.passage || exam.reading_passage || '',
    }));
  });
};

const normalizeNguVanMeta = (source, defaultGroupId) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.map((exam, idx) => {
    const term = exam.term || 'HK1_GiuaKy';
    const testId = exam.test_id || exam.id;
    const examTitle = exam.title || `Đề ${idx + 1}`;
    const shortTitle = exam.short_title || `Đề ${String(exam.exam_number || idx + 1).padStart(2, '0')}`;
    return {
      id: testId,
      test_id: testId,
      title: examTitle,
      short_title: shortTitle,
      subtitle: exam.subtitle || '',
      term,
      category: exam.category || getTermLabel(term),
      examGroupId: exam.examGroupId || defaultGroupId || testId,
      time_limit_minutes: exam.time_limit_minutes || 90,
      isExamPaper: exam.isExamPaper !== undefined ? Boolean(exam.isExamPaper) : true,
    };
  });
};

const nguVanSources = [
  { data: nguvan7GiuaHk1Data, groupId: 'nguvan7_giua_hk1' },
  { data: nguvan7CuoiHk1Data, groupId: 'nguvan7_cuoi_hk1' },
];

export const nguVanQuestions = nguVanSources.flatMap((s) =>
  normalizeNguVanSource(s.data, s.groupId)
);

// Metadata các đề Ngữ văn theo kỳ
export const nguVanTestMeta = nguVanSources.flatMap((s) =>
  normalizeNguVanMeta(s.data, s.groupId)
);
