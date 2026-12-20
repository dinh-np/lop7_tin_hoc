import { useState, useEffect } from 'react';
import katex from 'katex';
import { NodeViewWrapper, NodeViewContent } from '@tiptap/react';

const CALLOUT_TYPES = {
  note: { icon: '💡', label: 'Ghi nhớ', color: '#1d4ed8' },
  warning: { icon: '⚠️', label: 'Lưu ý quan trọng', color: '#b45309' },
  example: { icon: '📌', label: 'Ví dụ minh họa', color: '#047857' },
  tip: { icon: '🎯', label: 'Mẹo giải nhanh', color: '#6d28d9' },
};

export function CalloutNodeView({ node, updateAttributes, deleteNode, editor }) {
  const variant = node.attrs.variant || 'note';
  const meta = CALLOUT_TYPES[variant] || CALLOUT_TYPES.note;
  const isEditable = editor?.isEditable;

  return (
    <NodeViewWrapper className={`callout-node callout-${variant}`}>
      <div className="callout-header" contentEditable={false}>
        <span style={{ color: meta.color }}>
          {meta.icon} {meta.label}
        </span>
        {isEditable && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {Object.entries(CALLOUT_TYPES).map(([k, info]) => (
              <button
                key={k}
                type="button"
                onClick={() => updateAttributes({ variant: k })}
                style={{
                  border: variant === k ? `1.5px solid ${info.color}` : '1px solid #cbd5e1',
                  background: '#fff',
                  borderRadius: 6,
                  padding: '2px 7px',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                }}
                title={info.label}
              >
                {info.icon}
              </button>
            ))}
            <button
              type="button"
              onClick={deleteNode}
              style={{
                border: '1px solid #fecaca',
                background: '#fff',
                color: '#dc2626',
                borderRadius: 6,
                padding: '2px 7px',
                cursor: 'pointer',
                fontSize: '0.78rem',
              }}
              title="Xóa khung ghi chú"
            >
              ✕
            </button>
          </div>
        )}
      </div>
      <NodeViewContent className="callout-content" />
    </NodeViewWrapper>
  );
}

export function FigureImageView({ node, updateAttributes, deleteNode, editor }) {
  const { src, alt, caption, width } = node.attrs;
  const isEditable = editor?.isEditable;
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setZoomed(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  const handlePrintImage = () => {
    const win = window.open('', '_blank', 'width=1100,height=760');
    if (!win) {
      window.print();
      return;
    }
    const safeTitle = (alt || caption || 'Tài liệu ôn tập').replace(/[<>&"]/g, '');
    win.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title>` +
        `<style>@page{size:landscape;margin:8mm;}body{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;background:#fff;}` +
        `img{max-width:100%;max-height:92vh;object-fit:contain;}p{margin:8px 0 0;font-size:13px;color:#334155;}</style>` +
        `</head><body><img src="${src}" alt="${safeTitle}" onload="window.focus();window.print();" />` +
        `${caption ? `<p>${safeTitle}</p>` : ''}</body></html>`
    );
    win.document.close();
  };

  const downloadName = (() => {
    try {
      const last = String(src || '').split('/').pop()?.split('?')[0];
      return last && last.includes('.') ? last : 'hinh-bai-giang.jpg';
    } catch {
      return 'hinh-bai-giang.jpg';
    }
  })();

  return (
    <NodeViewWrapper className="figure-node" contentEditable={false}>
      <div style={{ width: width || '100%', maxWidth: '100%', margin: '0 auto' }}>
        <img
          src={src}
          alt={alt || caption || 'Hình minh họa bài giảng'}
          className={!isEditable ? 'figure-img-clickable' : undefined}
          onClick={!isEditable ? () => setLightboxOpen(true) : undefined}
          title={!isEditable ? 'Bấm để xem toàn màn hình / phóng to' : undefined}
        />
      </div>

      {isEditable ? (
        <div style={{ marginTop: 8 }}>
          <input
            type="text"
            value={caption || ''}
            onChange={(e) => updateAttributes({ caption: e.target.value })}
            placeholder="Nhập chú thích cho hình ảnh (tùy chọn)..."
            style={{
              width: 'min(100%, 420px)',
              padding: '6px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: '16px',
              textAlign: 'center',
            }}
          />
          <div>
            <div className="figure-controls">
              {['50%', '75%', '100%'].map((w) => (
                <button
                  key={w}
                  type="button"
                  className={`tb-btn ${(width || '100%') === w ? 'active' : ''}`}
                  style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.78rem' }}
                  onClick={() => updateAttributes({ width: w })}
                >
                  Cỡ {w}
                </button>
              ))}
              <button
                type="button"
                className="tb-btn"
                style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.78rem', color: '#dc2626' }}
                onClick={deleteNode}
              >
                🗑️ Xóa ảnh
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {caption && <figcaption className="figure-caption">{caption}</figcaption>}
          <div className="figure-reader-actions no-select">
            <button
              type="button"
              className="figure-action-btn"
              onClick={() => setLightboxOpen(true)}
            >
              🔍 Xem toàn màn hình
            </button>
            <a
              href={src}
              download={downloadName}
              className="figure-action-btn"
            >
              ⬇️ Tải ảnh chất lượng cao
            </a>
            <button
              type="button"
              className="figure-action-btn"
              onClick={handlePrintImage}
            >
              🖨️ In tài liệu
            </button>
          </div>
        </>
      )}

      {lightboxOpen && (
        <div
          className="figure-lightbox-backdrop"
          onClick={() => {
            setLightboxOpen(false);
            setZoomed(false);
          }}
        >
          <div className="figure-lightbox-bar" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="figure-lightbox-btn"
              onClick={() => setZoomed((z) => !z)}
            >
              {zoomed ? '➖ Thu vừa khung' : '➕ Phóng to 160%'}
            </button>
            <a
              href={src}
              download={downloadName}
              className="figure-lightbox-btn"
            >
              ⬇️ Tải ảnh
            </a>
            <button
              type="button"
              className="figure-lightbox-btn"
              onClick={handlePrintImage}
            >
              🖨️ In
            </button>
            <button
              type="button"
              className="figure-lightbox-btn close"
              onClick={() => {
                setLightboxOpen(false);
                setZoomed(false);
              }}
            >
              ✕ Đóng
            </button>
          </div>
          <div
            className={`figure-lightbox-stage ${zoomed ? 'zoomed' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={src}
              alt={alt || caption || 'Hình minh họa bài giảng'}
              onClick={() => setZoomed((z) => !z)}
            />
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
}

function parseVideoUrl(rawUrl) {
  const url = (rawUrl || '').trim();
  if (!url) return null;

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/
  );
  if (ytMatch) {
    return { kind: 'iframe', embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return { kind: 'iframe', embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  return { kind: 'video', embedUrl: url };
}

export function VideoEmbedView({ node, deleteNode, editor }) {
  const { url, caption } = node.attrs;
  const parsed = parseVideoUrl(url);
  const isEditable = editor?.isEditable;

  return (
    <NodeViewWrapper className="video-node" contentEditable={false}>
      {parsed ? (
        <div className="video-frame-wrap">
          {parsed.kind === 'iframe' ? (
            <iframe
              src={parsed.embedUrl}
              title={caption || 'Video bài giảng'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video src={parsed.embedUrl} controls playsInline preload="metadata" />
          )}
        </div>
      ) : (
        <div className="explanation">Link video không hợp lệ: {url}</div>
      )}
      {caption && <div className="figure-caption">{caption}</div>}
      {isEditable && (
        <div style={{ textAlign: 'right', marginTop: 6 }}>
          <button
            type="button"
            className="tb-btn"
            style={{ minHeight: 34, color: '#dc2626', fontSize: '0.8rem' }}
            onClick={deleteNode}
          >
            🗑️ Xóa video
          </button>
        </div>
      )}
    </NodeViewWrapper>
  );
}

export function MathFormulaView({ node, updateAttributes, editor }) {
  const { latex, display } = node.attrs;
  const isEditable = editor?.isEditable;

  let html = '';
  try {
    html = katex.renderToString(latex || 'x', {
      throwOnError: false,
      displayMode: Boolean(display),
    });
  } catch {
    html = latex || '';
  }

  const handleEdit = () => {
    if (!isEditable) return;
    const next = window.prompt('Sửa công thức Toán / KHTN (LaTeX):', latex || '');
    if (next !== null && next.trim()) {
      updateAttributes({ latex: next.trim() });
    }
  };

  return (
    <NodeViewWrapper
      as={display ? 'div' : 'span'}
      className={`${display ? 'math-node-block' : 'math-node-inline'} ${isEditable ? 'editable' : ''}`}
      contentEditable={false}
      onClick={handleEdit}
      title={isEditable ? 'Bấm để sửa công thức' : undefined}
    >
      <span dangerouslySetInnerHTML={{ __html: html }} />
    </NodeViewWrapper>
  );
}
