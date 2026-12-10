import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Gamepad2, Sparkles } from 'lucide-react';
import {
  LESSON_IMAGES,
  SUBJECTS,
  formatGradeTitle,
  getSubjectLabel,
  getUserGradeChoice,
  matchesGradeChoice,
} from '../constants/catalog.ts';
import type { EducationLevel, GradeChoice, Lesson, Question, SubjectId, UserProfile } from '../types.ts';
import { apiFetch } from '../utils/api.ts';
import { soundFx } from '../utils/sound.ts';

interface ClassKnowledgeSelectorProps {
  user: UserProfile;
  lessons: Lesson[];
  questions: Question[];
  onUserUpdated: (user: UserProfile) => void;
  onCurriculumUpdated: (lessons: Lesson[], questions: Question[]) => void;
  onOpenLesson: (lessonId: string, grade: GradeChoice, subject: string) => void;
  onStartStudy: (grade: GradeChoice, subject: string) => void;
  onStartPlay: (grade: GradeChoice, subject: string) => void;
}

function resolveLevelFromGrade(grade: GradeChoice): EducationLevel {
  if (grade === 'mam_non') return 'mam_non';
  if (grade === 'gdtx') return 'gdtx';
  if (typeof grade === 'number') {
    if (grade <= 5) return 'tieu_hoc';
    if (grade <= 9) return 'thcs';
    return 'thpt';
  }
  return 'thcs';
}

export function ClassKnowledgeSelector({
  user,
  lessons,
  questions,
  onUserUpdated,
  onCurriculumUpdated,
  onOpenLesson,
  onStartStudy,
  onStartPlay,
}: ClassKnowledgeSelectorProps) {
  const userGrade = getUserGradeChoice(user);
  const [selectedGrade, setSelectedGrade] = useState<GradeChoice>(userGrade);
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(user.preferredSubjectId || 'toan');
  const [showGradeSwitch, setShowGradeSwitch] = useState(false);
  const [applying, setApplying] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedGrade(userGrade);
    setSelectedSubject(user.preferredSubjectId || 'toan');
    setShowGradeSwitch(false);
  }, [userGrade, user.preferredSubjectId]);

  const gradeTitle = formatGradeTitle(selectedGrade);
  const subjectTitle = getSubjectLabel(selectedSubject);
  const activeLevel = resolveLevelFromGrade(selectedGrade);

  const subjectQuestionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const sub of SUBJECTS) {
      map[sub.id] = questions.filter((q) => matchesGradeChoice(q, selectedGrade) && q.subjectId === sub.id).length;
    }
    return map;
  }, [questions, selectedGrade]);

  const matchingLessons = useMemo(
    () => lessons.filter((l) => matchesGradeChoice(l, selectedGrade) && l.subjectId === selectedSubject),
    [lessons, selectedGrade, selectedSubject]
  );

  const matchingQuestions = useMemo(
    () => questions.filter((q) => matchesGradeChoice(q, selectedGrade) && q.subjectId === selectedSubject),
    [questions, selectedGrade, selectedSubject]
  );

  async function persistProfileSelection(gradeToSave = selectedGrade, subjectToSave = selectedSubject) {
    setApplying(true);
    try {
      const nextLevel = resolveLevelFromGrade(gradeToSave);
      const nextGradeTitle = formatGradeTitle(gradeToSave);
      const nextGradeLabel =
        typeof gradeToSave === 'number'
          ? user.gradeNumber === gradeToSave && user.gradeLabel.startsWith(`Lớp ${gradeToSave}`)
            ? user.gradeLabel
            : `Lớp ${gradeToSave}`
          : nextGradeTitle;

      const res = await apiFetch<{ user: UserProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          level: nextLevel,
          gradeNumber: typeof gradeToSave === 'number' ? gradeToSave : 0,
          gradeLabel: nextGradeLabel,
          preferredSubjectId: subjectToSave,
        }),
      });
      onUserUpdated(res.user);
    } finally {
      setApplying(false);
    }
  }

  async function handleGenerateStudyPack() {
    soundFx.click();
    setGenerating(true);
    setGenError(null);
    try {
      const res = await apiFetch<{
        allLessons: Lesson[];
        allQuestions: Question[];
      }>('/api/ai/generate-study-pack', {
        method: 'POST',
        body: JSON.stringify({
          gradeNumber: typeof selectedGrade === 'number' ? selectedGrade : undefined,
          gradeLabel: gradeTitle,
          level: activeLevel,
          subjectId: selectedSubject,
          subjectLabel: subjectTitle,
        }),
      });
      soundFx.correct();
      onCurriculumUpdated(res.allLessons, res.allQuestions);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Chưa thể tạo thêm bài học lúc này.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleOpenSpecificLesson(lessonId: string) {
    soundFx.click();
    await persistProfileSelection();
    onOpenLesson(lessonId, selectedGrade, selectedSubject);
  }

  async function handleStudyAll() {
    soundFx.click();
    await persistProfileSelection();
    onStartStudy(selectedGrade, selectedSubject);
  }

  async function handlePlayNow() {
    soundFx.click();
    await persistProfileSelection();
    onStartPlay(selectedGrade, selectedSubject);
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-teal-800">Khối đang học: {gradeTitle}</span>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setShowGradeSwitch((prev) => !prev);
              }}
              className="font-semibold text-slate-600 hover:text-teal-700 underline py-1"
            >
              {showGradeSwitch ? 'Đóng' : 'Đổi lớp'}
            </button>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
            Học & Chơi kiến thức {gradeTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Toàn bộ bài học và câu đố trò chơi được lọc gọn đúng chương trình {gradeTitle}.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 w-full md:w-auto">
          {showGradeSwitch && (
            <div className="w-full sm:w-44">
              <label htmlFor="select-grade" className="block text-[11px] font-semibold text-slate-500 mb-1">
                Chuyển khối lớp
              </label>
              <select
                id="select-grade"
                value={String(selectedGrade)}
                onChange={(e) => {
                  soundFx.click();
                  const val = e.target.value;
                  const nextGrade: GradeChoice = val === 'mam_non' || val === 'gdtx' ? val : Number(val);
                  setSelectedGrade(nextGrade);
                  setGenError(null);
                  setShowGradeSwitch(false);
                  void persistProfileSelection(nextGrade, selectedSubject);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="mam_non">Mầm non</option>
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
                  <option key={g} value={g}>
                    Lớp {g}
                  </option>
                ))}
                <option value="gdtx">Giáo dục thường xuyên</option>
              </select>
            </div>
          )}

          <div className="w-full sm:w-64">
            <label htmlFor="select-subject" className="block text-[11px] font-semibold text-slate-500 mb-1">
              Chọn môn học {gradeTitle}
            </label>
            <select
              id="select-subject"
              value={selectedSubject}
              onChange={(e) => {
                soundFx.click();
                const nextSub = e.target.value as SubjectId;
                setSelectedSubject(nextSub);
                setGenError(null);
                void persistProfileSelection(selectedGrade, nextSub);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {SUBJECTS.map((sub) => {
                const count = subjectQuestionCounts[sub.id] || 0;
                return (
                  <option key={sub.id} value={sub.id}>
                    {sub.label} {count > 0 ? `(${count} câu đố)` : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      {matchingLessons.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matchingLessons.slice(0, 2).map((lesson) => {
            const thumb = LESSON_IMAGES[lesson.subjectId];
            return (
              <div
                key={lesson.id}
                className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden flex items-stretch"
              >
                {thumb && (
                  <img
                    src={thumb}
                    alt={lesson.title}
                    referrerPolicy="no-referrer"
                    className="w-28 sm:w-32 object-cover border-r border-slate-200 shrink-0"
                  />
                )}
                <div className="p-4 flex flex-col justify-between gap-2.5 flex-1">
                  <div>
                    <div className="text-[11px] text-slate-500">
                      {lesson.gradeLabel} · {getSubjectLabel(lesson.subjectId)} · {lesson.durationMinutes} phút
                    </div>
                    <div className="font-display font-bold text-slate-900 text-sm sm:text-base mt-0.5">
                      {lesson.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={applying}
                    onClick={() => handleOpenSpecificLesson(lesson.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold w-fit"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Học bài này
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            Chưa có bài học dựng sẵn cho <strong className="text-slate-900">{subjectTitle} – {gradeTitle}</strong>. Bấm để tạo nhanh 1 bài học + 6 câu đố.
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateStudyPack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generating ? 'Đang tạo...' : `Tạo bài ${subjectTitle} ${gradeTitle}`}
          </button>
        </div>
      )}

      {genError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{genError}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          {gradeTitle} · {subjectTitle}: {matchingLessons.length} bài học · {matchingQuestions.length} câu đố
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={applying}
            onClick={handleStudyAll}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold whitespace-nowrap"
          >
            Xem bài học {subjectTitle}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={handlePlayNow}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Gamepad2 className="w-4 h-4 text-amber-300" />
            Chơi câu đố {subjectTitle} {gradeTitle}
          </button>
        </div>
      </div>
    </section>
  );
}
