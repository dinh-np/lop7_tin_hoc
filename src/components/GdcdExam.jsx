import { useState } from 'react';
import Exam from './Exam';
import { questionsBySubject } from '../data/questionBank';
import { gdcdTestMeta } from '../data/gdcdQuestions';
import './NguVanExamPicker.css';

/**
 * Thi thử GDCD 7 theo đề chuẩn (ví dụ: Ôn tập cuối HK1 - Đề 01, Đề 02...).
 * Thi trọn vẹn tất cả câu hỏi của đề theo đúng thứ tự (Trắc nghiệm + Tự luận),
 * đếm ngược theo time_limit_minutes của đề.
 */
export default function GdcdExam({ subjectId, term = 'all', termLabel = '' }) {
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
  const papers = gdcdTestMeta.filter(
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
          📝 Chọn đề thi thử GDCD 7{termLabel ? ` – ${termLabel}` : ''}
        </span>
        <span className="tag term">{papers.length} đề</span>
      </div>

      <div className="nv-exam-grid">
        {papers.map((m) => {
          const qs = list.filter((q) => q.examId === m.test_id);
          const mcqCount = qs.filter((q) => q.type !== 'short_essay' && q.type !== 'true_false').length;
          const tfCount = qs.filter((q) => q.type === 'true_false').length;
          const essayCount = qs.filter((q) => q.type === 'short_essay').length;
          const breakdown = [
            mcqCount > 0 ? `${mcqCount} TN` : null,
            tfCount > 0 ? `${tfCount} Đ/S` : null,
            essayCount > 0 ? `${essayCount} TL` : null,
          ]
            .filter(Boolean)
            .join(' + ');

          return (
            <button
              key={m.test_id}
              id={`gdcd-exam-${m.test_id}`}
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
