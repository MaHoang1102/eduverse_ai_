import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Gamepad2, Sparkles } from 'lucide-react';
import { LESSON_IMAGES, SUBJECTS, getSubjectLabel } from '../constants/catalog.ts';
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

function formatGradeTitle(grade: GradeChoice): string {
  if (grade === 'mam_non') return 'Mầm non';
  if (grade === 'gdtx') return 'GDTX';
  if (typeof grade === 'number') return `Lớp ${grade}`;
  return 'Tất cả lớp';
}

function matchesGradeItem(item: { level: EducationLevel; gradeNumber?: number }, grade: GradeChoice): boolean {
  if (grade === 'all') return true;
  if (grade === 'mam_non' || grade === 'gdtx') return item.level === grade;
  return item.gradeNumber === grade;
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
  const [selectedGrade, setSelectedGrade] = useState<GradeChoice>(
    user.level === 'mam_non' ? 'mam_non' : user.level === 'gdtx' ? 'gdtx' : user.gradeNumber || 6
  );
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(user.preferredSubjectId || 'toan');
  const [applying, setApplying] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const gradeTitle = formatGradeTitle(selectedGrade);
  const subjectTitle = getSubjectLabel(selectedSubject);
  const activeLevel = resolveLevelFromGrade(selectedGrade);

  const subjectQuestionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const sub of SUBJECTS) {
      map[sub.id] = questions.filter((q) => matchesGradeItem(q, selectedGrade) && q.subjectId === sub.id).length;
    }
    return map;
  }, [questions, selectedGrade]);

  const matchingLessons = useMemo(
    () => lessons.filter((l) => matchesGradeItem(l, selectedGrade) && l.subjectId === selectedSubject),
    [lessons, selectedGrade, selectedSubject]
  );

  const matchingQuestions = useMemo(
    () => questions.filter((q) => matchesGradeItem(q, selectedGrade) && q.subjectId === selectedSubject),
    [questions, selectedGrade, selectedSubject]
  );

  async function persistProfileSelection() {
    setApplying(true);
    try {
      const nextGradeLabel =
        typeof selectedGrade === 'number'
          ? user.gradeNumber === selectedGrade && user.gradeLabel.startsWith(`Lớp ${selectedGrade}`)
            ? user.gradeLabel
            : `Lớp ${selectedGrade}`
          : gradeTitle;

      const res = await apiFetch<{ user: UserProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          level: activeLevel,
          gradeNumber: typeof selectedGrade === 'number' ? selectedGrade : 0,
          gradeLabel: nextGradeLabel,
          preferredSubjectId: selectedSubject,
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
            Chọn Lớp & Môn học để Học và Chơi
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Chọn lớp và môn bạn muốn học — bài học và câu đố trò chơi sẽ tự động lọc đúng chủ đề đó.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto md:min-w-[420px]">
          <div>
            <label htmlFor="select-grade" className="block text-[11px] font-semibold text-slate-500 mb-1">
              1. Chọn lớp học
            </label>
            <select
              id="select-grade"
              value={String(selectedGrade)}
              onChange={(e) => {
                soundFx.click();
                const val = e.target.value;
                setSelectedGrade(val === 'mam_non' || val === 'gdtx' ? val : Number(val));
                setGenError(null);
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

          <div>
            <label htmlFor="select-subject" className="block text-[11px] font-semibold text-slate-500 mb-1">
              2. Chọn môn học
            </label>
            <select
              id="select-subject"
              value={selectedSubject}
              onChange={(e) => {
                soundFx.click();
                setSelectedSubject(e.target.value as SubjectId);
                setGenError(null);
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold whitespace-nowrap"
          >
            Xem bài học {subjectTitle}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={handlePlayNow}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Gamepad2 className="w-4 h-4 text-amber-300" />
            Chơi câu đố {subjectTitle} {gradeTitle}
          </button>
        </div>
      </div>
    </section>
  );
}
