// Chuẩn phân loại kỳ ôn tập dùng chung cho toàn bộ các môn
export const TERMS = [
  { id: 'HK1_GiuaKy', label: 'Ôn tập giữa HK1', shortLabel: 'Giữa HK1', order: 1 },
  { id: 'HK1_CuoiKy', label: 'Ôn tập cuối HK1', shortLabel: 'Cuối HK1', order: 2 },
  { id: 'HK2_GiuaKy', label: 'Ôn tập giữa HK2', shortLabel: 'Giữa HK2', order: 3 },
  { id: 'HK2_CuoiKy', label: 'Ôn tập cuối HK2', shortLabel: 'Cuối HK2', order: 4 },
];

export const TERM_BY_ID = Object.fromEntries(TERMS.map((t) => [t.id, t]));

export const getTermInfo = (termId) =>
  TERM_BY_ID[termId] || (termId ? { id: termId, label: termId, shortLabel: termId, order: 99 } : null);

export const getTermLabel = (termId) => getTermInfo(termId)?.label || '';

export const getTermOrder = (termId) => getTermInfo(termId)?.order ?? 99;
