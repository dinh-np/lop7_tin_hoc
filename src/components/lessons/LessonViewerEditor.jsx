import { useState, useEffect, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { Highlight } from '@tiptap/extension-highlight';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { TableKit } from '@tiptap/extension-table';
import 'katex/dist/katex.min.css';

import LessonToolbar from './LessonToolbar';
import {
  CalloutExtension,
  FigureImageExtension,
  VideoEmbedExtension,
  MathFormulaExtension,
} from './lessonExtensions';
import { saveLessonRecord, deleteLessonRecord } from '../../lib/firebase';
import {
  measureUtf8Bytes,
  formatBytes,
  MAX_SAFE_FIRESTORE_BYTES,
} from '../../lib/imageProcessor';

const DEFAULT_DOC = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: '1. Kiến thức trọng tâm' }],
    },
    {
      type: 'calloutBox',
      attrs: { variant: 'note' },
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Tóm tắt định nghĩa, quy tắc hoặc công thức cốt lõi của bài học tại đây...' }],
        },
      ],
    },
    {
      type: 'paragraph',
      content: [{ type: 'text', text: 'Trình bày chi tiết nội dung bài giảng, ví dụ minh họa hoặc chèn hình ảnh, video...' }],
    },
  ],
};

function parseLessonDoc(raw) {
  if (!raw) return DEFAULT_DOC;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return DEFAULT_DOC;
  }
}

function formatDateVi(ms) {
  if (!ms) return '';
  try {
    return new Date(ms).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function LessonViewerEditor({
  subjectId,
  subjectName,
  initialLesson,
  startInEditMode = false,
  onClose,
  onSaved,
  onDeleted,
  onToast,
}) {
  const isNew = !initialLesson?.id;
  const [isEditing, setIsEditing] = useState(isNew || startInEditMode);
  const [lessonId, setLessonId] = useState(initialLesson?.id || null);
  const [title, setTitle] = useState(initialLesson?.title || '');
  const [chapter, setChapter] = useState(initialLesson?.chapter || '');
  const [summary, setSummary] = useState(initialLesson?.summary || '');
  const [isPinned, setIsPinned] = useState(Boolean(initialLesson?.is_pinned));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [liveBytes, setLiveBytes] = useState(initialLesson?.size_bytes || 0);

  const initialContent = useMemo(
    () => parseLessonDoc(initialLesson?.content_json),
    [initialLesson?.content_json]
  );

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit.configure({ table: { resizable: false } }),
      CalloutExtension,
      FigureImageExtension,
      VideoEmbedExtension,
      MathFormulaExtension,
    ],
    content: initialContent,
    editable: isEditing,
    onUpdate: ({ editor: ed }) => {
      setDirty(true);
      setLiveBytes(measureUtf8Bytes(ed.getJSON()));
    },
  });

  useEffect(() => {
    if (editor) {
      editor.setEditable(isEditing);
    }
  }, [editor, isEditing]);

  const handleSave = async () => {
    if (!editor) return;
    if (!title.trim()) {
      if (onToast) onToast('Vui lòng nhập tiêu đề bài giảng trước khi lưu.', 'error');
      return;
    }

    setSaving(true);
    try {
      const jsonDoc = editor.getJSON();
      const plainText = editor.getText() || '';
      const autoSummary = summary.trim() || plainText.replace(/\s+/g, ' ').trim().slice(0, 180);

      const saved = await saveLessonRecord({
        id: lessonId,
        subject: subjectId,
        chapter: chapter.trim() || 'Chuyên đề chung',
        title: title.trim(),
        summary: autoSummary,
        content_json: JSON.stringify(jsonDoc),
        content_text: plainText,
        is_pinned: isPinned,
      });

      setLessonId(saved.id);
      setLiveBytes(saved.sizeBytes);
      setDirty(false);
      setIsEditing(false); // Chuyển sang Reader Mode sạch sẽ sau khi lưu
      if (onToast) onToast('Đã lưu bài giảng thành công!', 'success');
      if (onSaved) onSaved(saved.id);
    } catch (err) {
      if (onToast) onToast(err?.message || 'Lỗi khi lưu bài giảng.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!lessonId) {
      onClose();
      return;
    }
    const ok = window.confirm(
      `Bạn có chắc chắn muốn xóa bài giảng "${title || 'này'}" không? Hành động này không thể hoàn tác.`
    );
    if (!ok) return;

    try {
      await deleteLessonRecord(lessonId);
      if (onToast) onToast('Đã xóa bài giảng.', 'info');
      if (onDeleted) onDeleted(lessonId);
      onClose();
    } catch (err) {
      if (onToast) onToast(err?.message || 'Không thể xóa bài giảng.', 'error');
    }
  };

  const handleBackClick = () => {
    if (isEditing && dirty) {
      const ok = window.confirm('Bài giảng có thay đổi chưa lưu. Bạn vẫn muốn thoát?');
      if (!ok) return;
    }
    onClose();
  };

  const nearLimit = liveBytes > MAX_SAFE_FIRESTORE_BYTES * 0.8;

  return (
    <div className="lesson-shell">
      {/* Thanh điều khiển trên cùng */}
      <div className="lesson-shell-header">
        <button type="button" className="btn-ghost" onClick={handleBackClick}>
          ← Danh sách bài giảng
        </button>

        <div className="lesson-shell-actions">
          {isEditing && (
            <span className={`size-meter ${nearLimit ? 'warn' : ''}`} title="Giới hạn an toàn Firestore: 850 KB">
              📦 {formatBytes(liveBytes)} / 850 KB
            </span>
          )}

          <button
            type="button"
            className="icon-action-btn"
            onClick={() => {
              setIsPinned((p) => !p);
              setDirty(true);
            }}
            title={isPinned ? 'Bỏ ghim bài giảng' : 'Ghim bài giảng lên đầu'}
          >
            {isPinned ? '📌 Đã ghim' : '📍 Ghim'}
          </button>

          {!isEditing ? (
            <button
              type="button"
              id="lesson-enter-edit-btn"
              className="btn-primary"
              onClick={() => setIsEditing(true)}
            >
              ✏️ Chỉnh sửa
            </button>
          ) : (
            <>
              {lessonId && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setIsEditing(false)}
                >
                  👁 Chế độ Đọc
                </button>
              )}
              <button
                type="button"
                id="lesson-save-btn"
                className="btn-primary"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? '⏳ Đang lưu...' : '💾 Lưu bài giảng'}
              </button>
            </>
          )}

          {lessonId && (
            <button
              type="button"
              className="icon-action-btn danger"
              onClick={handleDelete}
              title="Xóa bài giảng"
            >
              🗑️ Xóa
            </button>
          )}
        </div>
      </div>

      {/* Phần tiêu đề: Chế độ Đọc vs Chế độ Chỉnh sửa */}
      {!isEditing ? (
        <div className="lesson-reader-head">
          <div className="lesson-card-meta">
            <span className="tag topic">{chapter || 'Chuyên đề chung'}</span>
            {subjectName && <span className="tag">{subjectName}</span>}
            {isPinned && <span className="tag type-calc">📌 Quan trọng</span>}
          </div>
          <h1 className="lesson-reader-title">{title || 'Bài giảng chưa đặt tên'}</h1>
          {initialLesson?.updated_at_ms && (
            <div className="lesson-reader-sub">
              Cập nhật lần cuối: {formatDateVi(initialLesson.updated_at_ms)}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="lesson-edit-meta">
            <div>
              <label className="lesson-field-label">Chương / Chủ đề</label>
              <input
                type="text"
                className="lesson-text-input"
                value={chapter}
                onChange={(e) => {
                  setChapter(e.target.value);
                  setDirty(true);
                }}
                placeholder="VD: Chương 3 – Tam giác bằng nhau"
              />
            </div>
            <div>
              <label className="lesson-field-label">Tiêu đề bài giảng *</label>
              <input
                type="text"
                className="lesson-text-input"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setDirty(true);
                }}
                placeholder="VD: Tổng hợp 3 trường hợp bằng nhau của tam giác"
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="lesson-field-label">Tóm tắt ngắn (tùy chọn — hiển thị ở thẻ ngoài danh sách)</label>
              <input
                type="text"
                className="lesson-text-input"
                value={summary}
                onChange={(e) => {
                  setSummary(e.target.value);
                  setDirty(true);
                }}
                placeholder="Nếu để trống hệ thống sẽ tự trích đoạn đầu của bài giảng..."
              />
            </div>
          </div>

          <LessonToolbar editor={editor} subjectId={subjectId} onToast={onToast} />
        </>
      )}

      {/* Nội dung bài giảng */}
      <div className={`lesson-content-wrap ${!isEditing ? 'reader-mode' : 'edit-mode'}`}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
