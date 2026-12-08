import { useState, useMemo } from 'react';
import { getQuestionsForSubject } from '../data/questionBank';
import { ShortEssayQuestion } from './QuestionRenderer';
import TrueFalseQuestion from './TrueFalseQuestion';
import SplitView from './SplitView';
import { renderFormattedText } from '../lib/formatText';

export default function Quiz({ subjectId, part = 'all', term = 'all', termLabel = '' }) {
  const questions = getQuestionsForSubject(subjectId, part, term);
  const examTitles = useMemo(
    () => [...new Set(questions.map((q) => q.examTitle).filter(Boolean))],
    [questions]
  );
  const [selectedExam, setSelectedExam] = useState('Tất cả');

  const examFilteredQuestions = useMemo(() => {
    if (selectedExam === 'Tất cả') return questions;
    return questions.filter((q) => q.examTitle === selectedExam);
  }, [selectedExam, questions]);

  const topics = useMemo(
    () => ['Tất cả', ...new Set(examFilteredQuestions.map((q) => q.topic))],
    [examFilteredQuestions]
  );

  const [selectedTopic, setSelectedTopic] = useState('Tất cả');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);

  const filteredQuestions = useMemo(() => {
    if (selectedTopic === 'Tất cả') return examFilteredQuestions;
    return examFilteredQuestions.filter((q) => q.topic === selectedTopic);
  }, [selectedTopic, examFilteredQuestions]);

  const currentQuestion = filteredQuestions[currentIdx];

  const handleExamChange = (e) => {
    setSelectedExam(e.target.value);
    setSelectedTopic('Tất cả');
    setCurrentIdx(0);
    setSelectedAnswer(null);
  };

  const handleTopicChange = (e) => {
    setSelectedTopic(e.target.value);
    setCurrentIdx(0);
    setSelectedAnswer(null);
  };

  const handleAnswer = (idx) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(idx);

    if (idx !== currentQuestion.answer) {
      const key = `wrongQ_${subjectId}`;
      const stored = JSON.parse(localStorage.getItem(key) || '[]');
      if (!stored.includes(currentQuestion.id)) {
        localStorage.setItem(key, JSON.stringify([...stored, currentQuestion.id]));
      }
    }
  };

  const nextQuestion = () => {
    if (currentIdx < filteredQuestions.length - 1) {
      setCurrentIdx(currentIdx + 1);
      setSelectedAnswer(null);
    }
  };

  const prevQuestion = () => {
    if (currentIdx > 0) {
      setCurrentIdx(currentIdx - 1);
      setSelectedAnswer(null);
    }
  };

  if (questions.length === 0) {
    return (
      <div className="card empty-state">
        <div className="empty-icon">🚧</div>
        <div className="empty-title">Chưa có câu hỏi</div>
        <div className="empty-desc">Ngân hàng câu hỏi cho môn này đang được chuẩn bị.</div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const progress = ((currentIdx + 1) / filteredQuestions.length) * 100;
  const isTrueFalse = currentQuestion.type === 'true_false';

  return (
    <div className="card">
      {/* Header */}
      <div className="card-title" style={{ flexWrap: 'wrap' }}>
        <span>
          Luyện Tập{examTitles.length === 1 ? ` · ${examTitles[0]}` : ''}
        </span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {examTitles.length > 1 && (
            <select value={selectedExam} onChange={handleExamChange} aria-label="Chọn đề">
              <option value="Tất cả">Tất cả đề ({examTitles.length})</option>
              {examTitles.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          )}
          <select value={selectedTopic} onChange={handleTopicChange} aria-label="Chọn chủ đề">
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Progress */}
      <div className="progress-bar-wrap">
        <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
      </div>

      {/* Question meta */}
      <div className="question-meta">
        <span style={{ fontWeight: 600, color: 'var(--text-2)', fontSize: '0.88rem' }}>
          Câu {currentIdx + 1} / {filteredQuestions.length}
        </span>
        {(currentQuestion.category || termLabel) && (
          <span className="tag term">{currentQuestion.category || termLabel}</span>
        )}
        {currentQuestion.examTitle && (
          <span className="tag exam-paper" title={currentQuestion.examTitle}>
            {currentQuestion.examShortTitle || currentQuestion.examTitle}
          </span>
        )}
        <span className="tag topic">{currentQuestion.topic}</span>
        {currentQuestion.skill && (
          <span className="tag skill">{currentQuestion.skill}</span>
        )}
      </div>

      <SplitView passage={isTrueFalse ? null : currentQuestion.passage}>
      {/* Question */}
      {!isTrueFalse && <p className="question-text">{renderFormattedText(currentQuestion.question)}</p>}
      {!isTrueFalse && currentQuestion.image && (
        <img src={currentQuestion.image} alt="Hình minh họa" className="question-img" />
      )}

      {/* Options */}
      {isTrueFalse ? (
        <TrueFalseQuestion key={currentQuestion.id} question={currentQuestion} subjectId={subjectId} mode="practice" />
      ) : currentQuestion.type === 'short_essay' || !Array.isArray(currentQuestion.options) ? (
        <ShortEssayQuestion key={currentQuestion.id} question={currentQuestion} subjectId={subjectId} />
      ) : (
      <div className="options-list">
        {currentQuestion.options.map((opt, idx) => {
          let cls = 'option-btn';
          if (selectedAnswer !== null) {
            if (idx === currentQuestion.answer) cls += ' correct';
            else if (idx === selectedAnswer) cls += ' incorrect';
          }
          return (
            <button
              key={idx}
              className={cls}
              onClick={() => handleAnswer(idx)}
              disabled={selectedAnswer !== null}
            >
              {renderFormattedText(opt)}
            </button>
          );
        })}
      </div>
      )}

      {/* Explanation */}
      {selectedAnswer !== null && (
        <div className="explanation">
          <strong>Giải thích:</strong> {currentQuestion.explanation}
        </div>
      )}

      {/* Navigation */}
      <div className="flex-between" style={{ marginTop: '20px' }}>
        <button
          className="btn-outline"
          onClick={prevQuestion}
          disabled={currentIdx === 0}
        >
          ← Câu trước
        </button>
        <button
          className="btn-primary"
          onClick={nextQuestion}
          disabled={currentIdx === filteredQuestions.length - 1}
        >
          Câu tiếp →
        </button>
      </div>
      </SplitView>
    </div>
  );
}
