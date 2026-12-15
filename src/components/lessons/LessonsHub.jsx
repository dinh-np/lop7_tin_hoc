import { useState, useEffect, useMemo } from 'react';
import { getSubject } from '../../data/subjects';
import {
  subscribeLessons,
  saveLessonRecord,
  deleteLessonRecord,
} from '../../lib/firebase';
import LessonViewerEditor from './LessonViewerEditor';
import './Lessons.css';

function formatShortDate(ms) {
  if (!ms) return 'Vừa xong';
  try {
    return new Date(ms).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function LessonsHub({ subjectId, onBack, onToast }) {
  const subjectInfo = getSubject(subjectId);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedChapter, setSelectedChapter] = useState('Tất cả');
  // activeView: null | { lesson: object|null, startInEditMode: boolean }
  const [activeView, setActiveView] = useState(null);

  useEffect(() => {
    const unsub = subscribeLessons(
      subjectId,
      (items) => {
        setLessons(items);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [subjectId]);

  const chapters = useMemo(() => {
    const unique = [...new Set(lessons.map((l) => l.chapter).filter(Boolean))];
    return ['Tất cả', ...unique];
  }, [lessons]);

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lessons.filter((item) => {
      if (selectedChapter !== 'Tất cả' && item.chapter !== selectedChapter) {
        return false;
      }
      if (!q) return true;
      const hay = `${item.title || ''} ${item.chapter || ''} ${item.summary || ''} ${item.content_text || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [lessons, selectedChapter, search]);

  const handleTogglePin = async (e, item) => {
    e.stopPropagation();
    try {
      await saveLessonRecord({
        ...item,
        is_pinned: !item.is_pinned,
      });
      if (onToast) {
        onToast(!item.is_pinned ? '📌 Đã ghim bài giảng lên đầu!' : 'Đã bỏ ghim bài giảng.');
      }
    } catch (err) {
      if (onToast) onToast(err?.message || 'Không thể cập nhật trạng thái ghim.', 'error');
    }
  };

  const handleDeleteCard = async (e, item) => {
    e.stopPropagation();
    const ok = window.confirm(
      `Xóa bài giảng "${item.title}"? Hành động này không thể hoàn tác.`
    );
    if (!ok) return;
    try {
      await deleteLessonRecord(item.id);
      if (onToast) onToast('Đã xóa bài giảng.', 'info');
    } catch (err) {
      if (onToast) onToast(err?.message || 'Không thể xóa bài giảng.', 'error');
    }
  };

  if (activeView) {
    // Luôn lấy bản mới nhất từ danh sách nếu đang xem bài đã lưu
    const latestLesson = activeView.lesson?.id
      ? lessons.find((x) => x.id === activeView.lesson.id) || activeView.lesson
      : null;

    return (
      <LessonViewerEditor
        key={latestLesson?.id || 'new-lesson'}
        subjectId={subjectId}
        subjectName={subjectInfo?.name || ''}
        initialLesson={latestLesson}
        startInEditMode={activeView.startInEditMode}
        onClose={() => setActiveView(null)}
        onSaved={(newId) => {
          setActiveView((prev) =>
            prev ? { lesson: { ...(prev.lesson || {}), id: newId }, startInEditMode: false } : null
          );
        }}
        onDeleted={() => setActiveView(null)}
        onToast={onToast}
      />
    );
  }

  return (
    <div>
      {/* Header môn học + Nút tạo bài giảng mới */}
      <div className="lessons-topbar">
        <div className="subject-header" style={{ marginBottom: 0 }}>
          <button type="button" className="subject-back-btn" onClick={onBack}>
            ← Chọn môn khác
          </button>
          <span className="subject-header-name">
            {subjectInfo?.icon} Bài giảng {subjectInfo?.name}
          </span>
        </div>

        <button
          type="button"
          id="create-lesson-btn"
          className="btn-primary"
          onClick={() => setActiveView({ lesson: null, startInEditMode: true })}
        >
          ➕ Soạn bài giảng mới
        </button>
      </div>

      {/* Thanh tìm kiếm */}
      {lessons.length > 0 && (
        <>
          <div className="lessons-filter-bar">
            <input
              type="search"
              className="lessons-search-input"
              placeholder={`🔍 Tìm bài giảng hoặc từ khóa trong môn ${subjectInfo?.name || ''}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {chapters.length > 2 && (
            <div className="chapter-pills">
              {chapters.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  className={`chapter-pill no-select ${selectedChapter === ch ? 'active' : ''}`}
                  onClick={() => setSelectedChapter(ch)}
                >
                  {ch}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Danh sách bài giảng */}
      {loading ? (
        <div className="card lazy-loading-card">
          <span className="spinner" /> Đang tải danh sách bài giảng...
        </div>
      ) : lessons.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <div style={{ fontSize: '2.8rem', marginBottom: 10 }}>📖</div>
          <h3 style={{ fontSize: '1.15rem', marginBottom: 6 }}>
            Chưa có bài giảng nào cho môn {subjectInfo?.name}
          </h3>
          <p style={{ color: 'var(--text-2)', fontSize: '0.92rem', maxWidth: 460, margin: '0 auto 18px' }}>
            Bấm nút bên dưới để bắt đầu soạn bài giảng trực quan với khung ghi nhớ, bảng biểu, hình ảnh minh họa, công thức và video.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setActiveView({ lesson: null, startInEditMode: true })}
          >
            ✏️ Tạo bài giảng đầu tiên
          </button>
        </div>
      ) : filteredLessons.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px 20px', color: 'var(--text-2)' }}>
          Không tìm thấy bài giảng nào khớp với từ khóa <strong>"{search}"</strong>.
        </div>
      ) : (
        <div className="lessons-grid">
          {filteredLessons.map((item) => (
            <div
              key={item.id}
              className={`lesson-card ${item.is_pinned ? 'pinned' : ''}`}
              onClick={() => setActiveView({ lesson: item, startInEditMode: false })}
            >
              <div>
                <div className="lesson-card-meta">
                  <span className="tag topic">{item.chapter || 'Chuyên đề chung'}</span>
                  {item.is_pinned && <span className="tag type-calc">📌 Ghim</span>}
                </div>
                <div className="lesson-card-title">{item.title}</div>
                {item.summary && <div className="lesson-card-summary">{item.summary}</div>}
              </div>

              <div className="lesson-card-footer">
                <span>🕒 {formatShortDate(item.updated_at_ms)}</span>
                <div className="lesson-card-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="icon-action-btn"
                    title={item.is_pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                    onClick={(e) => handleTogglePin(e, item)}
                  >
                    {item.is_pinned ? '📌' : '📍'}
                  </button>
                  <button
                    type="button"
                    className="icon-action-btn"
                    title="Mở chế độ chỉnh sửa"
                    onClick={() => setActiveView({ lesson: item, startInEditMode: true })}
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    className="icon-action-btn danger"
                    title="Xóa bài giảng"
                    onClick={(e) => handleDeleteCard(e, item)}
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
