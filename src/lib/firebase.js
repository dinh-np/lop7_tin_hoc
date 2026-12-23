// Firebase Firestore client — Offline-First với IndexedDB persistent cache
// Đọc cấu hình từ biến môi trường VITE_FIREBASE_*
// Hỗ trợ multi-tab (Safari/iPadOS) qua persistentMultipleTabManager

import { initializeApp, getApps } from 'firebase/app';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  addDoc,
  setDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  doc,
  getDoc,
  getDocFromServer
} from 'firebase/firestore';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';

const FIREBASE_API_KEY       = import.meta.env.VITE_FIREBASE_API_KEY;
const FIREBASE_AUTH_DOMAIN   = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
const FIREBASE_PROJECT_ID    = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const FIREBASE_STORAGE_BUCKET= import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;
const FIREBASE_MESSAGING_ID  = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID;
const FIREBASE_APP_ID        = import.meta.env.VITE_FIREBASE_APP_ID;

// Kiểm tra xem Firebase có được cấu hình đầy đủ chưa
export const isFirebaseConfigured =
  !!FIREBASE_API_KEY &&
  FIREBASE_API_KEY !== 'YOUR_FIREBASE_API_KEY' &&
  !!FIREBASE_PROJECT_ID &&
  FIREBASE_PROJECT_ID !== 'YOUR_FIREBASE_PROJECT_ID';

// Khởi tạo Firebase app singleton
let _db = null;

function getDb() {
  if (!isFirebaseConfigured) return null;
  if (_db) return _db;

  try {
    const firebaseConfig = {
      apiKey: FIREBASE_API_KEY,
      authDomain: FIREBASE_AUTH_DOMAIN,
      projectId: FIREBASE_PROJECT_ID,
      storageBucket: FIREBASE_STORAGE_BUCKET,
      messagingSenderId: FIREBASE_MESSAGING_ID,
      appId: FIREBASE_APP_ID,
    };

    // Tránh khởi tạo lại nếu đã có app (Hot Module Replacement trong dev)
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

    // Khởi tạo Firestore với IndexedDB persistent cache
    // persistentMultipleTabManager: tránh lỗi failed-precondition trên Safari/iPadOS khi mở nhiều tab
    _db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });

    console.log('[Firebase] Firestore initialized with IndexedDB persistent cache ✓');
    return _db;
  } catch (err) {
    console.error('[Firebase] Init failed:', err);
    return null;
  }
}

// ─── SUBMISSIONS (thay thế sessions) ────────────────────────────────────────

/**
 * Lưu kết quả bài thi vào Firestore collection 'submissions'.
 * Khi offline → Firestore ghi vào IndexedDB, tự sync khi có mạng.
 * @param {Object} data
 */
export async function saveSubmission(data) {
  const db = getDb();
  if (!db) {
    console.log('[Firebase] Not configured – submission saved locally only');
    return null;
  }

  try {
    const docRef = await addDoc(collection(db, 'submissions'), {
      test_id: data.testId || null,
      subject: data.subject,
      mode: data.mode,
      score: data.score,
      correct_count: data.correctCount,
      wrong_count: data.wrongCount,
      time_spent_seconds: data.durationSeconds,
      submitted_at: serverTimestamp(),
    });
    console.log('[Firebase] Submission saved ✓', docRef.id);
    return docRef.id;
  } catch (err) {
    // Lỗi network khi offline: Firestore SDK tự queue, KHÔNG throw
    console.error('[Firebase] saveSubmission error:', err);
    return null;
  }
}

/**
 * Lưu các câu trả lời sai vào collection 'wrong_answers'.
 * @param {string} submissionId
 * @param {Array}  wrongItems
 */
export async function saveWrongAnswers(submissionId, wrongItems) {
  const db = getDb();
  if (!db || !wrongItems?.length) return;

  try {
    const promises = wrongItems.map((item) =>
      addDoc(collection(db, 'wrong_answers'), {
        submission_id: submissionId,
        test_id: item.testId || item.question?.examId || null,
        question_id: item.question.id,
        question_type: item.question.type || 'multiple_choice',
        question_text: item.question.question ?? item.question.context ?? item.question.passage ?? '',
        question_topic: item.question.topic ?? null,
        student_answer: item.studentAnswer ?? null,
        correct_answer:
          item.question.answer ??
          (Array.isArray(item.question.items)
            ? Object.fromEntries(item.question.items.map((it, i) => [it.key || 'abcdef'[i], it.answer]))
            : null),
        explanation: item.question.explanation || '',
        error_reason_type: null,
        ai_diagnostic: null,
        submitted_at: serverTimestamp(),
      })
    );
    await Promise.all(promises);
    console.log('[Firebase] Wrong answers saved ✓', wrongItems.length);
  } catch (err) {
    console.error('[Firebase] saveWrongAnswers error:', err);
  }
}

/**
 * Lấy danh sách bài nộp gần đây (dành cho phụ huynh giám sát).
 * @param {number} limitCount
 */
export async function fetchSubmissions(limitCount = 20) {
  const db = getDb();
  if (!db) return [];

  try {
    const q = query(
      collection(db, 'submissions'),
      orderBy('submitted_at', 'desc'),
      limit(limitCount)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (err) {
    console.error('[Firebase] fetchSubmissions error:', err);
    return [];
  }
}

/**
 * Kiểm tra trạng thái kết nối Firebase.
 */
export async function checkFirebaseStatus() {
  if (!isFirebaseConfigured) return { connected: false, reason: 'not_configured' };
  const db = getDb();
  if (!db) return { connected: false, reason: 'client_init_failed' };
  try {
    // Thử đọc 1 doc để xác nhận kết nối
    const q = query(collection(db, 'submissions'), limit(1));
    await getDocs(q);
    return { connected: true };
  } catch (err) {
    return { connected: false, reason: err.message };
  }
}

/**
 * Tải đề thi mới nhất từ Firestore (ưu tiên getDocFromServer, fallback IndexedDB)
 */
export async function fetchSubjectDataFromFirestore(testId) {
  const db = getDb();
  if (!db) return null;

  try {
    const docRef = doc(db, 'tests', testId);
    let snapshot;
    try {
      // Ưu tiên đọc từ server (bỏ qua cache)
      snapshot = await getDocFromServer(docRef);
      console.log('[Firebase] Fetched from SERVER:', testId);
    } catch (e) {
      // Offline fallback: đọc từ IndexedDB cache
      console.warn('[Firebase] Server fetch failed, fallback to cache:', e.message);
      snapshot = await getDoc(docRef);
    }

    if (snapshot.exists()) {
      const data = snapshot.data();
      if (data.questions && Array.isArray(data.questions) && data.questions.length > 0) {
        return data.questions;
      }
    }
  } catch (err) {
    console.error('[Firebase] Error fetching subject data:', err);
  }
  return null;
}

// ─── STORAGE HELPER (Tầng 1 cho hình ảnh Bài giảng) ─────────────────────────

/**
 * Tải Blob ảnh đã nén lên Firebase Storage và trả về downloadURL.
 * Có kiểm tra isFirebaseConfigured và try/catch theo quy tắc dự án.
 */
export async function uploadImageBlobToStorage(path, blob, contentType = 'image/webp') {
  if (!isFirebaseConfigured) return null;
  const db = getDb();
  if (!db || getApps().length === 0) return null;

  try {
    const storage = getStorage(getApps()[0]);
    const fileRef = storageRef(storage, path);
    await uploadBytes(fileRef, blob, { contentType });
    return await getDownloadURL(fileRef);
  } catch (err) {
    console.warn('[Firebase Storage] Upload skipped/fallback:', err?.message || err);
    return null;
  }
}

// ─── LESSONS & BRAINSTORMS (Offline-First CRUD + Realtime IndexedDB) ────────

const MAX_SAFE_DOC_BYTES = 850 * 1024; // 850 KB
const LOCAL_LESSONS_KEY = 'local_lessons_v1';
const LOCAL_BRAINSTORMS_KEY = 'local_brainstorms_v1';

function utf8ByteLength(obj) {
  const s = typeof obj === 'string' ? obj : JSON.stringify(obj ?? '');
  return typeof TextEncoder !== 'undefined'
    ? new TextEncoder().encode(s).length
    : unescape(encodeURIComponent(s)).length;
}

function readLocalCollection(storageKey) {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || '[]');
  } catch {
    return [];
  }
}

function writeLocalCollection(storageKey, items) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch (err) {
    console.warn('[LocalFallback] Write failed:', err);
  }
}

function sortRecordsDesc(items) {
  return [...items].sort((a, b) => {
    if (Boolean(b.is_pinned) !== Boolean(a.is_pinned)) {
      return b.is_pinned ? 1 : -1;
    }
    const ta = a.updated_at_ms || a.updated_at?.toMillis?.() || 0;
    const tb = b.updated_at_ms || b.updated_at?.toMillis?.() || 0;
    return tb - ta;
  });
}

function subscribeCollectionRecords(collectionName, localKey, subjectId, onData, onError) {
  if (!isFirebaseConfigured) {
    const all = readLocalCollection(localKey);
    const filtered = subjectId ? all.filter((x) => x.subject === subjectId) : all;
    onData(sortRecordsDesc(filtered));
    return () => {};
  }

  const db = getDb();
  if (!db) {
    onData([]);
    return () => {};
  }

  try {
    const colRef = collection(db, collectionName);
    const q = subjectId ? query(colRef, where('subject', '==', subjectId)) : query(colRef);
    return onSnapshot(
      q,
      { includeMetadataChanges: false },
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        onData(sortRecordsDesc(list));
      },
      (err) => {
        console.error(`[Firebase] onSnapshot ${collectionName} error:`, err);
        if (onError) onError(err);
        const fallback = readLocalCollection(localKey);
        onData(sortRecordsDesc(subjectId ? fallback.filter((x) => x.subject === subjectId) : fallback));
      }
    );
  } catch (err) {
    console.error(`[Firebase] subscribe ${collectionName} failed:`, err);
    if (onError) onError(err);
    return () => {};
  }
}

/**
 * Lắng nghe danh sách Bài giảng (toàn bộ 10 môn nếu subjectId = null, hoặc theo từng môn).
 * Nhờ persistentLocalCache (IndexedDB), dữ liệu trả về tức thì ngay cả khi Offline.
 */
export function subscribeLessons(subjectId, onData, onError) {
  return subscribeCollectionRecords('lessons', LOCAL_LESSONS_KEY, subjectId, onData, onError);
}

/**
 * Tạo mới hoặc cập nhật Bài giảng. Kiểm tra an toàn < 850 KB trước khi lưu.
 */
export async function saveLessonRecord(lesson) {
  const now = Date.now();
  const contentJsonStr =
    typeof lesson.content_json === 'string'
      ? lesson.content_json
      : JSON.stringify(lesson.content_json || { type: 'doc', content: [{ type: 'paragraph' }] });

  const payload = {
    subject: lesson.subject,
    chapter: (lesson.chapter || '').trim() || 'Chuyên đề chung',
    title: (lesson.title || '').trim() || 'Bài giảng chưa đặt tên',
    summary: (lesson.summary || '').trim(),
    content_json: contentJsonStr,
    content_text: (lesson.content_text || '').slice(0, 8000),
    is_pinned: Boolean(lesson.is_pinned),
    updated_at_ms: now,
  };

  const sizeBytes = utf8ByteLength(payload);
  payload.size_bytes = sizeBytes;

  if (sizeBytes > MAX_SAFE_DOC_BYTES) {
    const kb = Math.round(sizeBytes / 1024);
    throw new Error(
      `Dung lượng bài giảng (${kb} KB) vượt ngưỡng an toàn 850 KB của Firestore. Vui lòng giảm bớt ảnh đính kèm hoặc dùng link ảnh URL.`
    );
  }

  if (!isFirebaseConfigured) {
    const all = readLocalCollection(LOCAL_LESSONS_KEY);
    const id = lesson.id || `local_lesson_${now}`;
    const nextItem = { id, ...payload, created_at_ms: lesson.created_at_ms || now };
    const nextList = all.some((x) => x.id === id)
      ? all.map((x) => (x.id === id ? { ...x, ...nextItem } : x))
      : [nextItem, ...all];
    writeLocalCollection(LOCAL_LESSONS_KEY, nextList);
    return { id, sizeBytes };
  }

  const db = getDb();
  if (!db) throw new Error('Không thể khởi tạo kết nối cơ sở dữ liệu.');

  try {
    if (lesson.id) {
      const ref = doc(db, 'lessons', lesson.id);
      await setDoc(ref, { ...payload, updated_at: serverTimestamp() }, { merge: true });
      return { id: lesson.id, sizeBytes };
    }
    const colRef = collection(db, 'lessons');
    const createdRef = await addDoc(colRef, {
      ...payload,
      created_at_ms: now,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    return { id: createdRef.id, sizeBytes };
  } catch (err) {
    console.error('[Firebase] saveLessonRecord error:', err);
    throw new Error(err?.message || 'Không thể lưu bài giảng. Vui lòng thử lại.');
  }
}

/**
 * Xóa một Bài giảng theo ID.
 */
export async function deleteLessonRecord(lessonId) {
  if (!lessonId) return;
  if (!isFirebaseConfigured) {
    const all = readLocalCollection(LOCAL_LESSONS_KEY).filter((x) => x.id !== lessonId);
    writeLocalCollection(LOCAL_LESSONS_KEY, all);
    return;
  }
  const db = getDb();
  if (!db) return;
  try {
    await deleteDoc(doc(db, 'lessons', lessonId));
  } catch (err) {
    console.error('[Firebase] deleteLessonRecord error:', err);
    throw new Error('Không thể xóa bài giảng.');
  }
}

/**
 * Lắng nghe danh sách Ghi chú Động não (toàn bộ 10 môn nếu subjectId = null, hoặc theo từng môn).
 */
export function subscribeBrainstorms(subjectId, onData, onError) {
  return subscribeCollectionRecords('brainstorms', LOCAL_BRAINSTORMS_KEY, subjectId, onData, onError);
}

/**
 * Tạo mới hoặc cập nhật bản ghi Động não (Mind Map / Canvas Excalidraw / Quick Outline).
 * Kiểm tra an toàn size_bytes < 850 KB trước khi lưu Firestore.
 */
export async function saveBrainstormRecord(note) {
  const now = Date.now();
  const dataSerialized =
    typeof note.data_serialized === 'string'
      ? note.data_serialized
      : JSON.stringify(note.data || {});

  const payload = {
    subject: note.subject,
    type: note.type || 'mindmap', // 'mindmap' | 'canvas' | 'outline'
    topic: (note.topic || '').trim() || 'Ghi chú chung',
    title: (note.title || '').trim() || 'Ghi chú chưa đặt tên',
    data_serialized: dataSerialized,
    meta_label: note.meta_label || '',
    is_pinned: Boolean(note.is_pinned),
    updated_at_ms: now,
  };

  if (typeof note.infographicUrl === 'string') {
    payload.infographicUrl = note.infographicUrl.trim();
  }

  const sizeBytes = utf8ByteLength(payload);
  payload.size_bytes = sizeBytes;

  if (sizeBytes > MAX_SAFE_DOC_BYTES) {
    const kb = Math.round(sizeBytes / 1024);
    throw new Error(
      `Dung lượng bảng ghi chú (${kb} KB) vượt giới hạn an toàn 850 KB. Vui lòng xóa bớt ảnh lớn đã dán vào bảng.`
    );
  }

  if (!isFirebaseConfigured) {
    const all = readLocalCollection(LOCAL_BRAINSTORMS_KEY);
    const id = note.id || `local_bs_${now}`;
    const nextItem = { id, ...payload, created_at_ms: note.created_at_ms || now };
    const nextList = all.some((x) => x.id === id)
      ? all.map((x) => (x.id === id ? { ...x, ...nextItem } : x))
      : [nextItem, ...all];
    writeLocalCollection(LOCAL_BRAINSTORMS_KEY, nextList);
    return { id, sizeBytes };
  }

  const db = getDb();
  if (!db) throw new Error('Không thể khởi tạo kết nối cơ sở dữ liệu.');

  try {
    if (note.id) {
      const ref = doc(db, 'brainstorms', note.id);
      await setDoc(ref, { ...payload, updated_at: serverTimestamp() }, { merge: true });
      return { id: note.id, sizeBytes };
    }
    const colRef = collection(db, 'brainstorms');
    const createdRef = await addDoc(colRef, {
      ...payload,
      created_at_ms: now,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    return { id: createdRef.id, sizeBytes };
  } catch (err) {
    console.error('[Firebase] saveBrainstormRecord error:', err);
    throw new Error(err?.message || 'Không thể lưu ghi chú động não.');
  }
}

/**
 * Xóa một bản ghi Động não theo ID.
 */
export async function deleteBrainstormRecord(noteId) {
  if (!noteId) return;
  if (!isFirebaseConfigured) {
    const all = readLocalCollection(LOCAL_BRAINSTORMS_KEY).filter((x) => x.id !== noteId);
    writeLocalCollection(LOCAL_BRAINSTORMS_KEY, all);
    return;
  }
  const db = getDb();
  if (!db) return;
  try {
    await deleteDoc(doc(db, 'brainstorms', noteId));
  } catch (err) {
    console.error('[Firebase] deleteBrainstormRecord error:', err);
    throw new Error('Không thể xóa ghi chú.');
  }
}

