import { useState } from 'react';
import Exam from './Exam';
import { questionsBySubject } from '../data/questionBank';
import { nguVanTestMeta } from '../data/nguVanQuestions';
import './NguVanExamPicker.css';

/**
 * Thi thử Ngữ văn 7 theo đề chuẩn từng kỳ ôn tập (Giữa HK1: 6 đề, Cuối HK1: 10 đề).
 * Thi trọn vẹn toàn bộ câu của đề (đúng thứ tự Đọc hiểu + Viết),
 * đếm ngược theo time_limit_minutes của đề.
 */
export default function NguVanExam({ subjectId, term = 'all', termLabel = '' }) {
  const [selected, setSelected] = useState(null);

  if (selected) {
    return (
      <div>
        <button
          className="btn-ghost"
          onClick={() =>
            window.confirm('Thoát đề thi? Bài làm hiện tại sẽ mất.') && setSelected(null)
          }
          style={{ marginBottom: 12 }}
        >
          ← Chọn đề khác
        </button>
        <Exam
          key={selected.test_id}
          subjectId={subjectId}
          examId={selected.test_id}
          examTitle={selected.title}
          durationMinutes={selected.time_limit_minutes}
          term={selected.term}
          termLabel={selected.category || termLabel}
          testId={selected.test_id}
        />
      </div>
    );
  }

  const list = questionsBySubject[subjectId] || [];
  const papers = nguVanTestMeta.filter(
    (m) => m.isExamPaper && (term === 'all' || m.term === term)
  );

  if (papers.length === 0) {
    return (
      <div className="card empty-state">
        <div className="empty-icon">🚧</div>
        <div className="empty-title">Chưa có đề thi cho kỳ này</div>
        <div className="empty-desc">Danh sách đề thi đang được cập nhật.</div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-title">
        <span>
          📝 Chọn đề thi thử Ngữ văn 7{termLabel ? ` – ${termLabel}` : ''}
        </span>
        <span className="tag term">{papers.length} đề</span>
      </div>

      <div className="nv-exam-grid">
        {papers.map((m) => {
          const qs = list.filter((q) => q.examId === m.test_id);
          const writingCount = qs.filter((q) => (q.part || '').toLowerCase().includes('viết')).length;
          const readingCount = qs.length - writingCount;
          const breakdown = [
            readingCount > 0 ? `${readingCount} Đọc hiểu` : null,
            writingCount > 0 ? `${writingCount} Viết` : null,
          ]
            .filter(Boolean)
            .join(' + ');

          return (
            <button
              key={m.test_id}
              id={`nv-exam-${m.test_id}`}
              className="nv-exam-card"
              onClick={() => setSelected(m)}
            >
              <div style={{ marginBottom: 6 }}>
                <span className="tag term">{m.category || termLabel}</span>
              </div>
              <div className="nv-exam-title">{m.title}</div>
              <div className="nv-exam-meta">
                ⏱ {m.time_limit_minutes} phút · {qs.length} câu{breakdown ? ` (${breakdown})` : ''}
              </div>
              {m.subtitle && <div className="gdcd-exam-subtitle">{m.subtitle}</div>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
