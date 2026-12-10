import { useState } from 'react';
import { Award, BookOpen, Flame, Gamepad2, Sparkles } from 'lucide-react';
import { AVATARS, SCENE_IMAGES, getLevelLabel, getSubjectLabel, getUserGradeChoice, matchesGradeChoice } from '../constants/catalog.ts';
import type { AppSection, GradeChoice, Lesson, Question, UserProfile } from '../types.ts';
import { apiFetch } from '../utils/api.ts';
import { soundFx } from '../utils/sound.ts';
import { AvatarBadge } from './AvatarBadge.tsx';
import { ClassKnowledgeSelector } from './ClassKnowledgeSelector.tsx';

interface HomeDashboardProps {
  user: UserProfile;
  lessons: Lesson[];
  questions: Question[];
  onNavigate: (section: AppSection) => void;
  onUserUpdated: (user: UserProfile) => void;
  onCurriculumUpdated: (lessons: Lesson[], questions: Question[]) => void;
  onOpenLesson: (lessonId: string, grade: GradeChoice, subject: string) => void;
  onStartStudy: (grade: GradeChoice, subject: string) => void;
  onStartPlay: (grade: GradeChoice, subject: string, lessonId?: string) => void;
}

export function HomeDashboard({
  user,
  lessons = [],
  questions = [],
  onNavigate,
  onUserUpdated,
  onCurriculumUpdated,
  onOpenLesson,
  onStartStudy,
  onStartPlay,
}: HomeDashboardProps) {
  const [updatingAvatar, setUpdatingAvatar] = useState(false);

  const safeLessons = Array.isArray(lessons) ? lessons : [];
  const completedIds = Array.isArray(user?.completedLessonIds) ? user.completedLessonIds : [];
  const userGrade = getUserGradeChoice(user);
  const nextLesson =
    safeLessons.find(
      (l) =>
        matchesGradeChoice(l, userGrade) &&
        l.subjectId === (user?.preferredSubjectId || 'toan') &&
        !completedIds.includes(l.id)
    ) ||
    safeLessons.find((l) => matchesGradeChoice(l, userGrade) && !completedIds.includes(l.id)) ||
    safeLessons.find((l) => matchesGradeChoice(l, userGrade));

  async function selectAvatar(avatarId: string) {
    soundFx.click();
    setUpdatingAvatar(true);
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ avatarId }),
      });
      onUserUpdated(res.user);
    } finally {
      setUpdatingAvatar(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <AvatarBadge avatarId={user.avatarId} size="lg" alt={user.displayName} />
              <div>
                <div className="text-xs text-slate-500">
                  {getLevelLabel(user.level)} · {user.gradeLabel}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                  Xin chào, {user.displayName}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {AVATARS.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  disabled={updatingAvatar}
                  onClick={() => selectAvatar(av.id)}
                  title={`Chọn nhân vật ${av.name}`}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    user.avatarId === av.id
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-teal-400'
                  }`}
                >
                  {av.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">Kinh nghiệm</div>
              <div className="font-mono text-lg font-bold text-teal-800 tabular-nums">{user.xp} XP</div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">Cấp độ</div>
              <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">Cấp {user.studyLevel}</div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">Chuỗi học</div>
              <div className="font-mono text-lg font-bold text-amber-700 tabular-nums flex items-center gap-1">
                <Flame className="w-4 h-4 text-amber-600" />
                {user.streakDays} ngày
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">Gạch Tri Thức</div>
              <div className="font-mono text-lg font-bold text-indigo-700 tabular-nums">{user.bricks} viên</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 relative bg-slate-900 text-white flex flex-col justify-end min-h-44">
          <img
            src={SCENE_IMAGES.homeHero}
            alt="Thế giới học tập thông minh EDUVERSE AI"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="relative bg-gradient-to-t from-slate-950/95 via-slate-900/75 to-slate-900/20 p-5 space-y-2.5 h-full flex flex-col justify-end">
            {nextLesson && (
              <>
                <div className="text-[11px] font-medium text-teal-300">
                  Gợi ý tiếp theo · {nextLesson.gradeLabel} · {getSubjectLabel(nextLesson.subjectId)}
                </div>
                <div className="font-display text-base font-bold leading-snug">{nextLesson.title}</div>
                <button
                  type="button"
                  onClick={() => onOpenLesson(nextLesson.id, userGrade, nextLesson.subjectId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold w-fit"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Học bài này
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <ClassKnowledgeSelector
        user={user}
        lessons={safeLessons}
        questions={Array.isArray(questions) ? questions : []}
        onUserUpdated={onUserUpdated}
        onCurriculumUpdated={onCurriculumUpdated}
        onOpenLesson={onOpenLesson}
        onStartStudy={onStartStudy}
        onStartPlay={onStartPlay}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => {
            soundFx.click();
            onNavigate('games');
          }}
          className="text-left bg-white border border-slate-200 hover:border-teal-500 hover:shadow-sm hover:-translate-y-0.5 rounded-2xl overflow-hidden transition-all flex items-center gap-4 p-4 min-h-[92px]"
        >
          <img
            src={SCENE_IMAGES.gameArena}
            alt="17 Trò chơi Trí tuệ"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-xl object-cover shrink-0"
          />
          <div>
            <div className="flex items-center gap-1.5 font-display font-bold text-slate-900">
              <Gamepad2 className="w-4 h-4 text-teal-700" />
              17 Trò chơi Trí tuệ
            </div>
            <p className="text-xs text-slate-600 mt-1">Trắc nghiệm, Điền từ, Sắp xếp, Ghép đôi & Phòng Lab.</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.click();
            onNavigate('ai-tutor');
          }}
          className="text-left bg-white border border-slate-200 hover:border-teal-500 hover:shadow-sm hover:-translate-y-0.5 rounded-2xl overflow-hidden transition-all flex items-center gap-4 p-4 min-h-[92px]"
        >
          <img
            src={SCENE_IMAGES.owlMascot}
            alt="AI Gia sư Cú Trí Tuệ"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-xl object-cover shrink-0"
          />
          <div>
            <div className="flex items-center gap-1.5 font-display font-bold text-slate-900">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Hỏi AI Gia sư
            </div>
            <p className="text-xs text-slate-600 mt-1">Gửi câu hỏi hoặc ảnh bài tập để Cú Trí Tuệ hướng dẫn.</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFx.click();
            onNavigate('learned');
          }}
          className="text-left bg-white border border-slate-200 hover:border-teal-500 hover:shadow-sm hover:-translate-y-0.5 rounded-2xl overflow-hidden transition-all flex items-center gap-4 p-4 min-h-[92px]"
        >
          <img
            src={SCENE_IMAGES.knowledgeCity}
            alt="Nhật ký đã học và Huy hiệu"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-xl object-cover shrink-0"
          />
          <div>
            <div className="flex items-center gap-1.5 font-display font-bold text-slate-900">
              <Award className="w-4 h-4 text-indigo-600" />
              Đã học & Huy hiệu ({Array.isArray(user?.badges) ? user.badges.length : 0})
            </div>
            <p className="text-xs text-slate-600 mt-1">Xem tiến độ, bài đã xong và xuất báo cáo CSV/PDF.</p>
          </div>
        </button>
      </div>
    </div>
  );
}
