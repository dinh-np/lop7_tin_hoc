import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { saveBrainstormRecord, deleteBrainstormRecord } from '../../lib/firebase';
import { measureUtf8Bytes, formatBytes } from '../../lib/imageProcessor';

const BRANCH_COLORS = [
  { name: 'Xanh dương', border: '#2563eb', bg: '#eff6ff' },
  { name: 'Tím', border: '#7c3aed', bg: '#f5f3ff' },
  { name: 'Xanh lá', border: '#059669', bg: '#ecfdf5' },
  { name: 'Cam', border: '#d97706', bg: '#fffbeb' },
  { name: 'Hồng', border: '#db2777', bg: '#fdf2f8' },
  { name: 'Xanh ngọc', border: '#0891b2', bg: '#ecfeff' },
];

const DEFAULT_TREE = [
  { id: 'root', parentId: null, label: 'Chủ đề trung tâm', colorIdx: 0, collapsed: false },
  { id: 'n_1', parentId: 'root', label: 'Nhánh chính 1', colorIdx: 0, collapsed: false },
  { id: 'n_2', parentId: 'root', label: 'Nhánh chính 2', colorIdx: 2, collapsed: false },
  { id: 'n_3', parentId: 'root', label: 'Nhánh chính 3', colorIdx: 3, collapsed: false },
];

function parseInitialTree(rawSerialized, fallbackTitle) {
  if (!rawSerialized) {
    return DEFAULT_TREE.map((n) =>
      n.id === 'root' && fallbackTitle ? { ...n, label: fallbackTitle } : n
    );
  }
  try {
    const parsed = typeof rawSerialized === 'string' ? JSON.parse(rawSerialized) : rawSerialized;
    if (Array.isArray(parsed?.tree) && parsed.tree.length > 0) {
      return parsed.tree;
    }
  } catch {
    // ignore
  }
  return DEFAULT_TREE;
}

/**
 * Tính toán tọa độ cây phân cấp từ trái sang phải, bỏ qua các nhánh con đang bị thu gọn.
 */
function buildFlowFromTree(tree, handlers) {
  const byParent = new Map();
  tree.forEach((n) => {
    const pid = n.parentId || '__ROOT__';
    if (!byParent.has(pid)) byParent.set(pid, []);
    byParent.get(pid).push(n);
  });

  const roots = byParent.get('__ROOT__') || [tree[0]];
  const visibleNodes = [];
  const visibleEdges = [];

  const X_GAP = 270;
  const Y_GAP = 108;
  let leafCursor = 0;

  function countDescendants(nodeId) {
    const kids = byParent.get(nodeId) || [];
    let total = kids.length;
    kids.forEach((k) => {
      total += countDescendants(k.id);
    });
    return total;
  }

  function layoutSubtree(node, depth) {
    const kids = byParent.get(node.id) || [];
    const hiddenCount = node.collapsed ? countDescendants(node.id) : 0;
    let yPos;

    if (node.collapsed || kids.length === 0) {
      yPos = leafCursor * Y_GAP;
      leafCursor += 1;
    } else {
      const childYs = kids.map((child) => layoutSubtree(child, depth + 1));
      yPos = (childYs[0] + childYs[childYs.length - 1]) / 2;

      kids.forEach((child) => {
        const cPalette = BRANCH_COLORS[child.colorIdx % BRANCH_COLORS.length];
        visibleEdges.push({
          id: `e_${node.id}_${child.id}`,
          source: node.id,
          target: child.id,
          type: 'default',
          style: { stroke: cPalette.border, strokeWidth: 2.4 },
        });
      });
    }

    const position = node.customPos || { x: depth * X_GAP, y: yPos };
    visibleNodes.push({
      id: node.id,
      type: 'mindNode',
      position,
      data: {
        ...node,
        isRoot: !node.parentId,
        hasChildren: kids.length > 0,
        hiddenCount,
        ...handlers,
      },
    });

    return yPos;
  }

  roots.forEach((r) => layoutSubtree(r, 0));
  return { nodes: visibleNodes, edges: visibleEdges };
}

/**
 * Chuyển văn bản dàn ý thụt lề thành mảng cây Mind Map.
 */
function parseOutlineTextToTree(rootTitle, rawText) {
  const lines = rawText
    .split('\n')
    .map((l) => l.replace(/\t/g, '  '))
    .filter((l) => l.trim().length > 0);

  const tree = [
    {
      id: 'root',
      parentId: null,
      label: rootTitle?.trim() || 'Chủ đề trung tâm',
      colorIdx: 0,
      collapsed: false,
    },
  ];

  // stack lưu { indent, id, colorIdx }
  const stack = [{ indent: -1, id: 'root', colorIdx: 0 }];
  let branchCounter = 0;

  lines.forEach((line, idx) => {
    const indentMatch = line.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[1].length : 0;
    const cleanLabel = line.trim().replace(/^[-*•+]\s*/, '').trim();
    if (!cleanLabel) return;

    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }

    const parent = stack[stack.length - 1];
    const id = `mm_${Date.now()}_${idx}`;
    const colorIdx =
      parent.id === 'root' ? branchCounter++ % BRANCH_COLORS.length : parent.colorIdx;

    tree.push({
      id,
      parentId: parent.id,
      label: cleanLabel,
      colorIdx,
      collapsed: false,
    });
    stack.push({ indent, id, colorIdx });
  });

  return tree;
}

function MindMapNodeComponent({ data }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(data.label);
  const palette = BRANCH_COLORS[(data.colorIdx || 0) % BRANCH_COLORS.length];

  const startEditing = () => {
    setDraft(data.label);
    setEditing(true);
  };

  const commitEdit = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== data.label) {
      data.onRename(data.id, trimmed);
    } else {
      setDraft(data.label);
    }
  };

  return (
    <div
      className={`mm-node ${data.isRoot ? 'is-root' : ''}`}
      style={
        data.isRoot
          ? undefined
          : { borderColor: palette.border, backgroundColor: palette.bg }
      }
    >
      {!data.isRoot && <Handle type="target" position={Position.Left} />}

      {editing ? (
        <input
          type="text"
          className="mm-node-edit-input nodrag"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitEdit();
            if (e.key === 'Escape') {
              setDraft(data.label);
              setEditing(false);
            }
          }}
        />
      ) : (
        <div
          className="mm-node-label"
          onDoubleClick={startEditing}
          title="Chạm đúp hoặc bấm ✏️ để sửa nội dung"
        >
          {data.label}
        </div>
      )}

      <div className="mm-node-actions nodrag">
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="mm-mini-btn"
            onClick={() => data.onAddChild(data.id, data.colorIdx)}
            title="Thêm nhánh con"
          >
            + Nhánh
          </button>
          <button
            type="button"
            className="mm-mini-btn"
            onClick={startEditing}
            title="Sửa chữ"
          >
            ✏️
          </button>
          {!data.isRoot && (
            <button
              type="button"
              className="mm-mini-btn"
              onClick={() => data.onCycleColor(data.id)}
              title="Đổi màu nhánh"
            >
              🎨
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 4 }}>
          {data.hasChildren && (
            <button
              type="button"
              className="mm-mini-btn"
              onClick={() => data.onToggleCollapse(data.id)}
              title={data.collapsed ? 'Mở rộng nhánh con' : 'Thu gọn nhánh con'}
            >
              {data.collapsed ? `+${data.hiddenCount}` : '−'}
            </button>
          )}
          {!data.isRoot && (
            <button
              type="button"
              className="mm-mini-btn"
              style={{ color: '#dc2626' }}
              onClick={() => data.onDeleteBranch(data.id)}
              title="Xóa nhánh này"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const NODE_TYPES = { mindNode: MindMapNodeComponent };

function MindMapInner({
  subjectId,
  initialNote,
  onClose,
  onSaved,
  onToast,
}) {
  const { fitView } = useReactFlow();
  const [noteId, setNoteId] = useState(initialNote?.id || null);
  const [title, setTitle] = useState(initialNote?.title || 'Sơ đồ tư duy mới');
  const [topic, setTopic] = useState(initialNote?.topic || '');
  const [isPinned, setIsPinned] = useState(Boolean(initialNote?.is_pinned));
  const [fullscreen, setFullscreen] = useState(false);
  const [tree, setTree] = useState(() =>
    parseInitialTree(initialNote?.data_serialized, initialNote?.title)
  );
  const [saveState, setSaveState] = useState(initialNote?.id ? 'saved' : 'unsaved');
  const [outlineModal, setOutlineModal] = useState(false);
  const [outlineDraft, setOutlineDraft] = useState(
    '- Ý chính 1\n  - Chi tiết 1.1\n  - Chi tiết 1.2\n- Ý chính 2\n  - Chi tiết 2.1'
  );

  const firstMountRef = useRef(true);

  const markUnsaved = () => setSaveState('unsaved');

  const handleRename = useCallback((id, newLabel) => {
    setTree((prev) =>
      prev.map((n) => (n.id === id ? { ...n, label: newLabel } : n))
    );
    markUnsaved();
  }, []);

  const handleAddChild = useCallback((parentId, parentColorIdx = 0) => {
    const newId = `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setTree((prev) => {
      const siblingCount = prev.filter((x) => x.parentId === parentId).length;
      const colorIdx =
        parentId === 'root'
          ? (siblingCount + 1) % BRANCH_COLORS.length
          : parentColorIdx;
      return [
        ...prev.map((n) =>
          n.id === parentId ? { ...n, collapsed: false } : { ...n, customPos: undefined }
        ),
        {
          id: newId,
          parentId,
          label: 'Nhánh mới',
          colorIdx,
          collapsed: false,
        },
      ];
    });
    markUnsaved();
  }, []);

  const handleCycleColor = useCallback((id) => {
    setTree((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, colorIdx: ((n.colorIdx || 0) + 1) % BRANCH_COLORS.length } : n
      )
    );
    markUnsaved();
  }, []);

  const handleToggleCollapse = useCallback((id) => {
    setTree((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, collapsed: !n.collapsed } : { ...n, customPos: undefined }
      )
    );
    markUnsaved();
  }, []);

  const handleDeleteBranch = useCallback((targetId) => {
    setTree((prev) => {
      const toRemove = new Set([targetId]);
      let added = true;
      while (added) {
        added = false;
        prev.forEach((n) => {
          if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
            toRemove.add(n.id);
            added = true;
          }
        });
      }
      return prev
        .filter((n) => !toRemove.has(n.id))
        .map((n) => ({ ...n, customPos: undefined }));
    });
    markUnsaved();
  }, []);

  const handlers = useMemo(
    () => ({
      onRename: handleRename,
      onAddChild: handleAddChild,
      onCycleColor: handleCycleColor,
      onToggleCollapse: handleToggleCollapse,
      onDeleteBranch: handleDeleteBranch,
    }),
    [handleRename, handleAddChild, handleCycleColor, handleToggleCollapse, handleDeleteBranch]
  );

  const { nodes, edges } = useMemo(
    () => buildFlowFromTree(tree, handlers),
    [tree, handlers]
  );

  const handleNodeDragStop = useCallback((_, draggedNode) => {
    setTree((prev) =>
      prev.map((n) =>
        n.id === draggedNode.id ? { ...n, customPos: draggedNode.position } : n
      )
    );
    markUnsaved();
  }, []);

  const handleAutoLayout = () => {
    setTree((prev) => prev.map((n) => ({ ...n, customPos: undefined })));
    setTimeout(() => fitView({ padding: 0.2, duration: 250 }), 60);
    markUnsaved();
  };

  const performSave = useCallback(
    async (silent = false) => {
      if (!title.trim()) {
        if (!silent && onToast) onToast('Vui lòng nhập tiêu đề sơ đồ tư duy.', 'error');
        return;
      }
      setSaveState('saving');
      try {
        const serialized = JSON.stringify({ tree });
        const saved = await saveBrainstormRecord({
          id: noteId,
          subject: subjectId,
          type: 'mindmap',
          topic: topic.trim() || 'Sơ đồ tư duy',
          title: title.trim(),
          data_serialized: serialized,
          meta_label: `${tree.length} nhánh`,
          is_pinned: isPinned,
        });
        setNoteId(saved.id);
        setSaveState('saved');
        if (!silent && onToast) {
          onToast(`Đã lưu sơ đồ tư duy (${formatBytes(saved.sizeBytes)})!`, 'success');
        }
        if (onSaved) onSaved(saved.id);
      } catch (err) {
        setSaveState('unsaved');
        if (onToast) onToast(err?.message || 'Lỗi khi lưu sơ đồ tư duy.', 'error');
      }
    },
    [noteId, subjectId, topic, title, tree, isPinned, onToast, onSaved]
  );

  // Auto-save debounced 2.2s khi đã có thay đổi
  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    if (saveState !== 'unsaved' || !title.trim()) return;
    const timer = setTimeout(() => {
      performSave(true);
    }, 2200);
    return () => clearTimeout(timer);
  }, [tree, title, topic, isPinned, saveState, performSave]);

  const handleDelete = async () => {
    if (!noteId) {
      onClose();
      return;
    }
    if (!window.confirm(`Xóa sơ đồ tư duy "${title}"?`)) return;
    try {
      await deleteBrainstormRecord(noteId);
      if (onToast) onToast('Đã xóa sơ đồ tư duy.');
      onClose();
    } catch (err) {
      if (onToast) onToast(err?.message || 'Không thể xóa.', 'error');
    }
  };

  const handleApplyOutline = () => {
    const nextTree = parseOutlineTextToTree(title, outlineDraft);
    setTree(nextTree);
    setOutlineModal(false);
    setSaveState('unsaved');
    setTimeout(() => fitView({ padding: 0.22, duration: 300 }), 80);
  };

  const liveBytes = measureUtf8Bytes({ tree });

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
              markUnsaved();
            }}
            placeholder="Tên sơ đồ tư duy..."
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
              title="Xóa sơ đồ"
            >
              🗑️
            </button>
          )}
        </div>
      </div>

      {/* Thanh công cụ hỗ trợ nhanh cho Mind Map */}
      <div className="mindmap-subbar no-select">
        <button
          type="button"
          className="tb-btn"
          onClick={() => handleAddChild('root', 0)}
        >
          ➕ Thêm nhánh chính
        </button>
        <button type="button" className="tb-btn" onClick={handleAutoLayout}>
          ✨ Căn đều nhánh
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={() => fitView({ padding: 0.2, duration: 250 })}
        >
          🎯 Vừa khung hình
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={() => setOutlineModal(true)}
        >
          ⚡ Nhập nhanh từ dàn ý
        </button>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-3)', marginLeft: 'auto' }}>
          💡 Mẹo: Chạm đúp hoặc bấm ✏️ trên nhánh để sửa chữ · Kéo để di chuyển
        </span>
      </div>

      <div className="mindmap-canvas-wrap">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          onNodeDragStop={handleNodeDragStop}
          fitView
          fitViewOptions={{ padding: 0.22 }}
          minZoom={0.25}
          maxZoom={2}
          panOnScroll
          zoomOnPinch
        >
          <Background color="#cbd5e1" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* Modal nhập nhanh từ dàn ý */}
      {outlineModal && (
        <div className="modal-backdrop" onClick={() => setOutlineModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">
              <span>⚡ Dựng sơ đồ tư duy nhanh từ dàn ý</span>
              <button
                type="button"
                className="icon-action-btn"
                onClick={() => setOutlineModal(false)}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-2)', marginBottom: 10 }}>
              Mỗi dòng là 1 nhánh. Lùi đầu dòng 2 dấu cách để tạo nhánh con cấp tiếp theo:
            </p>
            <textarea
              className="essay-input"
              rows={8}
              style={{ resize: 'vertical', minHeight: 170, fontFamily: 'monospace' }}
              value={outlineDraft}
              onChange={(e) => setOutlineDraft(e.target.value)}
            />
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginTop: 12 }}
              onClick={handleApplyOutline}
            >
              🌿 Tạo cây Sơ đồ tư duy
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MindMapEditor(props) {
  return (
    <ReactFlowProvider>
      <MindMapInner {...props} />
    </ReactFlowProvider>
  );
}
