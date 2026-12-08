// Câu hỏi môn Toán 7 — phân tách song song theo kỳ ôn tập
// - Giữa HK1: src/data/subjects/toan7.js (6 đề, 102 câu: 72 TN + 30 TL — giữ nguyên 100%)
// - Cuối HK1: src/data/subjects/toan7_cuoi_hk1.json (8 đề, 144 câu: 96 TN + 48 TL)

import { toan7_tests } from './subjects/toan7';
import toan7CuoiHk1Data from './subjects/toan7_cuoi_hk1.json';
import { getTermLabel } from './terms';

const normalizeToanSource = (source, defaultGroupId) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.flatMap((test, idx) => {
    const term = test.term || 'HK1_GiuaKy';
    const testId = test.test_id || test.id;
    const category = test.category || getTermLabel(term);
    const examGroupId = test.examGroupId || defaultGroupId || testId;
    const cleanTitle = (test.title || `Đề số ${idx + 1}`).replace(/\s*\(.*\)$/, '');
    const shortTitle = test.short_title || `Đề ${String(test.exam_number || idx + 1).padStart(2, '0')}`;

    return (test.questions || []).map((q) => ({
      ...q,
      subject: 'toan',
      term: q.term || term,
      category: q.category || category,
      examGroupId: q.examGroupId || examGroupId,
      examId: q.examId || testId,
      examTitle: q.examTitle || cleanTitle,
      examShortTitle: q.examShortTitle || shortTitle,
      part: q.part || (q.type === 'short_essay' || q.type === 'calculation' ? 'Tự luận' : 'Trắc nghiệm'),
      topic: q.topic || category,
    }));
  });
};

const normalizeToanMeta = (source, defaultGroupId) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.map((test, idx) => {
    const term = test.term || 'HK1_GiuaKy';
    const testId = test.test_id || test.id;
    const cleanTitle = (test.title || `Đề số ${idx + 1}`).replace(/\s*\(.*\)$/, '');
    const shortTitle = test.short_title || `Đề ${String(test.exam_number || idx + 1).padStart(2, '0')}`;
    return {
      id: testId,
      test_id: testId,
      title: cleanTitle,
      short_title: shortTitle,
      subtitle: test.subtitle || '',
      term,
      category: test.category || getTermLabel(term),
      examGroupId: test.examGroupId || defaultGroupId || testId,
      time_limit_minutes: test.time_limit_minutes || 60,
      isExamPaper: test.isExamPaper !== undefined ? Boolean(test.isExamPaper) : true,
    };
  });
};

const toanSources = [
  { data: toan7_tests, groupId: 'toan7_giua_hk1' },
  { data: toan7CuoiHk1Data, groupId: 'toan7_cuoi_hk1' },
];

export const toanTestMeta = toanSources.flatMap((s) => normalizeToanMeta(s.data, s.groupId));

export const toanQuestions = toanSources.flatMap((s) => normalizeToanSource(s.data, s.groupId));
