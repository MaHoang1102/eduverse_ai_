import { useEffect, useState } from 'react';
import { ArrowRight, Award, BookCheck, CheckCircle2, Clock, Download, Gamepad2, Printer } from 'lucide-react';
import { getLevelLabel, getSubjectLabel } from '../constants/catalog.ts';
import type { GameRecord, Lesson, SubmittedAssignmentSummary, UserProfile } from '../types.ts';
import { apiFetch } from '../utils/api.ts';
import { exportToCsv, printPage } from '../utils/exportCsv.ts';
import { AvatarBadge } from './AvatarBadge.tsx';

interface LearnedLogViewProps {
  user: UserProfile;
  allLessons: Lesson[];
  onOpenLessons: () => void;
  onOpenLessonDetail?: (lessonId: string) => void;
}

export function LearnedLogView({ user, allLessons, onOpenLessons, onOpenLessonDetail }: LearnedLogViewProps) {
  const [completedLessons, setCompletedLessons] = useState<Lesson[]>([]);
  const [userGames, setUserGames] = useState<GameRecord[]>([]);
  const [submittedAssignments, setSubmittedAssignments] = useState<SubmittedAssignmentSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{
      completedLessons: Lesson[];
      userGames: GameRecord[];
      submittedAssignments: SubmittedAssignmentSummary[];
    }>('/api/learning-summary')
      .then((res) => {
        setCompletedLessons(res.completedLessons);
        setUserGames(res.userGames);
        setSubmittedAssignments(res.submittedAssignments);
      })
      .finally(() => setLoading(false));
  }, [user.xp, user.completedLessonIds.length]);

  const subjectStats = Object.values(user.subjectStats);
  const totalQuestions = subjectStats.reduce((sum, s) => sum + s.total, 0);
  const totalCorrect = subjectStats.reduce((sum, s) => sum + s.correct, 0);
  const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const dayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const maxMinutes = Math.max(60, ...user.weeklyMinutes);

  function handleExportCsv() {
    exportToCsv(
      'eduverse-bang-thong-tin-da-hoc.csv',
      ['Loại hoạt động', 'Tên bài học / Trò chơi', 'Lớp / Môn', 'Kết quả / XP'],
      [
        ...completedLessons.map((l) => [
          'Bài học đã hoàn thành',
          l.title,
          `${l.gradeLabel} - ${getSubjectLabel(l.subjectId)}`,
          `+${l.xpReward} XP`,
        ]),
        ...userGames.map((g) => [
          'Trò chơi tri thức',
          g.gameTitle,
          `${g.correctCount}/${g.totalCount} câu đúng`,
          `${g.score} điểm (+${g.xpEarned} XP)`,
        ]),
      ]
    );
  }

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Đang tổng hợp bảng thông tin đã học...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <AvatarBadge avatarId={user.avatarId} size="lg" alt={user.displayName} />
          <div>
            <div className="text-xs text-slate-500">
              Bảng thông tin đã học · {getLevelLabel(user.level)} · {user.gradeLabel}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Nhật ký Kiến thức đã học của {user.displayName}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Tổng hợp toàn bộ bài học, khái niệm đã nắm vững, điểm môn học và lịch sử trò chơi trí tuệ.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            Xuất bảng đã học (.csv)
          </button>
          <button
            type="button"
            onClick={printPage}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Printer className="w-4 h-4" />
            In / Lưu PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Bài học đã hoàn thành</div>
          <div className="font-mono text-2xl font-bold text-teal-800 tabular-nums mt-1">
            {completedLessons.length} / {allLessons.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Câu trả lời đúng</div>
          <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {totalCorrect}/{totalQuestions} ({accuracy}%)
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Thời gian học hôm nay</div>
          <div className="font-mono text-2xl font-bold text-indigo-700 tabular-nums mt-1">
            {user.studyMinutesToday} phút
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Điểm tích lũy & Chuỗi</div>
          <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {user.xp} XP · {user.streakDays}d
          </div>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookCheck className="w-5 h-5 text-teal-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Nội dung kiến thức đã học xong ({completedLessons.length} bài)
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenLessons}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:underline no-print"
          >
            Khám phá thêm bài học {user.gradeLabel}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {completedLessons.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Bạn chưa hoàn thành bài học nào trong phiên này. Hãy chọn một bài học thuộc chương trình {user.gradeLabel} để ghi nhận kiến thức đầu tiên!
            </p>
            <button
              type="button"
              onClick={onOpenLessons}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold"
            >
              Mở Kho bài học {user.gradeLabel}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedLessons.map((lesson) => (
              <article
                key={lesson.id}
                className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-teal-800">
                      {lesson.gradeLabel} · {getSubjectLabel(lesson.subjectId)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đã hoàn thành
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{lesson.title}</h3>
                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="font-semibold text-slate-700">Kiến thức đã nắm được:</div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {lesson.keyConcepts.map((kc, idx) => (
                        <li key={idx}>{kc}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {onOpenLessonDetail && (
                  <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-xs no-print">
                    <span className="font-mono text-slate-500">{lesson.durationMinutes} phút học</span>
                    <button
                      type="button"
                      onClick={() => onOpenLessonDetail(lesson.id)}
                      className="font-semibold text-teal-800 hover:underline"
                    >
                      Ôn lại bài này
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Tổng hợp theo từng môn học</h2>
          {subjectStats.length === 0 ? (
            <p className="text-sm text-slate-500">
              Chưa có dữ liệu trả lời câu hỏi theo môn. Hãy làm bài kiểm tra hoặc chơi trò chơi tri thức để cập nhật!
            </p>
          ) : (
            <div className="space-y-3">
              {subjectStats.map((stat) => {
                const pct = Math.round((stat.correct / Math.max(1, stat.total)) * 100);
                return (
                  <div key={stat.subjectId} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-800">{getSubjectLabel(stat.subjectId)}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {pct}% chính xác ({stat.correct}/{stat.total} câu) · {stat.xpEarned} XP
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-teal-700 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {submittedAssignments.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold text-slate-700">Bài tập lớp đã nộp</div>
              {submittedAssignments.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between text-xs"
                >
                  <span className="font-medium text-slate-800">{sub.title}</span>
                  <span className="font-mono font-bold text-teal-800">{sub.score}/100</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">Thời gian học tập 7 ngày gần nhất</h2>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
            {user.weeklyMinutes.map((mins, idx) => {
              const heightPct = Math.round((mins / maxMinutes) * 100);
              return (
                <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-xs text-slate-600 tabular-nums">{mins}p</span>
                  <div className="w-full max-w-10 bg-slate-100 rounded-t-lg h-24 flex items-end overflow-hidden">
                    <div className="w-full bg-teal-700 rounded-t-lg" style={{ height: `${Math.max(8, heightPct)}%` }} />
                  </div>
                  <span className="text-xs font-medium text-slate-500">{dayLabels[idx]}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-indigo-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Trò chơi giáo dục đã hoàn thành ({userGames.length})
            </h2>
          </div>

          {userGames.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có lượt chơi nào được lưu.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                    <th className="pb-2 font-medium">Trò chơi</th>
                    <th className="pb-2 font-medium">Độ khó</th>
                    <th className="pb-2 font-medium text-right">Đúng</th>
                    <th className="pb-2 font-medium text-right">Điểm / XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userGames.map((game) => (
                    <tr key={game.id}>
                      <td className="py-2.5 font-medium text-slate-900">{game.gameTitle}</td>
                      <td className="py-2.5 text-xs text-slate-600">
                        {game.difficulty === 'hard'
                          ? 'Khó'
                          : game.difficulty === 'medium'
                            ? 'Trung bình'
                            : 'Dễ'}
                      </td>
                      <td className="py-2.5 text-right font-mono text-xs tabular-nums">
                        {game.correctCount}/{game.totalCount}
                      </td>
                      <td className="py-2.5 text-right font-mono text-xs font-semibold text-teal-800 tabular-nums">
                        {game.score} đ (+{game.xpEarned} XP)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Huy hiệu thành tích ({user.badges.length})
            </h2>
          </div>
          <div className="space-y-2.5">
            {user.badges.map((badge) => (
              <div key={badge.id} className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <div className="text-sm font-bold text-amber-950">{badge.name}</div>
                <p className="text-xs text-amber-900 mt-0.5">{badge.description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
