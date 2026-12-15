import { useState, useRef } from 'react';
import katex from 'katex';
import { processAndStoreImage, formatBytes } from '../../lib/imageProcessor';

const TEXT_COLORS = [
  { label: 'Mặc định', value: '#0f172a' },
  { label: 'Xanh dương', value: '#1d4ed8' },
  { label: 'Đỏ nhấn', value: '#dc2626' },
  { label: 'Xanh lá', value: '#15803d' },
  { label: 'Tím', value: '#7c3aed' },
];

const HIGHLIGHTS = [
  { label: 'Vàng', value: '#fef08a' },
  { label: 'Xanh ngọc', value: '#bbf7d0' },
  { label: 'Hồng nhạt', value: '#fbcfe8' },
];

const MATH_PRESETS = [
  { label: 'Phân số a/b', code: '\\frac{a}{b}' },
  { label: 'Căn bậc hai', code: '\\sqrt{x}' },
  { label: 'Lũy thừa x²', code: 'x^{2}' },
  { label: 'Hóa học H₂O', code: '\\text{H}_2\\text{O}' },
  { label: 'Góc ∠ABC', code: '\\widehat{ABC} = 90^\\circ' },
  { label: 'Tam giác △', code: '\\triangle ABC = \\triangle DEF' },
  { label: 'Song song //', code: 'a \\parallel b \\Rightarrow x = 60^\\circ' },
  { label: 'Giá trị tuyệt đối', code: '\\left| x - \\frac{1}{2} \\right| = \\frac{3}{4}' },
];

export default function LessonToolbar({ editor, subjectId, onToast }) {
  const [modal, setModal] = useState(null); // 'image' | 'video' | 'math' | null
  const [imgTab, setImgTab] = useState('upload'); // 'upload' | 'url'
  const [imgUrl, setImgUrl] = useState('');
  const [imgCaption, setImgCaption] = useState('');
  const [imgWidth, setImgWidth] = useState('75%');
  const [uploadingImg, setUploadingImg] = useState(false);

  const [videoUrl, setVideoUrl] = useState('');
  const [videoCaption, setVideoCaption] = useState('');

  const [latexInput, setLatexInput] = useState('\\frac{a}{b} + \\frac{c}{d}');
  const [mathDisplay, setMathDisplay] = useState(false);

  const fileInputRef = useRef(null);

  if (!editor) return null;

  const insertCallout = (variant) => {
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'calloutBox',
        attrs: { variant },
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nhập nội dung cần lưu ý tại đây...' }] }],
      })
      .run();
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const stored = await processAndStoreImage(file, `lessons/${subjectId || 'general'}`);
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'figureImage',
          attrs: {
            src: stored.src,
            caption: imgCaption.trim(),
            width: imgWidth,
          },
        })
        .run();
      if (onToast) {
        onToast(
          stored.tier === 'storage'
            ? 'Đã tải ảnh lên Cloud thành công!'
            : `Đã nén ảnh thông minh (${formatBytes(stored.sizeBytes)}) và chèn vào bài giảng!`,
          'success'
        );
      }
      setImgCaption('');
      setModal(null);
    } catch (err) {
      if (onToast) onToast(err?.message || 'Không thể xử lý ảnh này.', 'error');
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInsertImageUrl = () => {
    if (!imgUrl.trim()) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'figureImage',
        attrs: {
          src: imgUrl.trim(),
          caption: imgCaption.trim(),
          width: imgWidth,
        },
      })
      .run();
    setImgUrl('');
    setImgCaption('');
    setModal(null);
  };

  const handleInsertVideo = () => {
    if (!videoUrl.trim()) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'videoEmbed',
        attrs: { url: videoUrl.trim(), caption: videoCaption.trim() },
      })
      .run();
    setVideoUrl('');
    setVideoCaption('');
    setModal(null);
  };

  const handleInsertMath = () => {
    if (!latexInput.trim()) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'mathFormula',
        attrs: { latex: latexInput.trim(), display: mathDisplay },
      })
      .run();
    setModal(null);
  };

  let mathPreviewHtml = '';
  try {
    mathPreviewHtml = katex.renderToString(latexInput || 'x', {
      throwOnError: false,
      displayMode: mathDisplay,
    });
  } catch {
    mathPreviewHtml = latexInput;
  }

  const inTable = editor.isActive('table');

  return (
    <>
      <div className="lesson-toolbar no-select" role="toolbar" aria-label="Thanh công cụ soạn bài giảng">
        {/* Hàng 1: Định dạng văn bản */}
        <div className="toolbar-row">
          <button
            type="button"
            className="tb-btn"
            onClick={() => editor.chain().focus().undo().run()}
            title="Hoàn tác"
          >
            ↩
          </button>
          <button
            type="button"
            className="tb-btn"
            onClick={() => editor.chain().focus().redo().run()}
            title="Làm lại"
          >
            ↪
          </button>

          <span className="tb-divider" />

          {[1, 2, 3].map((lvl) => (
            <button
              key={lvl}
              type="button"
              className={`tb-btn ${editor.isActive('heading', { level: lvl }) ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleHeading({ level: lvl }).run()}
            >
              H{lvl}
            </button>
          ))}

          <button
            type="button"
            className={`tb-btn ${editor.isActive('bold') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleBold().run()}
            title="In đậm"
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            className={`tb-btn ${editor.isActive('italic') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            title="In nghiêng"
          >
            <em>I</em>
          </button>
          <button
            type="button"
            className={`tb-btn ${editor.isActive('underline') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            title="Gạch chân"
          >
            <u>U</u>
          </button>

          <span className="tb-divider" />

          {TEXT_COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              className="tb-btn"
              onClick={() => editor.chain().focus().setColor(c.value).run()}
              title={`Màu chữ: ${c.label}`}
            >
              <span className="color-dot" style={{ background: c.value }} />
            </button>
          ))}

          {HIGHLIGHTS.map((h) => (
            <button
              key={h.value}
              type="button"
              className="tb-btn"
              onClick={() => editor.chain().focus().toggleHighlight({ color: h.value }).run()}
              title={`Tô sáng: ${h.label}`}
            >
              🖍️<span className="color-dot" style={{ background: h.value, width: 12, height: 12 }} />
            </button>
          ))}

          <span className="tb-divider" />

          <button
            type="button"
            className={`tb-btn ${editor.isActive('bulletList') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            title="Danh sách chấm"
          >
            • Danh sách
          </button>
          <button
            type="button"
            className={`tb-btn ${editor.isActive('orderedList') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            title="Danh sách đánh số"
          >
            1. Số
          </button>
          <button
            type="button"
            className={`tb-btn ${editor.isActive('taskList') ? 'active' : ''}`}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            title="Checklist"
          >
            ☑️ Checklist
          </button>
        </div>

        {/* Hàng 2: Khối trực quan (Callout, Bảng, Công thức, Ảnh, Video) */}
        <div className="toolbar-row">
          <button type="button" className="tb-btn" onClick={() => insertCallout('note')}>
            💡 Ghi nhớ
          </button>
          <button type="button" className="tb-btn" onClick={() => insertCallout('warning')}>
            ⚠️ Lưu ý
          </button>
          <button type="button" className="tb-btn" onClick={() => insertCallout('example')}>
            📌 Ví dụ
          </button>
          <button type="button" className="tb-btn" onClick={() => insertCallout('tip')}>
            🎯 Mẹo
          </button>

          <span className="tb-divider" />

          <button
            type="button"
            className="tb-btn"
            onClick={() =>
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
          >
            📊 Bảng
          </button>
          {inTable && (
            <>
              <button
                type="button"
                className="tb-btn"
                onClick={() => editor.chain().focus().addRowAfter().run()}
              >
                +Hàng
              </button>
              <button
                type="button"
                className="tb-btn"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
              >
                +Cột
              </button>
              <button
                type="button"
                className="tb-btn"
                style={{ color: '#dc2626' }}
                onClick={() => editor.chain().focus().deleteTable().run()}
              >
                ✕ Bảng
              </button>
            </>
          )}

          <button type="button" className="tb-btn" onClick={() => setModal('math')}>
            ∑ Công thức
          </button>
          <button type="button" className="tb-btn" onClick={() => setModal('image')}>
            🖼️ Hình ảnh
          </button>
          <button type="button" className="tb-btn" onClick={() => setModal('video')}>
            🎬 Video
          </button>
        </div>
      </div>

      {/* ─── MODAL CHÈN HÌNH ẢNH ─── */}
      {modal === 'image' && (
        <div className="modal-backdrop" onClick={() => !uploadingImg && setModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">
              <span>🖼️ Chèn hình ảnh minh họa</span>
              <button type="button" className="icon-action-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>

            <div className="nav" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`nav-btn ${imgTab === 'upload' ? 'active' : ''}`}
                onClick={() => setImgTab('upload')}
              >
                📤 Tải từ máy / iPad
              </button>
              <button
                type="button"
                className={`nav-btn ${imgTab === 'url' ? 'active' : ''}`}
                onClick={() => setImgTab('url')}
              >
                🔗 Dán link ảnh URL
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label className="lesson-field-label">Kích thước hiển thị</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['50%', '75%', '100%'].map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`tb-btn ${imgWidth === w ? 'active' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setImgWidth(w)}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label className="lesson-field-label">Chú thích ảnh (tùy chọn)</label>
              <input
                type="text"
                className="lesson-text-input"
                value={imgCaption}
                onChange={(e) => setImgCaption(e.target.value)}
                placeholder="Ví dụ: Hình 1. Sơ đồ phản xạ ánh sáng..."
              />
            </div>

            {imgTab === 'upload' ? (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%' }}
                  disabled={uploadingImg}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingImg ? '⏳ Đang nén ảnh thông minh...' : '📷 Chọn ảnh từ thiết bị'}
                </button>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-3)', marginTop: 8, textAlign: 'center' }}>
                  Ảnh sẽ tự động nén WebP sắc nét (~50–80 KB) để lưu mượt và xem được cả khi mất mạng.
                </p>
              </div>
            ) : (
              <div>
                <label className="lesson-field-label">Đường dẫn URL hình ảnh</label>
                <input
                  type="url"
                  className="lesson-text-input"
                  value={imgUrl}
                  onChange={(e) => setImgUrl(e.target.value)}
                  placeholder="https://example.com/hinh-minh-hoa.png"
                  style={{ marginBottom: 14 }}
                />
                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%' }}
                  onClick={handleInsertImageUrl}
                >
                  ✅ Chèn ảnh vào bài giảng
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MODAL CHÈN VIDEO ─── */}
      {modal === 'video' && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">
              <span>🎬 Nhúng Video vào bài giảng</span>
              <button type="button" className="icon-action-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label className="lesson-field-label">Link YouTube, Vimeo hoặc file MP4</label>
              <input
                type="url"
                className="lesson-text-input"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label className="lesson-field-label">Ghi chú dưới video (tùy chọn)</label>
              <input
                type="text"
                className="lesson-text-input"
                value={videoCaption}
                onChange={(e) => setVideoCaption(e.target.value)}
                placeholder="Ví dụ: Video thí nghiệm khúc xạ ánh sáng..."
              />
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={handleInsertVideo}
            >
              ▶️ Nhúng video
            </button>
          </div>
        </div>
      )}

      {/* ─── MODAL CHÈN CÔNG THỨC TOÁN / KHTN (KaTeX) ─── */}
      {modal === 'math' && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">
              <span>∑ Chèn công thức Toán / KHTN</span>
              <button type="button" className="icon-action-btn" onClick={() => setModal(null)}>
                ✕
              </button>
            </div>

            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-2)', marginBottom: 6 }}>
              Mẫu chèn nhanh (bấm để điền):
            </div>
            <div className="math-presets">
              {MATH_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="math-preset-btn"
                  onClick={() => setLatexInput(p.code)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ marginBottom: 10 }}>
              <label className="lesson-field-label">Cú pháp LaTeX</label>
              <input
                type="text"
                className="lesson-text-input"
                value={latexInput}
                onChange={(e) => setLatexInput(e.target.value)}
                placeholder="\frac{a}{b}"
              />
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.88rem',
                fontWeight: 600,
                marginBottom: 12,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={mathDisplay}
                onChange={(e) => setMathDisplay(e.target.checked)}
                style={{ width: 18, height: 18 }}
              />
              Hiển thị căn giữa trên một dòng riêng
            </label>

            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                padding: '14px',
                marginBottom: 14,
                textAlign: 'center',
                minHeight: 54,
              }}
            >
              <div style={{ fontSize: '0.74rem', color: 'var(--text-3)', marginBottom: 4 }}>Xem trước:</div>
              <div dangerouslySetInnerHTML={{ __html: mathPreviewHtml }} />
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={handleInsertMath}
            >
              ✅ Chèn công thức
            </button>
          </div>
        </div>
      )}
    </>
  );
}
