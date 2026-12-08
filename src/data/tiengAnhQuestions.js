// Câu hỏi môn Tiếng Anh 7 — phân tách song song theo kỳ ôn tập
// - Cuối HK1 (local, offline-first, mặc định): src/data/subjects/tienganh7_cuoi_hk1.json
//   (113 câu: 73 Trắc nghiệm + 3 Đúng/Sai [12 ý] + 37 Tự luận)
// - Giữa HK1 (tùy chọn tải song song từ Firestore doc 'tienganh7_gki' qua syncSubjectData — KHÔNG ghi đè Cuối HK1)

import tiengAnh7CuoiHk1Data from './subjects/tienganh7_cuoi_hk1.json';
import { getTermLabel } from './terms';

const normalizeTiengAnhSource = (source) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.flatMap((set) => {
    const term = set.term || 'HK1_CuoiKy';
    const testId = set.test_id || set.id || 'tienganh7_cuoi_hk1';
    const category = set.category || getTermLabel(term);
    return (set.questions || []).map((q) => ({
      ...q,
      subject: 'tieng_anh',
      term: q.term || term,
      category: q.category || category,
      examGroupId: q.examGroupId || testId,
      topic: q.topic || q.part || category,
    }));
  });
};

const tiengAnhSources = [tiengAnh7CuoiHk1Data];

// Danh sách câu hỏi Tiếng Anh 7 local (mặc định sẵn sàng offline-first)
export const tiengAnhQuestions = tiengAnhSources.flatMap(normalizeTiengAnhSource);

// Metadata các bộ đề Tiếng Anh 7 local
export const tiengAnhTestMeta = tiengAnhSources.flatMap((source) => {
  const sets = Array.isArray(source) ? source : [source];
  return sets.map((set) => ({
    test_id: set.test_id || set.id,
    title: set.title,
    short_title: set.short_title || set.title,
    subtitle: set.subtitle || '',
    term: set.term || 'HK1_CuoiKy',
    category: set.category || getTermLabel(set.term || 'HK1_CuoiKy'),
    time_limit_minutes: set.time_limit_minutes || 45,
    isExamPaper: Boolean(set.isExamPaper),
  }));
});

/**
 * Chuẩn hóa dữ liệu Tiếng Anh Giữa HK1 tải từ Firestore ('tienganh7_gki') để ghép song song,
 * đảm bảo gắn đúng kỳ HK1_GiuaKy và không bao giờ trùng ID với dữ liệu local Cuối HK1.
 */
export const normalizeTiengAnhFirestoreQuestions = (questionsFromDb, reservedIds = new Set()) => {
  if (!Array.isArray(questionsFromDb)) return [];
  const seen = new Set(reservedIds);
  const category = getTermLabel('HK1_GiuaKy');

  return questionsFromDb.reduce((acc, q, idx) => {
    if (!q || typeof q !== 'object') return acc;
    let id = q.id !== undefined && q.id !== null ? String(q.id) : `ta7_gk1_${idx + 1}`;
    if (seen.has(id)) {
      id = `ta7_gk1_${id}`;
    }
    if (seen.has(id)) return acc;
    seen.add(id);

    const term = q.term || 'HK1_GiuaKy';
    acc.push({
      ...q,
      id,
      subject: 'tieng_anh',
      term,
      category: q.category || getTermLabel(term) || category,
      examGroupId: q.examGroupId || 'tienganh7_gki',
      topic: q.topic || q.part || getTermLabel(term) || category,
    });
    return acc;
  }, []);
};
