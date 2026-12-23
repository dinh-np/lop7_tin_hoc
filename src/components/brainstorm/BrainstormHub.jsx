import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { getSubject } from '../../data/subjects';
import {
  subscribeBrainstorms,
  saveBrainstormRecord,
  deleteBrainstormRecord,
} from '../../lib/firebase';
import QuickOutlineEditor from './QuickOutlineEditor';
import './Brainstorm.css';

// Lazy-load 2 thư viện đồ họa lớn để giữ tốc độ mở cực nhanh
const MindMapEditor = lazy(() => import('./MindMapEditor'));
const WhiteboardCanvas = lazy(() => import('./WhiteboardCanvas'));

const TYPE_INFO = {
  mindmap: {
    icon: '🌿',
    label: 'Sơ đồ tư duy',
    badgeBg: '#ecfdf5',
    badgeColor: '#047857',
  },
  canvas: {
    icon: '🎨',
    label: 'Bảng trắng',
    badgeBg: '#eff6ff',
    badgeColor: '#1d4ed8',
  },
  outline: {
    icon: '📝',
    label: 'Ghi chú nhanh',
    badgeBg: '#fef3c7',
    badgeColor: '#b45309',
  },
};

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

export default function BrainstormHub({ subjectId, onBack, onToast }) {
  const subjectInfo = getSubject(subjectId);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all'); // all | mindmap | canvas | outline
  const [search, setSearch] = useState('');
  // activeEditor: null | { type: 'mindmap'|'canvas'|'outline', note: object|null }
  const [activeEditor, setActiveEditor] = useState(null);

  useEffect(() => {
    const unsub = subscribeBrainstorms(
      subjectId,
      (items) => {
        setNotes(items);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [subjectId]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      const hay = `${item.title || ''} ${item.topic || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [notes, typeFilter, search]);

  const handleTogglePin = async (e, item) => {
    e.stopPropagation();
    try {
      await saveBrainstormRecord({ ...item, is_pinned: !item.is_pinned });
      if (onToast) {
        onToast(!item.is_pinned ? '📌 Đã ghim ghi chú lên đầu!' : 'Đã bỏ ghim ghi chú.');
      }
    } catch (err) {
      if (onToast) onToast(err?.message || 'Lỗi khi ghim.', 'error');
    }
  };

  const handleDeleteCard = async (e, item) => {
    e.stopPropagation();
    if (!window.confirm(`Xóa ghi chú "${item.title}"? Hành động này không thể hoàn tác.`)) {
      return;
    }
    try {
      await deleteBrainstormRecord(item.id);
      if (onToast) onToast('Đã xóa ghi chú.');
    } catch (err) {
      if (onToast) onToast(err?.message || 'Không thể xóa.', 'error');
    }
  };

  if (activeEditor) {
    const latestNote = activeEditor.note?.id
      ? notes.find((x) => x.id === activeEditor.note.id) || activeEditor.note
      : null;

    const commonProps = {
      key: latestNote?.id || `new-${activeEditor.type}`,
      subjectId,
      initialNote: latestNote,
      onClose: () => setActiveEditor(null),
      onSaved: (savedId) => {
        setActiveEditor((prev) =>
          prev ? { ...prev, note: { ...(prev.note || {}), id: savedId } } : null
        );
      },
      onToast,
    };

    return (
      <Suspense
        fallback={
          <div className="card lazy-loading-card">
            <span className="spinner" /> Đang tải công cụ tư duy trực quan...
          </div>
        }
      >
        {activeEditor.type === 'mindmap' ? (
          <MindMapEditor {...commonProps} />
        ) : activeEditor.type === 'canvas' ? (
          <WhiteboardCanvas {...commonProps} />
        ) : (
          <QuickOutlineEditor {...commonProps} />
        )}
      </Suspense>
    );
  }

  return (
    <div>
      {/* Header môn học */}
      <div className="bs-topbar">
        <div className="subject-header" style={{ marginBottom: 0 }}>
          <button type="button" className="subject-back-btn" onClick={onBack}>
            ← Chọn môn khác
          </button>
          <span className="subject-header-name">
            {subjectInfo?.icon} Động não {subjectInfo?.name}
          </span>
        </div>
      </div>

      {/* 3 Thẻ tạo mới theo 3 kiểu tư duy */}
      <div className="bs-create-strip">
        <button
          type="button"
          id="create-mindmap-btn"
          className="bs-create-card"
          onClick={() => setActiveEditor({ type: 'mindmap', note: null })}
        >
          <div className="bs-create-icon" style={{ background: '#ecfdf5' }}>
            🌿
          </div>
          <div>
            <div className="bs-create-title">+ Sơ đồ tư duy (Mind Map)</div>
            <div className="bs-create-desc">
              Phân nhánh cây kiến thức, thu gọn/mở rộng, đổi màu hoặc dựng nhanh từ dàn ý.
            </div>
          </div>
        </button>

        <button
          type="button"
          id="create-canvas-btn"
          className="bs-create-card"
          onClick={() => setActiveEditor({ type: 'canvas', note: null })}
        >
          <div className="bs-create-icon" style={{ background: '#eff6ff' }}>
            🎨
          </div>
          <div>
            <div className="bs-create-title">+ Bảng trắng & Sticky Notes</div>
            <div className="bs-create-desc">
              Dán giấy ghi chú nhiều màu, vẽ sơ đồ mũi tên, viết tay mượt trên iPad & Laptop.
            </div>
          </div>
        </button>

        <button
          type="button"
          id="create-outline-btn"
          className="bs-create-card"
          onClick={() => setActiveEditor({ type: 'outline', note: null })}
        >
          <div className="bs-create-icon" style={{ background: '#fef3c7' }}>
            📝
          </div>
          <div>
            <div className="bs-create-title">+ Ghi chú nhanh (Outline)</div>
            <div className="bs-create-desc">
              Gạch đầu dòng phân cấp + checklist ôn tập nhanh công thức, từ vựng trọng tâm.
            </div>
          </div>
        </button>
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      {notes.length > 0 && (
        <>
          <div className="bs-filter-bar">
            <input
              type="search"
              className="bs-search-input"
              placeholder={`🔍 Tìm sơ đồ, bảng trắng hoặc ghi chú môn ${subjectInfo?.name || ''}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="bs-filter-pills">
            {[
              { id: 'all', label: `Tất cả (${notes.length})` },
              { id: 'mindmap', label: '🌿 Sơ đồ tư duy' },
              { id: 'canvas', label: '🎨 Bảng trắng' },
              { id: 'outline', label: '📝 Ghi chú nhanh' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`bs-filter-pill no-select ${typeFilter === tab.id ? 'active' : ''}`}
                onClick={() => setTypeFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Danh sách các ghi chú đã lưu */}
      {loading ? (
        <div className="card lazy-loading-card">
          <span className="spinner" /> Đang tải không gian động não...
        </div>
      ) : notes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '36px 20px' }}>
          <div style={{ fontSize: '2.6rem', marginBottom: 8 }}>🧠</div>
          <h3 style={{ fontSize: '1.1rem', marginBottom: 6 }}>
            Chưa có sơ đồ hay ghi chú nào cho môn {subjectInfo?.name}
          </h3>
          <p style={{ color: 'var(--text-2)', fontSize: '0.9rem', maxWidth: 460, margin: '0 auto' }}>
            Chọn 1 trong 3 kiểu công cụ ở trên (Sơ đồ tư duy, Bảng trắng, hoặc Ghi chú nhanh) để bắt đầu tổng hợp bài học!
          </p>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '28px 20px', color: 'var(--text-2)' }}>
          Không có ghi chú nào khớp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="bs-notes-grid">
          {filteredNotes.map((item) => {
            const tInfo = TYPE_INFO[item.type] || TYPE_INFO.outline;
            const openItem = () =>
              setActiveEditor({ type: item.type || 'outline', note: item });
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                className={`bs-note-card ${item.is_pinned ? 'pinned' : ''}`}
                onClick={openItem}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openItem();
                  }
                }}
              >
                <div>
                  <div className="bs-note-meta">
                    <span
                      className="tag"
                      style={{ background: tInfo.badgeBg, color: tInfo.badgeColor }}
                    >
                      {tInfo.icon} {tInfo.label}
                    </span>
                    {item.topic && <span className="tag topic">{item.topic}</span>}
                    {item.infographicUrl && (
                      <span className="tag bs-infographic-badge">🖼️ Infographic</span>
                    )}
                    {item.is_pinned && <span className="tag type-calc">📌 Ghim</span>}
                  </div>
                  <div className="bs-note-title">{item.title}</div>
                  {item.meta_label && (
                    <div className="bs-note-summary">{item.meta_label}</div>
                  )}
                </div>

                <div className="bs-note-footer">
                  <span>🕒 {formatShortDate(item.updated_at_ms)}</span>
                  <div className="bs-note-actions" onClick={(e) => e.stopPropagation()}>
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
                      className="icon-action-btn danger"
                      title="Xóa ghi chú"
                      onClick={(e) => handleDeleteCard(e, item)}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
