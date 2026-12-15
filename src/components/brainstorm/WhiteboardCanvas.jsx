import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Excalidraw, convertToExcalidrawElements } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';

import { saveBrainstormRecord, deleteBrainstormRecord } from '../../lib/firebase';
import {
  compactExcalidrawFiles,
  measureUtf8Bytes,
  formatBytes,
  MAX_SAFE_FIRESTORE_BYTES,
} from '../../lib/imageProcessor';

const STICKY_PRESETS = [
  { label: '🟨 Ghi chú Vàng', bg: '#fef08a', stroke: '#ca8a04' },
  { label: '🟩 Ghi chú Xanh lá', bg: '#bbf7d0', stroke: '#16a34a' },
  { label: '🟦 Ghi chú Xanh dương', bg: '#bfdbfe', stroke: '#2563eb' },
  { label: '🟪 Ghi chú Hồng', bg: '#fbcfe8', stroke: '#db2777' },
];

function parseInitialScene(rawSerialized) {
  if (!rawSerialized) {
    return {
      elements: [],
      appState: { viewBackgroundColor: '#ffffff' },
      files: {},
    };
  }
  try {
    const parsed = typeof rawSerialized === 'string' ? JSON.parse(rawSerialized) : rawSerialized;
    return {
      elements: Array.isArray(parsed?.elements) ? parsed.elements : [],
      appState: {
        viewBackgroundColor: parsed?.appState?.viewBackgroundColor || '#ffffff',
      },
      files: parsed?.files || {},
    };
  } catch {
    return {
      elements: [],
      appState: { viewBackgroundColor: '#ffffff' },
      files: {},
    };
  }
}

export default function WhiteboardCanvas({
  subjectId,
  initialNote,
  onClose,
  onSaved,
  onToast,
}) {
  const [excalidrawAPI, setExcalidrawAPI] = useState(null);
  const [noteId, setNoteId] = useState(initialNote?.id || null);
  const [title, setTitle] = useState(initialNote?.title || 'Bảng trắng Brainstorm mới');
  const [topic, setTopic] = useState(initialNote?.topic || '');
  const [isPinned, setIsPinned] = useState(Boolean(initialNote?.is_pinned));
  const [fullscreen, setFullscreen] = useState(false);
  const [saveState, setSaveState] = useState(initialNote?.id ? 'saved' : 'unsaved');
  const [liveBytes, setLiveBytes] = useState(initialNote?.size_bytes || 0);

  const initialData = useMemo(
    () => parseInitialScene(initialNote?.data_serialized),
    [initialNote?.data_serialized]
  );

  const sceneRef = useRef({
    elements: initialData.elements,
    appState: initialData.appState,
    files: initialData.files,
  });
  const dirtyCounterRef = useRef(0);
  const [changeTick, setChangeTick] = useState(0);
  const readyForChangesRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => {
      readyForChangesRef.current = true;
    }, 500);
    return () => clearTimeout(t);
  }, []);

  const handleSceneChange = useCallback((elements, appState, files) => {
    sceneRef.current = { elements, appState, files };
    if (!readyForChangesRef.current) return;
    dirtyCounterRef.current += 1;
    setSaveState('unsaved');
    setChangeTick((c) => c + 1);
  }, []);

  const addStickyNote = (preset) => {
    if (!excalidrawAPI) return;
    const text = window.prompt('Nhập nội dung giấy ghi chú (Sticky Note):', 'Ý tưởng quan trọng...');
    if (text === null) return;

    const currentElements = excalidrawAPI.getSceneElements();
    const offset = (currentElements.length % 6) * 28;

    try {
      const newEls = convertToExcalidrawElements([
        {
          type: 'rectangle',
          x: 120 + offset,
          y: 100 + offset,
          width: 220,
          height: 150,
          backgroundColor: preset.bg,
          strokeColor: preset.stroke,
          fillStyle: 'solid',
          strokeWidth: 2,
          roundness: { type: 3 },
          label: {
            text: text.trim() || 'Ghi chú',
            fontSize: 18,
          },
        },
      ]);
      excalidrawAPI.updateScene({
        elements: [...currentElements, ...newEls],
      });
      setSaveState('unsaved');
      setChangeTick((c) => c + 1);
    } catch (err) {
      console.warn('[Excalidraw] Sticky note fallback:', err);
    }
  };

  const performSave = useCallback(
    async (silent = false) => {
      if (!title.trim()) {
        if (!silent && onToast) onToast('Vui lòng nhập tên bảng trắng.', 'error');
        return;
      }

      setSaveState('saving');
      try {
        const { elements, appState, files } = sceneRef.current;
        const activeElements = (elements || []).filter((el) => !el.isDeleted);

        // Chỉ giữ lại các file ảnh thực sự đang được element trên bảng sử dụng
        const usedFileIds = new Set(
          activeElements.map((el) => el.fileId).filter(Boolean)
        );
        const filteredFiles = {};
        if (files && typeof files === 'object') {
          Object.entries(files).forEach(([fid, fobj]) => {
            if (usedFileIds.has(fid)) filteredFiles[fid] = fobj;
          });
        }

        const compactedFiles = await compactExcalidrawFiles(filteredFiles);
        const serialized = JSON.stringify({
          elements: activeElements,
          appState: {
            viewBackgroundColor: appState?.viewBackgroundColor || '#ffffff',
          },
          files: compactedFiles,
        });

        const totalBytes = measureUtf8Bytes(serialized);
        setLiveBytes(totalBytes);

        if (totalBytes > MAX_SAFE_FIRESTORE_BYTES) {
          setSaveState('unsaved');
          if (onToast) {
            onToast(
              `⚠️ Dung lượng bảng trắng (${formatBytes(totalBytes)}) vượt mức an toàn 850 KB! Vui lòng xóa bớt ảnh lớn đã dán vào bảng.`,
              'error'
            );
          }
          return;
        }

        const saved = await saveBrainstormRecord({
          id: noteId,
          subject: subjectId,
          type: 'canvas',
          topic: topic.trim() || 'Bảng trắng',
          title: title.trim(),
          data_serialized: serialized,
          meta_label: `${activeElements.length} nét / thẻ`,
          is_pinned: isPinned,
        });

        setNoteId(saved.id);
        setLiveBytes(saved.sizeBytes);
        setSaveState('saved');
        if (!silent && onToast) {
          onToast(`Đã lưu bảng trắng (${formatBytes(saved.sizeBytes)})!`, 'success');
        }
        if (onSaved) onSaved(saved.id);
      } catch (err) {
        setSaveState('unsaved');
        if (onToast) onToast(err?.message || 'Không thể lưu bảng trắng.', 'error');
      }
    },
    [noteId, subjectId, topic, title, isPinned, onToast, onSaved]
  );

  // Auto-save debounced 2.8s
  useEffect(() => {
    if (changeTick === 0 || saveState !== 'unsaved' || !title.trim()) return;
    const timer = setTimeout(() => {
      performSave(true);
    }, 2800);
    return () => clearTimeout(timer);
  }, [changeTick, title, topic, isPinned, saveState, performSave]);

  const handleDelete = async () => {
    if (!noteId) {
      onClose();
      return;
    }
    if (!window.confirm(`Xóa bảng trắng "${title}"?`)) return;
    try {
      await deleteBrainstormRecord(noteId);
      if (onToast) onToast('Đã xóa bảng trắng.');
      onClose();
    } catch (err) {
      if (onToast) onToast(err?.message || 'Không thể xóa.', 'error');
    }
  };

  return (
    <div className={`bs-workspace ${fullscreen ? 'fullscreen' : ''}`}>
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
              setSaveState('unsaved');
              setChangeTick((c) => c + 1);
            }}
            placeholder="Tên bảng trắng..."
          />
          <input
            type="text"
            className="bs-topic-input"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setSaveState('unsaved');
              setChangeTick((c) => c + 1);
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
              setSaveState('unsaved');
              setChangeTick((c) => c + 1);
            }}
          >
            {isPinned ? '📌 Đã ghim' : '📍 Ghim'}
          </button>

          <button
            type="button"
            className="icon-action-btn"
            onClick={() => setFullscreen((f) => !f)}
          >
            {fullscreen ? '🗗 Thu nhỏ' : '⛶ Toàn màn hình'}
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
              title="Xóa bảng trắng"
            >
              🗑️
            </button>
          )}
        </div>
      </div>

      {/* Thanh dán nhanh Sticky Notes */}
      <div className="excalidraw-sticky-bar no-select">
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-2)' }}>
          📌 Dán nhanh giấy ghi chú:
        </span>
        {STICKY_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className="sticky-add-btn"
            style={{ background: p.bg }}
            onClick={() => addStickyNote(p)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="excalidraw-host">
        <Excalidraw
          excalidrawAPI={(api) => setExcalidrawAPI(api)}
          initialData={initialData}
          onChange={handleSceneChange}
          langCode="vi-VN"
          UIOptions={{
            canvasActions: {
              loadScene: false,
              saveToActiveFile: false,
            },
          }}
        />
      </div>
    </div>
  );
}
