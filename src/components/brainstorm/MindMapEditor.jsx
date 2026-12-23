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

const NODE_GAP_Y = 24;
const RANK_GAP_X = 68;
const MAX_NODE_WIDTH = 280;

/**
 * Ước lượng chiều rộng & chiều cao thực tế của 1 node dựa trên độ dài chữ,
 * số dòng và cụm nút hành động (dùng làm fallback trước khi React Flow đo DOM).
 */
function estimateNodeSize(node) {
  const label = String(node.label || '').trim();
  const isRoot = !node.parentId;
  const minWidth = isRoot ? 200 : 170;
  // ~8.5px mỗi ký tự đậm 0.94rem + 28px padding ngang
  const rawWidth = Math.max(minWidth, Math.min(MAX_NODE_WIDTH, label.length * 8.6 + 38));
  const innerWidth = Math.max(120, rawWidth - 32);
  const charsPerLine = Math.max(14, Math.floor(innerWidth / 8.8));

  const lines = label
    ? label
        .split('\n')
        .reduce((sum, seg) => sum + Math.max(1, Math.ceil(seg.length / charsPerLine)), 0)
    : 1;

  // padding (20) + border (5) + action bar (46) + buffer (12) = 83px
  const height = Math.max(96, 83 + lines * 22);
  return { width: Math.round(rawWidth), height: Math.round(height) };
}

/**
 * Tính toán tọa độ cây phân cấp từ trái sang phải theo chiều cao đệ quy thực tế
 * của từng nhánh (subtreeHeight + NODE_GAP_Y), chống chồng lấn tuyệt đối.
 */
function buildFlowFromTree(tree, handlers, measuredDims = {}, dragPositions = {}) {
  const byParent = new Map();
  tree.forEach((n) => {
    const pid = n.parentId || '__ROOT__';
    if (!byParent.has(pid)) byParent.set(pid, []);
    byParent.get(pid).push(n);
  });

  const roots = byParent.get('__ROOT__') || (tree[0] ? [tree[0]] : []);
  const visibleNodes = [];
  const visibleEdges = [];

  const sizeCache = new Map();
  const depthMaxWidth = new Map();
  const subtreeHeightMap = new Map();

  function getNodeSize(node) {
    if (sizeCache.has(node.id)) return sizeCache.get(node.id);
    const est = estimateNodeSize(node);
    const measured = measuredDims[node.id];
    const width =
      measured?.width && measured.width >= 120
        ? Math.min(MAX_NODE_WIDTH + 16, Math.ceil(measured.width))
        : est.width;
    const height =
      measured?.height && measured.height >= 72
        ? Math.ceil(measured.height)
        : est.height;
    const res = { width, height };
    sizeCache.set(node.id, res);
    return res;
  }

  function countDescendants(nodeId) {
    const kids = byParent.get(nodeId) || [];
    let total = kids.length;
    kids.forEach((k) => {
      total += countDescendants(k.id);
    });
    return total;
  }

  // Pass 1: đo chiều cao đệ quy từng nhánh và chiều rộng tối đa của mỗi cột (depth)
  function measureSubtree(node, depth) {
    const { width, height } = getNodeSize(node);
    depthMaxWidth.set(depth, Math.max(depthMaxWidth.get(depth) || 0, width));

    const kids = byParent.get(node.id) || [];
    if (node.collapsed || kids.length === 0) {
      subtreeHeightMap.set(node.id, height);
      return height;
    }

    let childrenTotalH = 0;
    kids.forEach((child, idx) => {
      childrenTotalH += measureSubtree(child, depth + 1);
      if (idx > 0) childrenTotalH += NODE_GAP_Y;
    });

    const totalH = Math.max(height, childrenTotalH);
    subtreeHeightMap.set(node.id, totalH);
    return totalH;
  }

  roots.forEach((r) => measureSubtree(r, 0));

  // Tính tọa độ X cho từng cấp depth dựa theo chiều rộng thực tế cột trước + RANK_GAP_X
  const colX = new Map();
  const maxDepth = depthMaxWidth.size > 0 ? Math.max(...depthMaxWidth.keys()) : 0;
  let runningX = 0;
  for (let d = 0; d <= maxDepth; d += 1) {
    colX.set(d, runningX);
    runningX += (depthMaxWidth.get(d) || 220) + RANK_GAP_X;
  }

  // Pass 2: gán tọa độ (x, y) chính xác, căn giữa nút cha theo tâm nhóm con
  function assignPositions(node, depth, topY) {
    const kids = byParent.get(node.id) || [];
    const hiddenCount = node.collapsed ? countDescendants(node.id) : 0;
    const { height: ownH } = getNodeSize(node);
    const subH = subtreeHeightMap.get(node.id) || ownH;

    let nodeY;
    if (node.collapsed || kids.length === 0) {
      nodeY = topY + (subH - ownH) / 2;
    } else {
      let childrenTotalH = 0;
      kids.forEach((child, idx) => {
        childrenTotalH += subtreeHeightMap.get(child.id) || getNodeSize(child).height;
        if (idx > 0) childrenTotalH += NODE_GAP_Y;
      });

      let cursorY = topY + (subH - childrenTotalH) / 2;
      const childCenters = [];

      kids.forEach((child) => {
        const childSubH = subtreeHeightMap.get(child.id) || getNodeSize(child).height;
        const childCenterY = assignPositions(child, depth + 1, cursorY);
        childCenters.push(childCenterY);
        cursorY += childSubH + NODE_GAP_Y;

        const cPalette = BRANCH_COLORS[(child.colorIdx || 0) % BRANCH_COLORS.length];
        visibleEdges.push({
          id: `e_${node.id}_${child.id}`,
          source: node.id,
          target: child.id,
          type: 'default',
          style: { stroke: cPalette.border, strokeWidth: 2.4 },
        });
      });

      const midCenter = (childCenters[0] + childCenters[childCenters.length - 1]) / 2;
      nodeY = Math.max(topY, midCenter - ownH / 2);
    }

    const position =
      dragPositions[node.id] || node.customPos || { x: colX.get(depth) || 0, y: Math.round(nodeY) };
    visibleNodes.push({
      id: node.id,
      type: 'mindNode',
      draggable: true,
      position,
      data: {
        ...node,
        isRoot: !node.parentId,
        isSelected: handlers.selectedNodeId === node.id,
        hasChildren: kids.length > 0,
        hiddenCount,
        ...handlers,
      },
    });

    return position.y + ownH / 2;
  }

  let rootCursorY = 0;
  roots.forEach((r) => {
    assignPositions(r, 0, rootCursorY);
    rootCursorY += (subtreeHeightMap.get(r.id) || getNodeSize(r).height) + NODE_GAP_Y * 2;
  });

  // Pass 3: chống xung đột cục bộ theo trục Y — giữ nguyên vị trí của root & các node đã kéo tay (customPos),
  // chỉ đẩy các node auto-layout bị giao nhau theo cả trục X và Y đủ khoảng đệm NODE_GAP_Y.
  const pinnedIds = new Set(
    tree.filter((n) => Boolean(n.customPos) || Boolean(dragPositions[n.id])).map((n) => n.id)
  );
  const byY = [...visibleNodes].sort((a, b) => a.position.y - b.position.y);
  for (let i = 0; i < byY.length; i += 1) {
    const upper = byY[i];
    const upperSize = getNodeSize(upper.data);
    for (let j = i + 1; j < byY.length; j += 1) {
      const lower = byY[j];
      const lowerSize = getNodeSize(lower.data);
      const xOverlap =
        upper.position.x < lower.position.x + lowerSize.width + 18 &&
        lower.position.x < upper.position.x + upperSize.width + 18;
      if (!xOverlap) continue;

      const minLowerY = upper.position.y + upperSize.height + NODE_GAP_Y;
      if (lower.position.y < minLowerY) {
        const upperPinned = pinnedIds.has(upper.id);
        const lowerPinned = pinnedIds.has(lower.id);
        if (!lowerPinned) {
          lower.position = { x: lower.position.x, y: Math.round(minLowerY) };
        } else if (!upperPinned) {
          const maxUpperY = lower.position.y - upperSize.height - NODE_GAP_Y;
          upper.position = { x: upper.position.x, y: Math.round(maxUpperY) };
        }
      }
    }
  }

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
      className={`mm-node ${data.isRoot ? 'is-root' : ''} ${data.isSelected ? 'is-selected' : ''}`}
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

const MAX_HISTORY = 40;

function cloneTree(tree) {
  return tree.map((n) => ({
    ...n,
    customPos: n.customPos ? { ...n.customPos } : undefined,
  }));
}

/**
 * Xuất cây sơ đồ tư duy thành văn bản dàn ý thụt đầu dòng (Unicode NFC).
 */
function serializeTreeToOutlineText(tree) {
  const byParent = new Map();
  tree.forEach((n) => {
    const pid = n.parentId || '__ROOT__';
    if (!byParent.has(pid)) byParent.set(pid, []);
    byParent.get(pid).push(n);
  });

  const roots = byParent.get('__ROOT__') || (tree[0] ? [tree[0]] : []);
  const lines = [];

  function walk(node, depth) {
    const label = String(node.label || '').normalize('NFC').trim();
    if (depth === 0) {
      lines.push(label);
    } else {
      const indent = '  '.repeat(depth - 1);
      lines.push(`${indent}- ${label}`);
    }
    const kids = byParent.get(node.id) || [];
    kids.forEach((k) => walk(k, depth + 1));
  }

  roots.forEach((r) => walk(r, 0));
  return lines.join('\n').normalize('NFC');
}

function collectSubtreeIds(tree, rootId) {
  const ids = new Set([rootId]);
  let added = true;
  while (added) {
    added = false;
    tree.forEach((n) => {
      if (n.parentId && ids.has(n.parentId) && !ids.has(n.id)) {
        ids.add(n.id);
        added = true;
      }
    });
  }
  return ids;
}

function MindMapInner({
  subjectId,
  initialNote,
  onClose,
  onSaved,
  onToast,
}) {
  const { fitView } = useReactFlow();
  const [noteId, setNoteId] = useState(initialNote?.id || null);
  const [initialSnapshot] = useState(() => ({
    tree: parseInitialTree(initialNote?.data_serialized, initialNote?.title),
    title: initialNote?.title || 'Sơ đồ tư duy mới',
    topic: initialNote?.topic || '',
  }));
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState(() => ({
    tree: cloneTree(initialSnapshot.tree),
    title: initialSnapshot.title,
    topic: initialSnapshot.topic,
  }));
  const [history, setHistory] = useState(() => ({
    past: [],
    present: {
      tree: cloneTree(initialSnapshot.tree),
      title: initialSnapshot.title,
      topic: initialSnapshot.topic,
    },
    future: [],
  }));
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [measuredDims, setMeasuredDims] = useState({});
  const [dragPositions, setDragPositions] = useState({});
  const [isPinned, setIsPinned] = useState(Boolean(initialNote?.is_pinned));
  const [fullscreen, setFullscreen] = useState(false);
  const [saveState, setSaveState] = useState(initialNote?.id ? 'saved' : 'unsaved');
  const [infographicOpen, setInfographicOpen] = useState(false);
  const [infographicZoomed, setInfographicZoomed] = useState(false);
  const [outlineModal, setOutlineModal] = useState(false);
  const infographicUrl = (initialNote?.infographicUrl || '').trim();
  const [outlineDraft, setOutlineDraft] = useState(
    '- Ý chính 1\n  - Chi tiết 1.1\n  - Chi tiết 1.2\n- Ý chính 2\n  - Chi tiết 2.1'
  );

  const { tree, title, topic } = history.present;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  const selectedNode = useMemo(
    () => (selectedNodeId ? tree.find((n) => n.id === selectedNodeId) || null : null),
    [selectedNodeId, tree]
  );
  const canColorSelected = Boolean(selectedNode && selectedNode.parentId !== null);

  const firstMountRef = useRef(true);
  const lastCoalesceRef = useRef({ key: null, ts: 0 });

  const markUnsaved = () => setSaveState('unsaved');

  const commitPresent = useCallback((updater, coalesceKey = null) => {
    const now = Date.now();
    const shouldCoalesce =
      Boolean(coalesceKey) &&
      lastCoalesceRef.current.key === coalesceKey &&
      now - lastCoalesceRef.current.ts < 1200;

    setHistory((prev) => {
      const next = updater(prev.present);
      if (!next || next === prev.present) return prev;
      if (shouldCoalesce) {
        return {
          ...prev,
          present: next,
          future: [],
        };
      }
      const snapshot = {
        tree: cloneTree(prev.present.tree),
        title: prev.present.title,
        topic: prev.present.topic,
      };
      const nextPast =
        prev.past.length >= MAX_HISTORY
          ? [...prev.past.slice(prev.past.length - MAX_HISTORY + 1), snapshot]
          : [...prev.past, snapshot];
      return {
        past: nextPast,
        present: next,
        future: [],
      };
    });

    lastCoalesceRef.current = { key: coalesceKey, ts: now };
    setSaveState('unsaved');
  }, []);

  const handleUndo = useCallback(() => {
    lastCoalesceRef.current = { key: null, ts: 0 };
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      const currentSnap = {
        tree: cloneTree(prev.present.tree),
        title: prev.present.title,
        topic: prev.present.topic,
      };
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [currentSnap, ...prev.future].slice(0, MAX_HISTORY),
      };
    });
    setSaveState('unsaved');
  }, []);

  const handleRedo = useCallback(() => {
    lastCoalesceRef.current = { key: null, ts: 0 };
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      const currentSnap = {
        tree: cloneTree(prev.present.tree),
        title: prev.present.title,
        topic: prev.present.topic,
      };
      return {
        past: [...prev.past, currentSnap].slice(-MAX_HISTORY),
        present: next,
        future: prev.future.slice(1),
      };
    });
    setSaveState('unsaved');
  }, []);

  // Phím tắt Ctrl+Z / Cmd+Z (Undo) và Ctrl+Y / Cmd+Shift+Z (Redo), bỏ qua khi đang gõ input/textarea
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleRename = useCallback(
    (id, newLabel) => {
      commitPresent((cur) => ({
        ...cur,
        tree: cur.tree.map((n) => (n.id === id ? { ...n, label: newLabel } : n)),
      }));
    },
    [commitPresent]
  );

  const handleAddChild = useCallback(
    (parentId, parentColorIdx = 0) => {
      const newId = `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      commitPresent((cur) => {
        const siblingCount = cur.tree.filter((x) => x.parentId === parentId).length;
        const colorIdx =
          parentId === 'root'
            ? (siblingCount + 1) % BRANCH_COLORS.length
            : parentColorIdx;
        return {
          ...cur,
          tree: [
            ...cur.tree.map((n) => (n.id === parentId ? { ...n, collapsed: false } : n)),
            {
              id: newId,
              parentId,
              label: 'Nhánh mới',
              colorIdx,
              collapsed: false,
            },
          ],
        };
      });
    },
    [commitPresent]
  );

  const handleCycleColor = useCallback(
    (id) => {
      commitPresent((cur) => ({
        ...cur,
        tree: cur.tree.map((n) =>
          n.id === id ? { ...n, colorIdx: ((n.colorIdx || 0) + 1) % BRANCH_COLORS.length } : n
        ),
      }));
    },
    [commitPresent]
  );

  const handleToggleCollapse = useCallback(
    (id) => {
      commitPresent((cur) => ({
        ...cur,
        tree: cur.tree.map((n) => (n.id === id ? { ...n, collapsed: !n.collapsed } : n)),
      }));
    },
    [commitPresent]
  );

  const handleDeleteBranch = useCallback(
    (targetId) => {
      commitPresent((cur) => {
        const toRemove = new Set([targetId]);
        let added = true;
        while (added) {
          added = false;
          cur.tree.forEach((n) => {
            if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
              toRemove.add(n.id);
              added = true;
            }
          });
        }
        return {
          ...cur,
          tree: cur.tree.filter((n) => !toRemove.has(n.id)),
        };
      });
    },
    [commitPresent]
  );

  const handleSetBranchColor = useCallback(
    (targetId, colorIdx) => {
      commitPresent((cur) => {
        const affected = collectSubtreeIds(cur.tree, targetId);
        return {
          ...cur,
          tree: cur.tree.map((n) => (affected.has(n.id) ? { ...n, colorIdx } : n)),
        };
      });
    },
    [commitPresent]
  );

  const handleExpandAll = () => {
    commitPresent((cur) => ({
      ...cur,
      tree: cur.tree.map((n) => ({ ...n, collapsed: false })),
    }));
    setTimeout(() => fitView({ padding: 0.18, duration: 250 }), 60);
  };

  const handleCollapseBranches = () => {
    commitPresent((cur) => {
      const parentSet = new Set(cur.tree.map((n) => n.parentId).filter(Boolean));
      const byId = new Map(cur.tree.map((n) => [n.id, n]));
      const getDepth = (node) => {
        let d = 0;
        let curNode = node;
        while (curNode?.parentId && d < 20) {
          d += 1;
          curNode = byId.get(curNode.parentId);
        }
        return d;
      };
      return {
        ...cur,
        tree: cur.tree.map((n) => {
          const depth = getDepth(n);
          const hasKids = parentSet.has(n.id);
          return {
            ...n,
            collapsed: depth >= 2 && hasKids,
          };
        }),
      };
    });
    setTimeout(() => fitView({ padding: 0.22, duration: 250 }), 60);
  };

  const handleRevertToSaved = () => {
    if (saveState === 'unsaved') {
      const ok = window.confirm(
        'Bỏ các thay đổi chưa lưu và khôi phục về bản đã lưu gần nhất?'
      );
      if (!ok) return;
    }
    lastCoalesceRef.current = { key: null, ts: 0 };
    setHistory((prev) => {
      const currentSnap = {
        tree: cloneTree(prev.present.tree),
        title: prev.present.title,
        topic: prev.present.topic,
      };
      const restored = {
        tree: cloneTree(lastSavedSnapshot.tree),
        title: lastSavedSnapshot.title,
        topic: lastSavedSnapshot.topic,
      };
      return {
        past: [...prev.past, currentSnap].slice(-MAX_HISTORY),
        present: restored,
        future: [],
      };
    });
    setSaveState('saved');
    setTimeout(() => fitView({ padding: 0.22, duration: 250 }), 60);
    if (onToast) onToast('↺ Đã khôi phục về bản lưu gần nhất.', 'info');
  };

  const handleCopyOutline = async () => {
    const text = serializeTreeToOutlineText(tree);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      if (onToast) onToast('📋 Đã sao chép dàn ý sơ đồ tư duy (Unicode)!', 'success');
    } catch {
      if (onToast) onToast('Không thể sao chép tự động. Vui lòng thử lại.', 'error');
    }
  };

  const handlers = useMemo(
    () => ({
      selectedNodeId,
      onRename: handleRename,
      onAddChild: handleAddChild,
      onCycleColor: handleCycleColor,
      onToggleCollapse: handleToggleCollapse,
      onDeleteBranch: handleDeleteBranch,
    }),
    [
      selectedNodeId,
      handleRename,
      handleAddChild,
      handleCycleColor,
      handleToggleCollapse,
      handleDeleteBranch,
    ]
  );

  const handleNodesChange = useCallback((changes) => {
    const dimChanges = [];
    const posChanges = [];

    changes.forEach((c) => {
      if (c.type === 'dimensions' && c.dimensions?.height > 0 && c.dimensions?.width > 0) {
        dimChanges.push(c);
      } else if (c.type === 'position') {
        posChanges.push(c);
      }
    });

    if (dimChanges.length > 0) {
      setMeasuredDims((prev) => {
        let changed = false;
        const next = { ...prev };
        dimChanges.forEach((c) => {
          const w = Math.ceil(c.dimensions.width);
          const h = Math.ceil(c.dimensions.height);
          const old = prev[c.id];
          if (!old || Math.abs(old.width - w) > 2 || Math.abs(old.height - h) > 2) {
            next[c.id] = { width: w, height: h };
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }

    if (posChanges.length > 0) {
      setDragPositions((prev) => {
        let changed = false;
        const next = { ...prev };
        posChanges.forEach((c) => {
          if (c.position) {
            next[c.id] = { x: Math.round(c.position.x), y: Math.round(c.position.y) };
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }
  }, []);

  const { nodes, edges } = useMemo(
    () => buildFlowFromTree(tree, handlers, measuredDims, dragPositions),
    [tree, handlers, measuredDims, dragPositions]
  );

  const handleNodeDragStop = useCallback(
    (_, draggedNode) => {
      const finalPos = {
        x: Math.round(draggedNode.position.x),
        y: Math.round(draggedNode.position.y),
      };
      commitPresent((cur) => {
        const target = cur.tree.find((n) => n.id === draggedNode.id);
        if (
          target?.customPos &&
          Math.abs(target.customPos.x - finalPos.x) < 1 &&
          Math.abs(target.customPos.y - finalPos.y) < 1
        ) {
          return cur;
        }
        return {
          ...cur,
          tree: cur.tree.map((n) =>
            n.id === draggedNode.id ? { ...n, customPos: finalPos } : n
          ),
        };
      });
      setDragPositions((prev) => {
        if (!prev[draggedNode.id]) return prev;
        const next = { ...prev };
        delete next[draggedNode.id];
        return next;
      });
    },
    [commitPresent]
  );

  const handleAutoLayout = () => {
    setDragPositions({});
    commitPresent((cur) => ({
      ...cur,
      tree: cur.tree.map((n) => ({ ...n, customPos: undefined })),
    }));
    setTimeout(() => fitView({ padding: 0.2, duration: 250 }), 60);
  };

  // Đóng Lightbox Infographic bằng phím Escape
  useEffect(() => {
    if (!infographicOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setInfographicOpen(false);
        setInfographicZoomed(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [infographicOpen]);

  const infographicDownloadName = useMemo(() => {
    try {
      const last = infographicUrl.split('/').pop()?.split('?')[0];
      return last && last.includes('.') ? last : 'infographic-mindmap.jpg';
    } catch {
      return 'infographic-mindmap.jpg';
    }
  }, [infographicUrl]);

  const handlePrintInfographic = useCallback(() => {
    if (!infographicUrl) return;
    const win = window.open('', '_blank', 'width=1100,height=760');
    if (!win) {
      window.print();
      return;
    }
    const safeTitle = String(title || 'Infographic tổng quan').replace(/[<>&"]/g, '');
    win.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title>` +
        `<style>@page{size:landscape;margin:8mm;}body{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;background:#fff;}` +
        `img{max-width:100%;max-height:92vh;object-fit:contain;}p{margin:8px 0 0;font-size:13px;color:#334155;}</style>` +
        `</head><body><img src="${infographicUrl}" alt="${safeTitle}" onload="window.focus();window.print();" />` +
        `<p>${safeTitle}</p></body></html>`
    );
    win.document.close();
  }, [infographicUrl, title]);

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
          ...(infographicUrl ? { infographicUrl } : {}),
        });
        setNoteId(saved.id);
        setLastSavedSnapshot({
          tree: cloneTree(tree),
          title: title.trim(),
          topic: topic.trim(),
        });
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
    [noteId, subjectId, topic, title, tree, isPinned, infographicUrl, onToast, onSaved]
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
    commitPresent((cur) => ({ ...cur, tree: nextTree }));
    setOutlineModal(false);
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
              const val = e.target.value;
              commitPresent((cur) => ({ ...cur, title: val }), 'title');
            }}
            placeholder="Tên sơ đồ tư duy..."
          />
          <input
            type="text"
            className="bs-topic-input"
            value={topic}
            onChange={(e) => {
              const val = e.target.value;
              commitPresent((cur) => ({ ...cur, topic: val }), 'topic');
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
        {infographicUrl && (
          <button
            type="button"
            className="tb-btn mm-infographic-btn"
            onClick={() => {
              setInfographicZoomed(false);
              setInfographicOpen(true);
            }}
            title="Xem hình Infographic tổng quan toàn màn hình"
          >
            🖼️ Infographic tổng quan
          </button>
        )}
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
          onClick={handleUndo}
          disabled={!canUndo}
          title="Hoàn tác (Ctrl+Z / Cmd+Z)"
        >
          ↶ Hoàn tác
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={handleRedo}
          disabled={!canRedo}
          title="Làm lại (Ctrl+Y / Cmd+Shift+Z)"
        >
          ↷ Làm lại
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={handleExpandAll}
          title="Mở rộng toàn bộ các nhánh con"
        >
          📂 Mở hết
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={handleCollapseBranches}
          title="Thu gọn các nhánh chi tiết (giữ mở gốc, cấp 1 và cấp 2)"
        >
          📁 Thu gọn
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={handleCopyOutline}
          title="Sao chép sơ đồ thành dàn ý văn bản thụt đầu dòng"
        >
          📋 Sao chép dàn ý
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={handleRevertToSaved}
          disabled={saveState === 'saved'}
          title="Bỏ thay đổi chưa lưu và tải lại bản đã lưu gần nhất"
        >
          ↺ Tải lại bản lưu
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={() => setOutlineModal(true)}
        >
          ⚡ Nhập nhanh từ dàn ý
        </button>

        {canColorSelected && (
          <div className="mm-color-picker-strip" title="Đổi màu nhanh cho nhánh đang chọn và các nhánh con">
            <span className="mm-color-picker-label">🎨 Màu nhánh:</span>
            {BRANCH_COLORS.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                className={`mm-color-swatch ${selectedNode.colorIdx === idx ? 'active' : ''}`}
                style={{ backgroundColor: c.border }}
                onClick={() => handleSetBranchColor(selectedNode.id, idx)}
                title={`Đổi sang màu ${c.name}`}
                aria-label={`Màu ${c.name}`}
              />
            ))}
          </div>
        )}

        <span className="mm-subbar-tip">
          💡 Chạm nhánh để đổi màu · Chạm đúp hoặc bấm ✏️ để sửa chữ
        </span>
      </div>

      <div className="mindmap-canvas-wrap">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          onNodesChange={handleNodesChange}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          onPaneClick={() => setSelectedNodeId(null)}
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

      {/* Lightbox xem Infographic tổng quan toàn màn hình */}
      {infographicOpen && infographicUrl && (
        <div
          className="mm-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Infographic tổng quan: ${title}`}
          onClick={() => {
            setInfographicOpen(false);
            setInfographicZoomed(false);
          }}
        >
          <div className="mm-lightbox-topbar" onClick={(e) => e.stopPropagation()}>
            <div className="mm-lightbox-title">🖼️ {title}</div>
            <div className="mm-lightbox-actions">
              <button
                type="button"
                className="mm-lightbox-btn"
                onClick={() => setInfographicZoomed((z) => !z)}
                title={infographicZoomed ? 'Thu nhỏ về 100%' : 'Phóng to 160%'}
              >
                {infographicZoomed ? '➖ Thu nhỏ (100%)' : '➕ Phóng to (160%)'}
              </button>
              <a
                href={infographicUrl}
                download={infographicDownloadName}
                className="mm-lightbox-btn"
                title="Tải ảnh chất lượng cao"
              >
                ⬇️ Tải ảnh
              </a>
              <button
                type="button"
                className="mm-lightbox-btn"
                onClick={handlePrintInfographic}
                title="In Infographic khổ ngang"
              >
                🖨️ In khổ ngang
              </button>
              <button
                type="button"
                className="mm-lightbox-btn close"
                onClick={() => {
                  setInfographicOpen(false);
                  setInfographicZoomed(false);
                }}
                title="Đóng (Esc)"
              >
                ✕ Đóng
              </button>
            </div>
          </div>
          <div className="mm-lightbox-body" onClick={(e) => e.stopPropagation()}>
            <img
              src={infographicUrl}
              alt={`Infographic tổng quan: ${title}`}
              className={`mm-lightbox-img ${infographicZoomed ? 'zoomed' : ''}`}
              onClick={() => setInfographicZoomed((z) => !z)}
              title={infographicZoomed ? 'Bấm để thu nhỏ' : 'Bấm để phóng to 160%'}
            />
          </div>
        </div>
      )}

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
