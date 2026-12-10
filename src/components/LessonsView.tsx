import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gamepad2,
  Lightbulb,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  LESSON_IMAGES,
  SCENE_IMAGES,
  SUBJECTS,
  formatGradeTitle,
  getLevelLabel,
  getSubjectLabel,
  getUserGradeChoice,
  matchesGradeChoice,
} from '../constants/catalog.ts';
import type { Assignment, EducationLevel, GradeChoice, Lesson, Question, UserProfile } from '../types.ts';
import { apiFetch } from '../utils/api.ts';
import { soundFx } from '../utils/sound.ts';
import { MultiQuestionExamPanel } from './MultiQuestionExamPanel.tsx';
import { SimulationStage } from './SimulationStage.tsx';

interface LessonsViewProps {
  user: UserProfile;
  lessons: Lesson[];
  assignments: Assignment[];
  allQuestions: Question[];
  initialLessonId: string | null;
  initialGradeFilter?: GradeChoice;
  initialSubjectFilter?: string;
  onUserUpdated: (user: UserProfile) => void;
  onCurriculumUpdated: (lessons: Lesson[], questions: Question[]) => void;
  onLaunchGameFromLesson: (grade: GradeChoice, subject: string, lessonId?: string) => void;
}

export function LessonsView({
  user,
  lessons,
  assignments,
  allQuestions,
  initialLessonId,
  initialSubjectFilter = 'all',
  onUserUpdated,
  onCurriculumUpdated,
  onLaunchGameFromLesson,
}: LessonsViewProps) {
  const activeGrade = getUserGradeChoice(user);
  const gradeTitle = formatGradeTitle(activeGrade);
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubjectFilter);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [activeAssignment, setActiveAssignment] = useState<Assignment | null>(null);
  const [tab, setTab] = useState<'content' | 'practice' | 'quiz' | 'done'>('content');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [generatingPack, setGeneratingPack] = useState(false);
  const [packError, setPackError] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<{ xp: number; bricks: number; score: number } | null>(null);
  const [examMode, setExamMode] = useState(false);
  const [examLessonId, setExamLessonId] = useState<string>('all');

  useEffect(() => {
    if (initialLessonId) {
      const found = lessons.find((l) => l.id === initialLessonId && matchesGradeChoice(l, activeGrade));
      if (found) openLesson(found);
    }
  }, [initialLessonId, lessons, activeGrade]);

  useEffect(() => {
    setSubjectFilter(initialSubjectFilter);
  }, [initialSubjectFilter]);

  const filteredLessons = useMemo(() => {
    return lessons.filter((lesson) => {
      const matchGrade = matchesGradeChoice(lesson, activeGrade);
      const matchSubject = subjectFilter === 'all' || lesson.subjectId === subjectFilter;
      return matchGrade && matchSubject;
    });
  }, [lessons, activeGrade, subjectFilter]);

  const visibleAssignments = useMemo(() => {
    return assignments.filter((assign) => {
      if (assign.classId === 'class_6a') return activeGrade === 6;
      return true;
    });
  }, [assignments, activeGrade]);

  function openLesson(lesson: Lesson) {
    soundFx.click();
    setActiveLesson(lesson);
    setActiveAssignment(null);
    setTab('content');
    setAnswers({});
    setHintsOpen({});
    setResultInfo(null);
  }

  function openAssignment(assignment: Assignment) {
    soundFx.click();
    setActiveAssignment(assignment);
    setActiveLesson(null);
    setAnswers({});
    setHintsOpen({});
    setResultInfo(null);
  }

  async function submitLessonQuiz() {
    if (!activeLesson) return;
    setSubmitting(true);
    let correct = 0;
    const total = activeLesson.finalQuiz.length;
    activeLesson.finalQuiz.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct += 1;
    });

    try {
      const res = await apiFetch<{ user: UserProfile; xpEarned: number; bricksEarned: number }>(
        `/api/lessons/${activeLesson.id}/complete`,
        {
          method: 'POST',
          body: JSON.stringify({ correctCount: correct, totalCount: total }),
        }
      );
      soundFx.victory();
      onUserUpdated(res.user);
      setResultInfo({
        xp: res.xpEarned,
        bricks: res.bricksEarned,
        score: Math.round((correct / Math.max(1, total)) * 100),
      });
      setTab('done');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitAssignment() {
    if (!activeAssignment) return;
    const qs = activeAssignment.questionIds
      .map((id) => allQuestions.find((q) => q.id === id))
      .filter((q): q is Question => Boolean(q));

    let correct = 0;
    qs.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct += 1;
    });
    const score = Math.round((correct / Math.max(1, qs.length)) * 100);

    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: UserProfile; xpEarned: number }>(
        `/api/student/assignments/${activeAssignment.id}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ score, correctCount: correct, totalCount: qs.length }),
        }
      );
      soundFx.victory();
      onUserUpdated(res.user);
      setResultInfo({ xp: res.xpEarned, bricks: 1, score });
    } finally {
      setSubmitting(false);
    }
  }

  async function generateStudyPackForFilter() {
    const resolvedSubject = subjectFilter === 'all' ? 'toan' : subjectFilter;
    const resolvedLevel: EducationLevel =
      activeGrade === 'mam_non'
        ? 'mam_non'
        : activeGrade === 'gdtx'
          ? 'gdtx'
          : typeof activeGrade === 'number'
            ? activeGrade <= 5
              ? 'tieu_hoc'
              : activeGrade <= 9
                ? 'thcs'
                : 'thpt'
            : user.level;

    setGeneratingPack(true);
    setPackError(null);
    try {
      const res = await apiFetch<{
        lesson: Lesson;
        allLessons: Lesson[];
        allQuestions: Question[];
      }>('/api/ai/generate-study-pack', {
        method: 'POST',
        body: JSON.stringify({
          gradeNumber: typeof activeGrade === 'number' ? activeGrade : user.gradeNumber,
          gradeLabel: gradeTitle,
          level: resolvedLevel,
          subjectId: resolvedSubject,
          subjectLabel: getSubjectLabel(resolvedSubject),
        }),
      });
      soundFx.correct();
      onCurriculumUpdated(res.allLessons, res.allQuestions);
      openLesson(res.lesson);
    } catch (err) {
      setPackError(err instanceof Error ? err.message : 'Không thể tạo bài học mới.');
    } finally {
      setGeneratingPack(false);
    }
  }

  if (examMode) {
    return (
      <MultiQuestionExamPanel
        user={user}
        lessons={lessons}
        allQuestions={allQuestions}
        initialSubjectFilter={activeLesson ? activeLesson.subjectId : subjectFilter}
        initialLessonId={examLessonId}
        onUserUpdated={onUserUpdated}
        onClose={() => setExamMode(false)}
      />
    );
  }

  if (activeAssignment) {
    const qs = activeAssignment.questionIds
      .map((id) => allQuestions.find((q) => q.id === id))
      .filter((q): q is Question => Boolean(q));

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => setActiveAssignment(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại Kho học liệu
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <div className="text-xs text-slate-500">
              Bài tập lớp học · {getSubjectLabel(activeAssignment.subjectId)} · Hạn nộp {activeAssignment.dueDate}
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">{activeAssignment.title}</h2>
          </div>

          {resultInfo ? (
            <div className="p-6 rounded-xl bg-teal-50 border border-teal-200 text-center space-y-3">
              <Award className="w-10 h-10 text-teal-700 mx-auto" />
              <div className="font-display text-xl font-bold text-slate-900">
                Hoàn thành bài tập lớp! Điểm số: {resultInfo.score}/100
              </div>
              <p className="text-sm text-teal-800">
                Bạn nhận được +{resultInfo.xp} XP và kết quả đã lưu vào bảng thông tin đã học.
              </p>
              <button
                type="button"
                onClick={() => setActiveAssignment(null)}
                className="px-5 py-2.5 bg-teal-700 text-white text-sm font-semibold rounded-lg hover:bg-teal-800"
              >
                Quay lại danh sách bài học
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {qs.map((q, idx) => (
                <div key={q.id} className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="font-medium text-slate-900">
                    Câu {idx + 1}. {q.prompt}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const selected = answers[q.id] === optIdx;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            soundFx.click();
                            setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                          }}
                          className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                            selected
                              ? 'bg-teal-700 text-white border-teal-700 font-medium'
                              : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}. {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <button
                type="button"
                disabled={submitting || Object.keys(answers).length < qs.length}
                onClick={submitAssignment}
                className="px-6 py-3 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {submitting ? 'Đang chấm điểm...' : 'Nộp bài cho giáo viên'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeLesson) {
    const bannerImage = LESSON_IMAGES[activeLesson.subjectId];
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveLesson(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại danh sách bài học
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {[
              { id: 'content' as const, label: '1. Kiến thức & Mô phỏng' },
              { id: 'practice' as const, label: '2. Thực hành' },
              { id: 'quiz' as const, label: '3. Kiểm tra cuối bài' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.click();
                  setTab(item.id);
                }}
                className={`min-h-[40px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8">
          <div className="space-y-2 border-b border-slate-100 pb-5">
            <div className="text-xs text-slate-500">
              {activeLesson.textbookRef || `${getLevelLabel(activeLesson.level)} · SGK GDPT 2018`} ·{' '}
              {activeLesson.gradeLabel} · {getSubjectLabel(activeLesson.subjectId)} · {activeLesson.durationMinutes} phút · +
              {activeLesson.xpReward} XP
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">{activeLesson.title}</h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">{activeLesson.summary}</p>
          </div>

          {tab === 'content' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="font-display text-lg font-bold text-slate-900">Nội dung kiến thức trọng tâm</h3>
                  <ul className="space-y-2.5">
                    {activeLesson.keyConcepts.map((concept, idx) => (
                      <li
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed"
                      >
                        <span className="font-semibold text-teal-800 mr-2">0{idx + 1}.</span>
                        {concept}
                      </li>
                    ))}
                  </ul>
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-950">
                    <span className="font-semibold block mb-1">Ví dụ thực tế gần gũi</span>
                    {activeLesson.realWorldExample}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  {bannerImage && (
                    <img
                      src={bannerImage}
                      alt={activeLesson.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-48 object-cover rounded-xl border border-slate-200"
                    />
                  )}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Play className="w-4 h-4 text-teal-700" />
                      {activeLesson.videoScriptTitle}
                    </div>
                    <div className="space-y-2">
                      {activeLesson.videoScenes.map((scene) => (
                        <div key={scene.time} className="text-xs border-t border-slate-200 pt-2">
                          <span className="font-mono text-teal-700 mr-2">{scene.time}</span>
                          <span className="font-medium text-slate-800">{scene.caption}</span>
                          <div className="text-slate-500 mt-0.5">{scene.visualCue}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-lg font-bold text-slate-900">Mô phỏng & Thí nghiệm tương tác</h3>
                <SimulationStage type={activeLesson.simulationType} />
              </div>

              <div className="flex flex-wrap justify-between items-center gap-4 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const g: GradeChoice =
                      activeLesson.level === 'mam_non' || activeLesson.level === 'gdtx'
                        ? activeLesson.level
                        : activeLesson.gradeNumber || 'all';
                    onLaunchGameFromLesson(g, activeLesson.subjectId, activeLesson.id);
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Gamepad2 className="w-4 h-4 text-teal-700" />
                  Chơi trò chơi đúng bài này
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setTab('practice');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
                >
                  Sang phần Thực hành
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {tab === 'practice' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">Câu hỏi tương tác & Bài tập thực hành</h3>
                <p className="text-sm text-slate-600">
                  Chọn đáp án để xem giải thích ngay lập tức hoặc mở gợi ý nếu cần trợ giúp.
                </p>
              </div>

              {activeLesson.practiceQuestions.map((q, idx) => {
                const chosen = answers[`p_${q.id}`];
                const answered = chosen !== undefined;
                const isCorrect = chosen === q.correctIndex;

                return (
                  <div key={q.id} className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="font-medium text-slate-900">
                        Bài {idx + 1}: {q.prompt}
                      </div>
                      <button
                        type="button"
                        onClick={() => setHintsOpen((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                        className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-800 shrink-0"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        Gợi ý
                      </button>
                    </div>

                    {hintsOpen[q.id] && (
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        Gợi ý: {q.hint}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const isChosen = chosen === optIdx;
                        let style = 'bg-white border-slate-200 text-slate-800 hover:border-teal-400';
                        if (answered && optIdx === q.correctIndex) {
                          style = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                        } else if (isChosen && !isCorrect) {
                          style = 'bg-red-50 border-red-400 text-red-900';
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              if (optIdx === q.correctIndex) soundFx.correct();
                              else soundFx.wrong();
                              setAnswers((prev) => ({ ...prev, [`p_${q.id}`]: optIdx }));
                            }}
                            className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${style}`}
                          >
                            {String.fromCharCode(65 + optIdx)}. {opt}
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-3">
                        <span className="font-semibold mr-1">{isCorrect ? 'Chính xác!' : 'Chưa đúng:'}</span>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setTab('quiz');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
                >
                  Làm bài kiểm tra cuối bài
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {tab === 'quiz' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Bài kiểm tra cuối bài ({activeLesson.finalQuiz.length} câu hỏi SGK)
                  </h3>
                  <p className="text-sm text-slate-600">
                    Hoàn thành tất cả {activeLesson.finalQuiz.length} câu hỏi để lưu vào Bảng đã học và nhận +
                    {activeLesson.xpReward} XP.
                  </p>
                </div>
                <div className="text-xs font-mono font-semibold text-teal-800 tabular-nums">
                  Đã chọn:{' '}
                  {activeLesson.finalQuiz.filter((q) => answers[q.id] !== undefined).length}/
                  {activeLesson.finalQuiz.length} câu
                </div>
              </div>

              {activeLesson.finalQuiz.map((q, idx) => (
                <div key={q.id} className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="font-medium text-slate-900">
                      Câu {idx + 1}. {q.prompt}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setHintsOpen((prev) => ({ ...prev, [`quiz_${q.id}`]: !prev[`quiz_${q.id}`] }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-800 shrink-0"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      Gợi ý
                    </button>
                  </div>

                  {hintsOpen[`quiz_${q.id}`] && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      Gợi ý: {q.hint}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const selected = answers[q.id] === optIdx;
                      return (
                        <button
                          key={`${q.id}-${optIdx}`}
                          type="button"
                          onClick={() => {
                            soundFx.click();
                            setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                          }}
                          className={`min-h-[44px] text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                            selected
                              ? 'bg-teal-700 text-white border-teal-700 font-medium'
                              : 'bg-white border-slate-200 text-slate-800 hover:border-teal-400'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}. {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setExamLessonId(activeLesson.id);
                    setExamMode(true);
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-teal-600 text-teal-800 hover:bg-teal-50 text-xs sm:text-sm font-semibold"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  Làm đề kiểm tra nhiều câu (10–30 câu)
                </button>

                <button
                  type="button"
                  disabled={submitting || activeLesson.finalQuiz.some((q) => answers[q.id] === undefined)}
                  onClick={submitLessonQuiz}
                  className="min-h-[44px] px-6 py-3 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-sm font-semibold rounded-xl transition-colors"
                >
                  {submitting ? 'Đang lưu kết quả...' : 'Hoàn thành bài học & Lưu kiến thức'}
                </button>
              </div>
            </div>
          )}

          {tab === 'done' && resultInfo && (
            <div className="space-y-6">
              <div className="p-6 sm:p-8 rounded-2xl bg-teal-50 border border-teal-200 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-teal-700 mx-auto" />
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Chúc mừng bạn đã hoàn thành bài học!
                </h3>
                <p className="text-sm text-slate-700">
                  Kết quả kiểm tra: <span className="font-mono font-bold">{resultInfo.score}%</span> · Nhận{' '}
                  <span className="font-mono font-bold text-teal-800">+{resultInfo.xp} XP</span> và{' '}
                  <span className="font-mono font-bold text-amber-700">+{resultInfo.bricks} Gạch Tri Thức</span>.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveLesson(null)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Chọn bài học khác
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setExamLessonId(activeLesson.id);
                      setExamMode(true);
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-teal-600 bg-white hover:bg-teal-50 text-teal-800 text-sm font-semibold"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    Kiểm tra 10–30 câu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const g: GradeChoice =
                        activeLesson.level === 'mam_non' || activeLesson.level === 'gdtx'
                          ? activeLesson.level
                          : activeLesson.gradeNumber || 'all';
                      onLaunchGameFromLesson(g, activeLesson.subjectId, activeLesson.id);
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    Chơi game đúng bài này
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-display text-base font-bold text-slate-900">
                  Xem lại đáp án bài kiểm tra ({activeLesson.finalQuiz.length} câu)
                </h4>
                {activeLesson.finalQuiz.map((q, idx) => {
                  const picked = answers[q.id];
                  const isRight = picked === q.correctIndex;
                  return (
                    <div
                      key={`done-rev-${q.id}`}
                      className={`p-4 rounded-xl border space-y-1.5 ${
                        isRight ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/40 border-rose-200'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {isRight ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        )}
                        <div className="text-xs sm:text-sm space-y-1">
                          <div className="font-semibold text-slate-900">
                            Câu {idx + 1}. {q.prompt}
                          </div>
                          <div className="text-slate-700">
                            Đáp án đúng: <strong className="text-emerald-800">{q.options[q.correctIndex]}</strong>
                            {!isRight && picked !== undefined && (
                              <span className="text-rose-700"> (Bạn chọn: {q.options[picked]})</span>
                            )}
                          </div>
                          <div className="text-slate-600">{q.explanation}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 flex flex-col justify-center gap-3">
          <div className="text-xs font-semibold text-teal-700">
            Chuẩn chương trình SGK GDPT 2018 · Kết nối tri thức · Chân trời sáng tạo · Cánh diều
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Kho Bài học SGK {gradeTitle}
          </h1>
          <p className="text-sm text-slate-600">
            13 môn học với bài giảng bám sát Sách giáo khoa dành riêng cho {gradeTitle} — mỗi bài đều có Thực hành, Kiểm tra cuối bài và Đề tổng hợp nhiều câu.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setExamLessonId('all');
                setExamMode(true);
              }}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold"
            >
              <ClipboardCheck className="w-4 h-4" />
              Làm đề kiểm tra nhiều câu (10–30 câu)
            </button>
          </div>
        </div>
        <div className="lg:col-span-4 bg-slate-100">
          <img
            src={SCENE_IMAGES.homeHero}
            alt={`Học sinh khám phá kho bài học ${gradeTitle}`}
            referrerPolicy="no-referrer"
            className="w-full h-36 lg:h-full object-cover"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-teal-800">
            Khối lớp: {gradeTitle}
          </span>

          <select
            aria-label="Lọc theo môn học"
            value={subjectFilter}
            onChange={(e) => {
              soundFx.click();
              setSubjectFilter(e.target.value);
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs sm:text-sm font-semibold text-slate-900"
          >
            <option value="all">Tất cả 13 môn học {gradeTitle}</option>
            {SUBJECTS.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.label}
              </option>
            ))}
          </select>

          {subjectFilter !== 'all' && (
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setSubjectFilter('all');
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Xem đủ 13 môn
            </button>
          )}
        </div>

        <div className="text-xs font-mono text-slate-500 tabular-nums">
          Hiển thị {filteredLessons.length} bài SGK {gradeTitle}
        </div>
      </div>

      {visibleAssignments.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Bài tập & Đề kiểm tra giáo viên giao ({gradeTitle})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleAssignments.map((assign) => {
              const completed = assign.completedBy.find((c) => c.studentId === user.id);
              return (
                <div
                  key={assign.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-slate-500">
                      {getSubjectLabel(assign.subjectId)} · Hạn {assign.dueDate}
                      {completed ? ` · Đã đạt ${completed.score}/100` : ''}
                    </div>
                    <div className="font-semibold text-slate-900 mt-1">{assign.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAssignment(assign)}
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {completed ? 'Làm lại' : 'Làm bài'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Danh sách bài học {gradeTitle} ({filteredLessons.length})
        </h2>

        {filteredLessons.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
            <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
            <div className="font-semibold text-slate-800">Chưa có bài học cho môn này ở {gradeTitle}</div>
            <p className="text-sm text-slate-500">
              Bạn có thể tạo ngay 1 bài học tương tác kèm 6 câu đố đúng môn đã chọn hoặc quay lại xem đủ 13 môn.
            </p>
            {packError && (
              <div className="max-w-md mx-auto p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {packError}
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                disabled={generatingPack}
                onClick={generateStudyPackForFilter}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generatingPack ? 'Đang tạo bài học...' : `Tạo bài học ${gradeTitle}`}
              </button>
              <button
                type="button"
                onClick={() => setSubjectFilter('all')}
                className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg"
              >
                Xem đủ 13 môn {gradeTitle}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredLessons.map((lesson) => {
              const isDone = user.completedLessonIds.includes(lesson.id);
              const img = LESSON_IMAGES[lesson.subjectId];
              return (
                <article
                  key={lesson.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-teal-500 transition-colors"
                >
                  <div>
                    {img ? (
                      <img
                        src={img}
                        alt={lesson.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-40 object-cover border-b border-slate-100"
                      />
                    ) : (
                      <div className="w-full h-32 bg-slate-100 border-b border-slate-200 flex items-center justify-center px-6">
                        <span className="font-mono text-xs font-semibold text-slate-600 tracking-wider">
                          {lesson.gradeLabel.toUpperCase()} · {getSubjectLabel(lesson.subjectId).toUpperCase()}
                        </span>
                      </div>
                    )}

                    <div className="p-5 space-y-2">
                      <div className="text-xs text-slate-500">
                        {lesson.gradeLabel} · {getSubjectLabel(lesson.subjectId)} ·{' '}
                        <Clock className="w-3 h-3 inline mr-0.5" />
                        {lesson.durationMinutes}p · {lesson.practiceQuestions.length + lesson.finalQuiz.length} câu hỏi
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900">{lesson.title}</h3>
                      <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{lesson.summary}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-teal-800">
                      {isDone ? 'Đã hoàn thành' : `+${lesson.xpReward} XP`}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const g: GradeChoice =
                            lesson.level === 'mam_non' || lesson.level === 'gdtx'
                              ? lesson.level
                              : lesson.gradeNumber || 'all';
                          onLaunchGameFromLesson(g, lesson.subjectId, lesson.id);
                        }}
                        title="Chơi trò chơi theo phạm vi bài học này"
                        className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 hover:border-teal-400 text-slate-700 text-xs font-semibold whitespace-nowrap"
                      >
                        Chơi bài này
                      </button>
                      <button
                        type="button"
                        onClick={() => openLesson(lesson)}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        {isDone ? 'Ôn tập lại' : 'Bắt đầu học'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
