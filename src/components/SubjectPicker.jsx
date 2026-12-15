import { SUBJECTS } from '../data/subjects';
import { getQuestionsForSubject } from '../data/questionBank';

const SECTION_META = {
  practice: {
    title: '📚 Cổng Ôn Tập Lớp 7',
    subtitle: 'Chọn môn học để bắt đầu luyện tập & thi thử',
    unit: 'câu hỏi',
    emptyCount: 'Chưa có câu hỏi',
  },
  lessons: {
    title: '📖 Bài Giảng Các Môn Lớp 7',
    subtitle: 'Chọn môn học để xem bài giảng trực quan hoặc soạn bài mới',
    unit: 'bài giảng',
    emptyCount: '0 bài giảng · Bấm để soạn',
  },
  brainstorm: {
    title: '🧠 Không Gian Động Não Lớp 7',
    subtitle: 'Chọn môn học để tạo sơ đồ tư duy, bảng trắng hoặc ghi chú nhanh',
    unit: 'ghi chú',
    emptyCount: '0 ghi chú · Bấm để tạo',
  },
};

export default function SubjectPicker({
  onSelect,
  section = 'practice',
  countsBySubject = null,
}) {
  const meta = SECTION_META[section] || SECTION_META.practice;
  const isPractice = section === 'practice';

  return (
    <div>
      <div className="home-hero">
        <h1>{meta.title}</h1>
        <p>{meta.subtitle}</p>
      </div>

      <div className="subject-grid">
        {SUBJECTS.map((subject) => {
          const count = isPractice
            ? getQuestionsForSubject(subject.id).length
            : countsBySubject?.[subject.id] ?? 0;
          const isEmpty = isPractice && count === 0;

          return (
            <div
              key={subject.id}
              id={`subject-card-${section}-${subject.id}`}
              className={`subject-card ${subject.isPet ? 'pet' : ''} ${isEmpty ? 'empty-subject' : ''}`}
              onClick={() => onSelect(subject.id)}
              style={isEmpty ? { opacity: 0.65 } : {}}
            >
              {isPractice ? (
                !isEmpty ? (
                  <span className="subject-badge">Sẵn sàng</span>
                ) : (
                  <span className="subject-badge" style={{ background: '#94a3b8' }}>
                    Sắp có
                  </span>
                )
              ) : count > 0 ? (
                <span className="subject-badge">{count} mục</span>
              ) : (
                <span className="subject-badge" style={{ background: '#3b82f6' }}>
                  Mở ngay
                </span>
              )}
              <span className="subject-icon">{subject.icon}</span>
              <div className="subject-name">{subject.name}</div>
              <div className="subject-desc">{subject.description}</div>
              <div className="subject-count">
                {count > 0 ? `${count} ${meta.unit}` : meta.emptyCount}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
