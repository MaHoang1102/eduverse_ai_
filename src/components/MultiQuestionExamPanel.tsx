import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  SUBJECTS,
  formatGradeTitle,
  getSubjectLabel,
  getUserGradeChoice,
  matchesGradeChoice,
} from '../constants/catalog.ts';
import type { Lesson, Question, UserProfile } from '../types.ts';
import { apiFetch } from '../utils/api.ts';
import { generateGradeBonusQuestions, selectDiverseQuestions } from '../utils/questionPool.ts';
import { soundFx } from '../utils/sound.ts';

interface MultiQuestionExamPanelProps {
  user: UserProfile;
  lessons: Lesson[];
  allQuestions: Question[];
  initialSubjectFilter?: string;
  initialLessonId?: string;
  onUserUpdated: (user: UserProfile) => void;
  onClose: () => void;
}

const QUESTION_COUNT_OPTIONS = [
  { count: 10, label: '10 câu', desc: 'Kiểm tra nhanh 15 phút' },
  { count: 15, label: '15 câu', desc: 'Ôn tập chuyên đề SGK' },
  { count: 20, label: '20 câu', desc: 'Đề kiểm tra 1 tiết' },
  { count: 30, label: '30 câu', desc: 'Đề tổng hợp học kỳ' },
];

export function MultiQuestionExamPanel({
  user,
  lessons,
  allQuestions,
  initialSubjectFilter = 'all',
  initialLessonId = 'all',
  onUserUpdated,
  onClose,
}: MultiQuestionExamPanelProps) {
  const activeGrade = getUserGradeChoice(user);
  const gradeTitle = formatGradeTitle(activeGrade);

  const [subjectScope, setSubjectScope] = useState<string>(initialSubjectFilter);
  const [lessonScope, setLessonScope] = useState<string>(initialLessonId);
  const [questionCount, setQuestionCount] = useState<number>(15);
  const [timedMode, setTimedMode] = useState<boolean>(false);

  const [stage, setStage] = useState<'SETUP' | 'TAKING' | 'RESULT'>('SETUP');
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(900);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [examResult, setExamResult] = useState<{
    correct: number;
    total: number;
    score10: string;
    pct: number;
    xpEarned: number;
    bricksEarned: number;
  } | null>(null);

  const gradeLessons = useMemo(
    () => lessons.filter((l) => matchesGradeChoice(l, activeGrade)),
    [lessons, activeGrade]
  );

  const subjectLessons = useMemo(
    () => (subjectScope === 'all' ? gradeLessons : gradeLessons.filter((l) => l.subjectId === subjectScope)),
    [gradeLessons, subjectScope]
  );

  const activeLessonObj = useMemo(
    () => (lessonScope === 'all' ? null : gradeLessons.find((l) => l.id === lessonScope) || null),
    [gradeLessons, lessonScope]
  );

  const gradeQuestions = useMemo(
    () => allQuestions.filter((q) => matchesGradeChoice(q, activeGrade)),
    [allQuestions, activeGrade]
  );

  const availablePoolCount = useMemo(() => {
    const bonus = generateGradeBonusQuestions(activeGrade, subjectScope, 1);
    const matched = gradeQuestions.filter((q) => {
      if (activeLessonObj) return q.lessonId === activeLessonObj.id;
      return subjectScope === 'all' || q.subjectId === subjectScope;
    });
    return matched.length + (activeLessonObj ? 0 : bonus.length);
  }, [activeGrade, subjectScope, gradeQuestions, activeLessonObj]);

  useEffect(() => {
    if (stage !== 'TAKING' || !timedMode) return;
    if (secondsLeft <= 0) {
      void submitExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  });

  function handleSubjectChange(nextSub: string) {
    soundFx.click();
    setSubjectScope(nextSub);
    if (nextSub !== 'all' && activeLessonObj && activeLessonObj.subjectId !== nextSub) {
      setLessonScope('all');
    }
  }

  function handleLessonChange(nextLessonId: string) {
    soundFx.click();
    setLessonScope(nextLessonId);
    if (nextLessonId !== 'all') {
      const found = gradeLessons.find((l) => l.id === nextLessonId);
      if (found && subjectScope !== found.subjectId) {
        setSubjectScope(found.subjectId);
      }
    }
  }

  function startExam() {
    soundFx.click();
    const seed = Date.now() % 10000;
    const bonusSet1 = generateGradeBonusQuestions(activeGrade, subjectScope, seed);
    const bonusSet2 = generateGradeBonusQuestions(activeGrade, subjectScope, seed + 17);
    const bonusSet3 = generateGradeBonusQuestions(activeGrade, subjectScope, seed + 43);
    const allBonus = [...bonusSet1, ...bonusSet2, ...bonusSet3];

    let primaryPool: Question[] = [];
    if (activeLessonObj) {
      const byLesson = gradeQuestions.filter((q) => q.lessonId === activeLessonObj.id);
      const embedded = [...activeLessonObj.practiceQuestions, ...activeLessonObj.finalQuiz];
      const map = new Map<string, Question>();
      for (const q of [...byLesson, ...embedded]) map.set(q.id, q);
      primaryPool = Array.from(map.values());
    } else {
      primaryPool = gradeQuestions.filter((q) => subjectScope === 'all' || q.subjectId === subjectScope);
    }

    // Build non-repeating deck up to questionCount:
    // 1) All primary scope questions first, 2) Same-subject SGK questions, 3) Bonus grade questions, 4) Other grade questions if still needed
    const pickedPrimary = selectDiverseQuestions(primaryPool, Math.min(questionCount, primaryPool.length), {
      recordHistory: false,
    });

    const chosenPrompts = new Set(pickedPrimary.map((q) => q.prompt.trim().toLowerCase()));
    const combinedExtras: Question[] = [];
    const sameSubjectPool = gradeQuestions.filter(
      (q) => (subjectScope === 'all' || q.subjectId === subjectScope) && q.lessonId !== lessonScope
    );
    const fallbackPool = [...sameSubjectPool, ...allBonus, ...gradeQuestions];

    for (const candidate of selectDiverseQuestions(fallbackPool, questionCount * 2, { recordHistory: false })) {
      const norm = candidate.prompt.trim().toLowerCase();
      if (!chosenPrompts.has(norm)) {
        chosenPrompts.add(norm);
        combinedExtras.push(candidate);
      }
      if (pickedPrimary.length + combinedExtras.length >= questionCount) break;
    }

    const finalDeck = [...pickedPrimary, ...combinedExtras].slice(0, questionCount);
    setExamQuestions(finalDeck);
    setAnswers({});
    setHintsOpen({});
    setExamResult(null);
    setSecondsLeft(finalDeck.length * 60);
    setStage('TAKING');
  }

  async function submitExam() {
    if (submitting || examQuestions.length === 0) return;
    setSubmitting(true);

    let correct = 0;
    examQuestions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct += 1;
    });
    const total = examQuestions.length;
    const pct = Math.round((correct / total) * 100);
    const score10 = ((correct / total) * 10).toFixed(1);

    const testTitle = activeLessonObj
      ? `Kiểm tra SGK: ${activeLessonObj.title} (${total} câu)`
      : subjectScope === 'all'
        ? `Đề tổng hợp 13 môn ${gradeTitle} (${total} câu)`
        : `Đề kiểm tra ${getSubjectLabel(subjectScope)} ${gradeTitle} (${total} câu)`;

    try {
      const res = await apiFetch<{ user: UserProfile; xpEarned: number; bricksEarned: number }>(
        '/api/tests/complete',
        {
          method: 'POST',
          body: JSON.stringify({
            subjectId: subjectScope,
            testTitle,
            correctCount: correct,
            totalCount: total,
          }),
        }
      );
      if (pct >= 50) soundFx.victory();
      else soundFx.click();
      onUserUpdated(res.user);
      setExamResult({
        correct,
        total,
        score10,
        pct,
        xpEarned: res.xpEarned,
        bricksEarned: res.bricksEarned,
      });
      setStage('RESULT');
    } catch {
      setExamResult({
        correct,
        total,
        score10,
        pct,
        xpEarned: correct * 15 + 20,
        bricksEarned: 1,
      });
      setStage('RESULT');
    } finally {
      setSubmitting(false);
    }
  }

  const answeredCount = examQuestions.filter((q) => answers[q.id] !== undefined).length;
  const minsLeft = Math.floor(Math.max(0, secondsLeft) / 60);
  const secsRem = Math.max(0, secondsLeft) % 60;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            soundFx.click();
            onClose();
          }}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại Kho Bài học
        </button>

        {stage === 'TAKING' && (
          <div className="flex items-center gap-4 text-xs sm:text-sm font-mono tabular-nums">
            <span className="font-semibold text-teal-800">
              Đã chọn: {answeredCount}/{examQuestions.length} câu
            </span>
            {timedMode && (
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  secondsLeft <= 60 ? 'text-rose-600' : 'text-slate-700'
                }`}
              >
                <Clock className="w-4 h-4" />
                {String(minsLeft).padStart(2, '0')}:{String(secsRem).padStart(2, '0')}
              </span>
            )}
          </div>
        )}
      </div>

      {stage === 'SETUP' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-1.5 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-xs font-bold text-teal-700">
              <ClipboardCheck className="w-4 h-4" />
              Đề kiểm tra SGK chuẩn chương trình · {gradeTitle}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Kiểm tra tổng hợp nhiều câu hỏi
            </h1>
            <p className="text-sm text-slate-600">
              Chọn môn học, phạm vi bài học trong SGK và số lượng câu hỏi (10 đến 30 câu) để luyện thi, chấm điểm hệ 10 và xem giải thích chi tiết từng câu.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Môn học kiểm tra ({gradeTitle})
              </label>
              <select
                value={subjectScope}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-900"
              >
                <option value="all">Tổng hợp 13 môn ({gradeTitle})</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Phạm vi bài học SGK
              </label>
              <select
                value={lessonScope}
                onChange={(e) => handleLessonChange(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-900"
              >
                <option value="all">
                  {subjectScope === 'all'
                    ? `Toàn bộ bài học SGK (${gradeTitle})`
                    : `Tất cả ${subjectLessons.length} bài SGK môn ${getSubjectLabel(subjectScope)}`}
                </option>
                {subjectScope === 'all'
                  ? SUBJECTS.map((sub) => {
                      const subL = gradeLessons.filter((l) => l.subjectId === sub.id);
                      if (subL.length === 0) return null;
                      return (
                        <optgroup key={sub.id} label={sub.label}>
                          {subL.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.title}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })
                  : subjectLessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">Chọn số lượng câu hỏi</span>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {activeLessonObj
                  ? `Bài học có ${availablePoolCount} câu trọng tâm + câu mở rộng cùng môn nếu chọn nhiều hơn`
                  : `Kho hiện có ${availablePoolCount} câu hỏi ${gradeTitle} phù hợp`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {QUESTION_COUNT_OPTIONS.map((opt) => {
                const active = questionCount === opt.count;
                return (
                  <button
                    key={opt.count}
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setQuestionCount(opt.count);
                    }}
                    className={`min-h-[64px] p-3.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-teal-400'
                    }`}
                  >
                    <div className="font-mono text-base font-bold">{opt.label}</div>
                    <div className={`text-[11px] mt-0.5 ${active ? 'text-teal-100' : 'text-slate-500'}`}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={timedMode}
                onChange={(e) => {
                  soundFx.click();
                  setTimedMode(e.target.checked);
                }}
                className="w-4 h-4 accent-teal-700 rounded"
              />
              Bật đồng hồ đếm ngược ({questionCount} phút)
            </label>

            <button
              type="button"
              onClick={startExam}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors"
            >
              Bắt đầu làm đề ({questionCount} câu)
            </button>
          </div>
        </div>
      )}

      {stage === 'TAKING' && (
        <div className="space-y-5">
          {/* Quick Question Navigator */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {activeLessonObj
                  ? `Kiểm tra: ${activeLessonObj.title}`
                  : subjectScope === 'all'
                    ? `Đề kiểm tra tổng hợp ${gradeTitle}`
                    : `Đề kiểm tra môn ${getSubjectLabel(subjectScope)} · ${gradeTitle}`}
              </h2>
              <span className="text-xs text-slate-500">Chạm vào số câu để di chuyển nhanh</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {examQuestions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      document.getElementById(`exam-q-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className={`w-9 h-9 rounded-lg font-mono text-xs font-bold border transition-colors ${
                      isAnswered
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-teal-400'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* All Exam Questions */}
          <div className="space-y-4">
            {examQuestions.map((q, idx) => (
              <div
                key={`${q.id}-${idx}`}
                id={`exam-q-${idx}`}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-teal-700">
                      Câu {idx + 1}/{examQuestions.length} · {getSubjectLabel(q.subjectId)} ·{' '}
                      {q.difficulty === 'hard' ? 'Vận dụng cao' : q.difficulty === 'medium' ? 'Thông hiểu' : 'Nhận biết'}
                    </div>
                    <div className="font-medium text-slate-900 text-sm sm:text-base leading-relaxed">
                      {q.prompt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setHintsOpen((prev) => ({ ...prev, [q.id]: !prev[q.id] }));
                    }}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-amber-700 hover:bg-amber-50 shrink-0"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    Gợi ý
                  </button>
                </div>

                {hintsOpen[q.id] && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    <strong>Gợi ý:</strong> {q.hint}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.id] === optIdx;
                    return (
                      <button
                        key={`${q.id}-opt-${optIdx}`}
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        }}
                        className={`min-h-[44px] text-left px-4 py-2.5 rounded-xl border text-sm transition-colors ${
                          selected
                            ? 'bg-teal-700 border-teal-700 text-white font-semibold'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-teal-400 hover:bg-white'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}. {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-slate-600">
              {answeredCount < examQuestions.length
                ? `Còn ${examQuestions.length - answeredCount} câu chưa chọn đáp án. Bạn vẫn có thể nộp bài bất cứ lúc nào.`
                : 'Tuyệt vời! Bạn đã trả lời đủ tất cả các câu hỏi.'}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={submitExam}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-bold transition-colors"
            >
              {submitting ? 'Đang chấm bài...' : `Nộp bài kiểm tra (${answeredCount}/${examQuestions.length})`}
            </button>
          </div>
        </div>
      )}

      {stage === 'RESULT' && examResult && (
        <div className="space-y-6">
          <div className="bg-white border border-teal-200 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-xs">
            <Award className="w-12 h-12 text-amber-500 mx-auto" />
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Hoàn thành bài kiểm tra {examResult.total} câu!
              </h2>
              <p className="text-sm text-slate-600">
                Xem chi tiết đáp án đúng và giải thích từng câu ở bên dưới để củng cố kiến thức SGK.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">{examResult.score10}/10</div>
                <div className="text-xs text-slate-500 mt-0.5">Điểm hệ 10</div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="font-mono text-2xl font-bold text-emerald-800 tabular-nums">
                  {examResult.correct}/{examResult.total}
                </div>
                <div className="text-xs text-emerald-700 mt-0.5">Câu trả lời đúng</div>
              </div>
              <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200">
                <div className="font-mono text-2xl font-bold text-teal-800 tabular-nums">+{examResult.xpEarned}</div>
                <div className="text-xs text-teal-700 mt-0.5">XP thưởng</div>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
                  +{examResult.bricksEarned}
                </div>
                <div className="text-xs text-amber-800 mt-0.5">Gạch Tri Thức</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setStage('SETUP');
                }}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                Làm đề kiểm tra mới
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  onClose();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
              >
                Quay lại Kho Bài học
              </button>
            </div>
          </div>

          {/* Detailed Question-by-Question Review */}
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Đáp án & Giải thích chi tiết ({examResult.total} câu)
            </h3>
            {examQuestions.map((q, idx) => {
              const picked = answers[q.id];
              const isRight = picked === q.correctIndex;
              return (
                <div
                  key={`rev-${q.id}-${idx}`}
                  className={`p-5 rounded-2xl border space-y-2.5 ${
                    isRight ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/40 border-rose-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isRight ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1 flex-1">
                      <div className="font-semibold text-sm text-slate-900">
                        Câu {idx + 1}. {q.prompt}
                      </div>
                      <div className="text-xs text-slate-700">
                        Bạn chọn:{' '}
                        <strong className={isRight ? 'text-emerald-800' : 'text-rose-700'}>
                          {picked !== undefined ? q.options[picked] : 'Chưa trả lời'}
                        </strong>
                        {!isRight && (
                          <>
                            {' · '}Đáp án đúng:{' '}
                            <strong className="text-emerald-800">{q.options[q.correctIndex]}</strong>
                          </>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 bg-white/80 border border-slate-200 rounded-lg p-2.5">
                        <strong>Giải thích:</strong> {q.explanation}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
