import { useState, useEffect, useCallback, useRef } from 'react';
import { saveBrainstormRecord, deleteBrainstormRecord } from '../../lib/firebase';
import { formatBytes, measureUtf8Bytes } from '../../lib/imageProcessor';

const ITEM_COLORS = [
  { label: 'Mặc định', bg: '#f8fafc', border: '#e2e8f0' },
  { label: 'Vàng ghi nhớ', bg: '#fefce8', border: '#fde047' },
  { label: 'Xanh trọng tâm', bg: '#eff6ff', border: '#93c5fd' },
  { label: 'Hồng lưu ý', bg: '#fdf2f8', border: '#f9a8d4' },
];

const DEFAULT_ITEMS = [
  { id: 'i_1', text: 'Ý chính 1: Khái niệm / Công thức cốt lõi', level: 0, checked: false, colorIdx: 2 },
  { id: 'i_2', text: 'Chi tiết mở rộng hoặc điều kiện áp dụng', level: 1, checked: false, colorIdx: 0 },
  { id: 'i_3', text: 'Lưu ý các lỗi dễ nhầm khi làm bài thi', level: 0, checked: false, colorIdx: 1 },
];

function parseInitialItems(rawSerialized) {
  if (!rawSerialized) return DEFAULT_ITEMS;
  try {
    const parsed = typeof rawSerialized === 'string' ? JSON.parse(rawSerialized) : rawSerialized;
    if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
      return parsed.items;
    }
  } catch {
    // ignore
  }
  return DEFAULT_ITEMS;
}

export default function QuickOutlineEditor({
  subjectId,
  initialNote,
  onClose,
  onSaved,
  onToast,
}) {
  const [noteId, setNoteId] = useState(initialNote?.id || null);
  const [title, setTitle] = useState(initialNote?.title || 'Ghi chú nhanh mới');
  const [topic, setTopic] = useState(initialNote?.topic || '');
  const [isPinned, setIsPinned] = useState(Boolean(initialNote?.is_pinned));
  const [items, setItems] = useState(() => parseInitialItems(initialNote?.data_serialized));
  const [saveState, setSaveState] = useState(initialNote?.id ? 'saved' : 'unsaved');
  const firstMountRef = useRef(true);
  const inputRefs = useRef({});

  const idSeqRef = useRef(100);
  const markUnsaved = () => setSaveState('unsaved');

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    markUnsaved();
  };

  const addItemAfter = (afterIdx, level = 0) => {
    idSeqRef.current += 1;
    const newId = `outline_item_${idSeqRef.current}`;
    setItems((prev) => {
      const next = [...prev];
      next.splice(afterIdx + 1, 0, {
        id: newId,
        text: '',
        level,
        checked: false,
        colorIdx: 0,
      });
      return next;
    });
    markUnsaved();
    setTimeout(() => {
      inputRefs.current[newId]?.focus();
    }, 30);
  };

  const removeItem = (idx) => {
    setItems((prev) => {
      if (prev.length <= 1) {
        return [{ ...prev[0], text: '' }];
      }
      const focusTarget = prev[Math.max(0, idx - 1)]?.id;
      setTimeout(() => {
        if (focusTarget) inputRefs.current[focusTarget]?.focus();
      }, 20);
      return prev.filter((_, i) => i !== idx);
    });
    markUnsaved();
  };

  const performSave = useCallback(
    async (silent = false) => {
      if (!title.trim()) {
        if (!silent && onToast) onToast('Vui lòng nhập tiêu đề ghi chú.', 'error');
        return;
      }
      setSaveState('saving');
      try {
        const serialized = JSON.stringify({ items });
        const saved = await saveBrainstormRecord({
          id: noteId,
          subject: subjectId,
          type: 'outline',
          topic: topic.trim() || 'Ghi chú nhanh',
          title: title.trim(),
          data_serialized: serialized,
          meta_label: `${items.length} ý`,
          is_pinned: isPinned,
        });
        setNoteId(saved.id);
        setSaveState('saved');
        if (!silent && onToast) onToast('Đã lưu ghi chú nhanh!', 'success');
        if (onSaved) onSaved(saved.id);
      } catch (err) {
        setSaveState('unsaved');
        if (onToast) onToast(err?.message || 'Không thể lưu ghi chú.', 'error');
      }
    },
    [noteId, subjectId, topic, title, items, isPinned, onToast, onSaved]
  );

  // Auto-save debounced 1.8s
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    if (saveState !== 'unsaved' || !title.trim()) return;
    const timer = setTimeout(() => {
      performSave(true);
    }, 1800);
    return () => clearTimeout(timer);
  }, [items, title, topic, isPinned, saveState, performSave]);

  const handleDelete = async () => {
    if (!noteId) {
      onClose();
      return;
    }
    if (!window.confirm(`Xóa ghi chú "${title}"?`)) return;
    try {
      await deleteBrainstormRecord(noteId);
      if (onToast) onToast('Đã xóa ghi chú.');
      onClose();
    } catch (err) {
      if (onToast) onToast(err?.message || 'Không thể xóa.', 'error');
    }
  };

  const liveBytes = measureUtf8Bytes({ items });

  return (
    <div className="bs-workspace">
      <div className="bs-workspace-bar">
        <div className="bs-title-group">
          <button type="button" className="btn-ghost" onClick={onClose}>
            ← Quay lại
          </button>
          <input
            type="text"
            className="bs-inline-input"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              markUnsaved();
            }}
            placeholder="Tiêu đề dàn ý / ghi chú nhanh..."
          />
          <input
            type="text"
            className="bs-topic-input"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              markUnsaved();
            }}
            placeholder="Chủ đề / Chương..."
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className={`save-status-pill ${saveState}`}>
            {saveState === 'saving'
              ? '⏳ Đang lưu...'
              : saveState === 'saved'
              ? `✓ Đã lưu (${formatBytes(liveBytes)})`
              : '● Chưa lưu'}
          </span>

          <button
            type="button"
            className="icon-action-btn"
            onClick={() => {
              setIsPinned((p) => !p);
              markUnsaved();
            }}
          >
            {isPinned ? '📌 Đã ghim' : '📍 Ghim'}
          </button>

          <button
            type="button"
            className="btn-primary"
            style={{ padding: '10px 16px' }}
            onClick={() => performSave(false)}
          >
            💾 Lưu
          </button>

          {noteId && (
            <button
              type="button"
              className="icon-action-btn danger"
              onClick={handleDelete}
              title="Xóa ghi chú"
            >
              🗑️
            </button>
          )}
        </div>
      </div>

      <div className="outline-body">
        <div style={{ fontSize: '0.82rem', color: 'var(--text-2)', marginBottom: 14 }}>
          💡 Nhấn <strong>Enter</strong> để thêm dòng mới · dùng nút <strong>⇥ / ⇤</strong> (hoặc phím Tab) để phân cấp ý chính – ý phụ.
        </div>

        {items.map((item, idx) => {
          const c = ITEM_COLORS[(item.colorIdx || 0) % ITEM_COLORS.length];
          return (
            <div
              key={item.id}
              className="outline-row"
              style={{
                marginLeft: `${(item.level || 0) * 24}px`,
                background: c.bg,
                borderColor: c.border,
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(item.checked)}
                onChange={(e) => updateItem(item.id, { checked: e.target.checked })}
                style={{ width: 20, height: 20, cursor: 'pointer', flexShrink: 0 }}
                title="Đánh dấu hoàn thành / đã thuộc"
              />

              <span style={{ fontWeight: 800, color: 'var(--primary)', userSelect: 'none' }}>
                {item.level === 0 ? '●' : item.level === 1 ? '○' : '▪'}
              </span>

              <input
                ref={(el) => {
                  inputRefs.current[item.id] = el;
                }}
                type="text"
                className={`outline-text-input ${item.checked ? 'checked' : ''}`}
                style={{ fontWeight: item.level === 0 ? 700 : 500 }}
                value={item.text}
                onChange={(e) => updateItem(item.id, { text: e.target.value })}
                placeholder="Nhập ý ghi chú..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItemAfter(idx, item.level || 0);
                  } else if (e.key === 'Tab') {
                    e.preventDefault();
                    const nextLvl = e.shiftKey
                      ? Math.max(0, (item.level || 0) - 1)
                      : Math.min(3, (item.level || 0) + 1);
                    updateItem(item.id, { level: nextLvl });
                  } else if (e.key === 'Backspace' && !item.text && items.length > 1) {
                    e.preventDefault();
                    removeItem(idx);
                  }
                }}
              />

              <div className="outline-row-tools no-select">
                <button
                  type="button"
                  className="mm-mini-btn"
                  disabled={(item.level || 0) === 0}
                  onClick={() => updateItem(item.id, { level: Math.max(0, (item.level || 0) - 1) })}
                  title="Lùi ra cấp lớn hơn"
                >
                  ⇤
                </button>
                <button
                  type="button"
                  className="mm-mini-btn"
                  disabled={(item.level || 0) >= 3}
                  onClick={() => updateItem(item.id, { level: Math.min(3, (item.level || 0) + 1) })}
                  title="Thụt vào thành ý con"
                >
                  ⇥
                </button>
                <button
                  type="button"
                  className="mm-mini-btn"
                  onClick={() =>
                    updateItem(item.id, {
                      colorIdx: ((item.colorIdx || 0) + 1) % ITEM_COLORS.length,
                    })
                  }
                  title="Đổi màu nổi bật"
                >
                  🎨
                </button>
                <button
                  type="button"
                  className="mm-mini-btn"
                  style={{ color: '#dc2626' }}
                  onClick={() => removeItem(idx)}
                  title="Xóa dòng này"
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          className="btn-outline"
          style={{ marginTop: 10 }}
          onClick={() => addItemAfter(items.length - 1, 0)}
        >
          ➕ Thêm ý mới
        </button>
      </div>
    </div>
  );
}
