import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import SubjectPicker from './components/SubjectPicker';
import Quiz from './components/Quiz';
import Exam from './components/Exam';
import NguVanExam from './components/NguVanExam';
import ToanExam from './components/ToanExam';
import GdcdExam from './components/GdcdExam';
import Review from './components/Review';
import { getSubject } from './data/subjects';
import {
  getQuestionsForSubject,
  getTermsForSubject,
  syncSubjectData,
} from './data/questionBank';
import { gdcdTestMeta } from './data/gdcdQuestions';
import { toanTestMeta } from './data/toanQuestions';
import { nguVanTestMeta } from './data/nguVanQuestions';
import { subscribeLessons, subscribeBrainstorms } from './lib/firebase';
import { enablePersistentStorage } from './lib/storagePersist';
import './styles/theme.css';

const LessonsHub = lazy(() => import('./components/lessons/LessonsHub'));
const BrainstormHub = lazy(() => import('./components/brainstorm/BrainstormHub'));

function App() {
  const [topTab, setTopTab] = useState('practice'); // practice | lessons | brainstorm
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [lessonSubject, setLessonSubject] = useState(null);
  const [brainstormSubject, setBrainstormSubject] = useState(null);
  const [lessonCounts, setLessonCounts] = useState({});
  const [brainstormCounts, setBrainstormCounts] = useState({});
  const [selectedTerm, setSelectedTerm] = useState('all');
  const [mode, setMode] = useState('practice'); // practice | exam | review
  const [partChoice, setPartChoice] = useState('mcq'); // mcq | tf | essay
  const [installPrompt, setInstallPrompt] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState({ msg: '', type: 'info' });

  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev.msg === msg ? { msg: '', type: 'info' } : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    enablePersistentStorage();
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Lắng nghe tổng số Bài giảng & Ghi chú Động não theo môn (Offline-First từ IndexedDB)
    const unsubLessons = subscribeLessons(null, (items) => {
      const counts = {};
      items.forEach((it) => {
        if (it.subject) counts[it.subject] = (counts[it.subject] || 0) + 1;
      });
      setLessonCounts(counts);
    });
    const unsubBrainstorms = subscribeBrainstorms(null, (items) => {
      const counts = {};
      items.forEach((it) => {
        if (it.subject) counts[it.subject] = (counts[it.subject] || 0) + 1;
      });
      setBrainstormCounts(counts);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      unsubLessons();
      unsubBrainstorms();
    };
  }, []);

  // Tự động đồng bộ khi mở môn học
  useEffect(() => {
    if (selectedSubject) {
      setSyncing(true);
      syncSubjectData(selectedSubject).then((success) => {
        setSyncing(false);
        if (success) {
          setRefreshKey((k) => k + 1);
        }
      });
    }
  }, [selectedSubject]);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  const handleSelectSubject = (subjectId) => {
    const terms = getTermsForSubject(subjectId);
    setSelectedSubject(subjectId);
    setSelectedTerm(terms.length > 0 ? terms[terms.length - 1].id : 'all');
    setMode('practice');
    setPartChoice('mcq');
  };

  const handleBack = () => {
    if (topTab === 'lessons') {
      setLessonSubject(null);
    } else if (topTab === 'brainstorm') {
      setBrainstormSubject(null);
    } else {
      setSelectedSubject(null);
    }
  };

  const handleSyncData = async () => {
    if (!selectedSubject) return;
    setSyncing(true);
    const success = await syncSubjectData(selectedSubject);
    setSyncing(false);
    if (success) {
      showToast('Đã cập nhật dữ liệu mới nhất thành công', 'success');
      setRefreshKey((k) => k + 1);
    } else {
      showToast('Môn này hiện đang dùng dữ liệu gốc, chưa có bản cập nhật mới.');
    }
  };

  const currentTabSubject =
    topTab === 'lessons'
      ? lessonSubject
      : topTab === 'brainstorm'
      ? brainstormSubject
      : selectedSubject;
  const headerSubjectInfo = currentTabSubject ? getSubject(currentTabSubject) : null;
  const subjectInfo = selectedSubject ? getSubject(selectedSubject) : null;
  const subjectTerms = selectedSubject ? getTermsForSubject(selectedSubject) : [];
  const activeTerm =
    subjectTerms.length > 0
      ? subjectTerms.some((t) => t.id === selectedTerm)
        ? selectedTerm
        : subjectTerms[subjectTerms.length - 1].id
      : 'all';
  const activeTermInfo = subjectTerms.find((t) => t.id === activeTerm) || null;

  const mcqCount = selectedSubject ? getQuestionsForSubject(selectedSubject, 'mcq', activeTerm).length : 0;
  const tfCount = selectedSubject ? getQuestionsForSubject(selectedSubject, 'tf', activeTerm).length : 0;
  const essayCount = selectedSubject ? getQuestionsForSubject(selectedSubject, 'essay', activeTerm).length : 0;
  const activePartTypes = (mcqCount > 0 ? 1 : 0) + (tfCount > 0 ? 1 : 0) + (essayCount > 0 ? 1 : 0);
  const showPartTabs = activePartTypes > 1;
  const defaultPart = mcqCount > 0 ? 'mcq' : tfCount > 0 ? 'tf' : essayCount > 0 ? 'essay' : 'all';

  const hasGdcdExamPapers =
    selectedSubject === 'gdcd' &&
    gdcdTestMeta.some((m) => m.isExamPaper && (activeTerm === 'all' || m.term === activeTerm));
  const hasToanExamPapers =
    selectedSubject === 'toan' &&
    toanTestMeta.some((m) => m.isExamPaper && (activeTerm === 'all' || m.term === activeTerm));
  const hasNguVanExamPapers =
    selectedSubject === 'ngu_van' &&
    nguVanTestMeta.some((m) => m.isExamPaper && (activeTerm === 'all' || m.term === activeTerm));
  const usesExamPicker =
    mode === 'exam' &&
    (hasNguVanExamPapers || hasToanExamPapers || hasGdcdExamPapers);
  const effectivePartChoice =
    (partChoice === 'mcq' && mcqCount === 0) ||
    (partChoice === 'tf' && tfCount === 0) ||
    (partChoice === 'essay' && essayCount === 0)
      ? defaultPart
      : partChoice;
  const part = showPartTabs ? effectivePartChoice : 'all';

  return (
    <div className="app">
      {/* ─── HEADER ─── */}
      <header className="header">
        <div className="header-brand" onClick={handleBack} role="button" tabIndex={0}>
          <div className="header-logo">📚</div>
          <div>
            <div className="header-title">Ôn Tập Lớp 7</div>
            {headerSubjectInfo && (
              <div className="header-subtitle">{headerSubjectInfo.icon} {headerSubjectInfo.name}</div>
            )}
          </div>
        </div>
        <div className="header-actions">
          {topTab === 'practice' && selectedSubject && (
            <button className="btn-outline" onClick={handleSyncData} disabled={syncing} style={{ padding: '6px 12px', fontSize: '0.85rem', marginRight: 8 }}>
              {syncing ? '⏳ Đang tải...' : '🔄 Đồng bộ đề mới'}
            </button>
          )}
          {installPrompt && (
            <button className="install-btn" onClick={handleInstall}>
              📲 Cài App
            </button>
          )}
        </div>
      </header>

      {/* ─── TOP-LEVEL 3 TABS ─── */}
      <div className="top-tabs-wrap">
        <nav className="top-tabs-bar" aria-label="Phân hệ chính">
          <button
            type="button"
            id="top-tab-practice"
            className={`top-tab-btn no-select ${topTab === 'practice' ? 'active' : ''}`}
            onClick={() => setTopTab('practice')}
          >
            <span>📝</span>
            <span>Luyện tập & Thi thử</span>
          </button>
          <button
            type="button"
            id="top-tab-lessons"
            className={`top-tab-btn no-select ${topTab === 'lessons' ? 'active' : ''}`}
            onClick={() => setTopTab('lessons')}
          >
            <span>📖</span>
            <span>Bài giảng</span>
          </button>
          <button
            type="button"
            id="top-tab-brainstorm"
            className={`top-tab-btn no-select ${topTab === 'brainstorm' ? 'active' : ''}`}
            onClick={() => setTopTab('brainstorm')}
          >
            <span>🧠</span>
            <span>Động não</span>
          </button>
        </nav>
      </div>

      {/* ─── CONTENT ─── */}
      <div className={`container ${topTab !== 'practice' && currentTabSubject ? 'wide-workspace' : ''}`}>
        {topTab === 'lessons' ? (
          !lessonSubject ? (
            <SubjectPicker
              section="lessons"
              countsBySubject={lessonCounts}
              onSelect={(id) => setLessonSubject(id)}
            />
          ) : (
            <Suspense
              fallback={
                <div className="card lazy-loading-card">
                  <span className="spinner" /> Đang mở không gian Bài giảng...
                </div>
              }
            >
              <LessonsHub
                key={`lessons-${lessonSubject}`}
                subjectId={lessonSubject}
                onBack={() => setLessonSubject(null)}
                onToast={showToast}
              />
            </Suspense>
          )
        ) : topTab === 'brainstorm' ? (
          !brainstormSubject ? (
            <SubjectPicker
              section="brainstorm"
              countsBySubject={brainstormCounts}
              onSelect={(id) => setBrainstormSubject(id)}
            />
          ) : (
            <Suspense
              fallback={
                <div className="card lazy-loading-card">
                  <span className="spinner" /> Đang mở không gian Động não...
                </div>
              }
            >
              <BrainstormHub
                key={`brainstorm-${brainstormSubject}`}
                subjectId={brainstormSubject}
                onBack={() => setBrainstormSubject(null)}
                onToast={showToast}
              />
            </Suspense>
          )
        ) : !selectedSubject ? (
          /* Home: Subject Picker */
          <SubjectPicker onSelect={handleSelectSubject} />
        ) : (
          /* Subject View */
          <div>
            {/* Back + Subject header */}
            <div className="subject-header">
              <button className="subject-back-btn" onClick={handleBack}>
                ← Chọn môn khác
              </button>
              <span className="subject-header-name">
                {subjectInfo?.icon} {subjectInfo?.name}
              </span>
            </div>

            {/* Nhãn / Bộ chọn kỳ ôn tập (hiển thị rõ để tránh nhầm giữa các kỳ) */}
            {subjectTerms.length === 1 && (
              <div className="term-banner">
                <span className="term-bar-label">📌 Kỳ ôn tập:</span>
                <span className="tag term">{subjectTerms[0].label}</span>
                <span className="term-banner-count">{subjectTerms[0].count} câu</span>
              </div>
            )}
            {subjectTerms.length > 1 && (
              <div className="term-bar" role="group" aria-label="Chọn kỳ ôn tập">
                <span className="term-bar-label">📌 Kỳ ôn tập:</span>
                <div className="term-pills">
                  {subjectTerms.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`term-pill no-select ${activeTerm === t.id ? 'active' : ''}`}
                      onClick={() => setSelectedTerm(t.id)}
                    >
                      {t.label} <span className="term-pill-count">({t.count})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Mode tabs */}
            <nav className="nav">
              <button
                className={`nav-btn ${mode === 'practice' ? 'active' : ''}`}
                onClick={() => setMode('practice')}
              >
                ✏️ Luyện Tập
              </button>
              <button
                className={`nav-btn ${mode === 'exam' ? 'active' : ''}`}
                onClick={() => setMode('exam')}
              >
                📝 Thi Thử
              </button>
              <button
                className={`nav-btn ${mode === 'review' ? 'active' : ''}`}
                onClick={() => setMode('review')}
              >
                📖 Sổ Tay Sai
              </button>
            </nav>

            {/* Tách riêng Trắc nghiệm / Đúng-Sai / Tự luận (chỉ hiện khi có ≥2 dạng câu hỏi và không ở màn hình chọn đề) */}
            {!usesExamPicker && showPartTabs && (
              <nav className="nav" style={{ marginBottom: 12 }}>
                {mcqCount > 0 && (
                  <button
                    className={`nav-btn ${effectivePartChoice === 'mcq' ? 'active' : ''}`}
                    onClick={() => setPartChoice('mcq')}
                  >
                    🔘 Phần Trắc nghiệm ({mcqCount})
                  </button>
                )}
                {tfCount > 0 && (
                  <button
                    className={`nav-btn ${effectivePartChoice === 'tf' ? 'active' : ''}`}
                    onClick={() => setPartChoice('tf')}
                  >
                    ⚖️ Đúng / Sai ({tfCount})
                  </button>
                )}
                {essayCount > 0 && (
                  <button
                    className={`nav-btn ${effectivePartChoice === 'essay' ? 'active' : ''}`}
                    onClick={() => setPartChoice('essay')}
                  >
                    ✍️ Phần Tự luận ({essayCount})
                  </button>
                )}
              </nav>
            )}

            {/* Mode content — key theo kỳ & phần để reset state khi chuyển đổi */}
            <main>
              {mode === 'practice' && (
                <Quiz
                  key={`quiz-${selectedSubject}-${activeTerm}-${part}-${refreshKey}`}
                  subjectId={selectedSubject}
                  part={part}
                  term={activeTerm}
                  termLabel={activeTermInfo?.label || ''}
                />
              )}
              {mode === 'exam' && (
                hasNguVanExamPapers
                  ? (
                    <NguVanExam
                      key={`exam-${selectedSubject}-${activeTerm}-${refreshKey}`}
                      subjectId={selectedSubject}
                      term={activeTerm}
                      termLabel={activeTermInfo?.label || ''}
                    />
                  )
                  : hasToanExamPapers
                  ? (
                    <ToanExam
                      key={`exam-${selectedSubject}-${activeTerm}-${refreshKey}`}
                      subjectId={selectedSubject}
                      term={activeTerm}
                      termLabel={activeTermInfo?.label || ''}
                    />
                  )
                  : hasGdcdExamPapers
                  ? (
                    <GdcdExam
                      key={`exam-${selectedSubject}-${activeTerm}-${refreshKey}`}
                      subjectId={selectedSubject}
                      term={activeTerm}
                      termLabel={activeTermInfo?.label || ''}
                    />
                  )
                  : (
                    <Exam
                      key={`exam-${selectedSubject}-${activeTerm}-${part}-${refreshKey}`}
                      subjectId={selectedSubject}
                      part={part}
                      term={activeTerm}
                      termLabel={activeTermInfo?.label || ''}
                      testId={activeTermInfo?.examGroupId || null}
                    />
                  )
              )}
              {mode === 'review' && (
                <Review
                  key={`review-${selectedSubject}-${activeTerm}-${part}-${refreshKey}`}
                  subjectId={selectedSubject}
                  part={part}
                  term={activeTerm}
                  termLabel={activeTermInfo?.label || ''}
                />
              )}
            </main>
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {toast.msg && (
        <div className={`toast-notification ${toast.type === 'error' ? 'error' : toast.type === 'success' ? 'success' : ''}`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

export default App;
