import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { AiTutorView } from './components/AiTutorView.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { GamesView } from './components/GamesView.tsx';
import { HomeDashboard } from './components/HomeDashboard.tsx';
import { LearnedLogView } from './components/LearnedLogView.tsx';
import { LessonsView } from './components/LessonsView.tsx';
import { Navbar } from './components/Navbar.tsx';
import { SafetyReportModal } from './components/SafetyReportModal.tsx';
import { getUserGradeChoice } from './constants/catalog.ts';
import type {
  AppSection,
  Assignment,
  GameRecord,
  GradeChoice,
  Lesson,
  Question,
  UserProfile,
} from './types.ts';
import { apiFetch, setSessionToken } from './utils/api.ts';
import { handleLocalApiRequest } from './utils/localBackend.ts';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [initialLessonId, setInitialLessonId] = useState<string | null>(null);
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<GradeChoice>(6);
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [recentGames, setRecentGames] = useState<GameRecord[]>([]);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');

  const loadData = useCallback(async () => {
    try {
      const [profileRes, curriculumRes, recentRes, assignRes] = await Promise.all([
        apiFetch<{ user: UserProfile; authenticated?: boolean }>('/api/profile'),
        apiFetch<{ lessons: Lesson[]; questions: Question[] }>('/api/curriculum'),
        apiFetch<{ recentGames: GameRecord[] }>('/api/games/recent'),
        apiFetch<{ assignments: Assignment[] }>('/api/student/assignments'),
      ]);
      if (profileRes?.user) {
        setUser(profileRes.user);
        setAuthenticated(Boolean(profileRes.authenticated));
        setSelectedGradeFilter(getUserGradeChoice(profileRes.user));
      }
      setLessons(Array.isArray(curriculumRes?.lessons) ? curriculumRes.lessons : []);
      setQuestions(Array.isArray(curriculumRes?.questions) ? curriculumRes.questions : []);
      setRecentGames(Array.isArray(recentRes?.recentGames) ? recentRes.recentGames : []);
      setAssignments(Array.isArray(assignRes?.assignments) ? assignRes.assignments : []);
    } catch {
      try {
        const profileRes = handleLocalApiRequest<{ user: UserProfile; authenticated?: boolean }>('/api/profile');
        const curriculumRes = handleLocalApiRequest<{ lessons: Lesson[]; questions: Question[] }>('/api/curriculum');
        const recentRes = handleLocalApiRequest<{ recentGames: GameRecord[] }>('/api/games/recent');
        const assignRes = handleLocalApiRequest<{ assignments: Assignment[] }>('/api/student/assignments');
        setUser(profileRes.user);
        setAuthenticated(Boolean(profileRes.authenticated));
        setSelectedGradeFilter(getUserGradeChoice(profileRes.user));
        setLessons(curriculumRes.lessons);
        setQuestions(curriculumRes.questions);
        setRecentGames(recentRes.recentGames);
        setAssignments(assignRes.assignments);
      } catch {
        // handled by loading state
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function refreshRecentGames() {
    apiFetch<{ recentGames: GameRecord[] }>('/api/games/recent')
      .then((res) => setRecentGames(Array.isArray(res?.recentGames) ? res.recentGames : []))
      .catch(() => {});
  }

  function handleCurriculumUpdated(nextLessons: Lesson[], nextQuestions: Question[]) {
    setLessons(Array.isArray(nextLessons) ? nextLessons : []);
    setQuestions(Array.isArray(nextQuestions) ? nextQuestions : []);
  }

  function handleOpenLesson(lessonId: string, grade: GradeChoice, subject: string) {
    setSelectedGradeFilter(grade);
    setSelectedSubjectFilter(subject);
    setInitialLessonId(lessonId);
    setActiveSection('lessons');
  }

  function handleStartStudy(grade: GradeChoice, subject: string) {
    setInitialLessonId(null);
    setSelectedGradeFilter(grade);
    setSelectedSubjectFilter(subject);
    setActiveSection('lessons');
  }

  function handleStartPlay(grade: GradeChoice, subject: string) {
    setSelectedGradeFilter(grade);
    setSelectedSubjectFilter(subject);
    setActiveSection('games');
  }

  function handleUserUpdated(nextUser: UserProfile) {
    setUser(nextUser);
    setSelectedGradeFilter(getUserGradeChoice(nextUser));
  }

  function handleOpenAuth(tab: 'login' | 'register') {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }

  function handleAuthenticated(nextUser: UserProfile) {
    setUser(nextUser);
    setAuthenticated(true);
    setSelectedGradeFilter(getUserGradeChoice(nextUser));
    setSelectedSubjectFilter(nextUser.preferredSubjectId || 'all');
    setInitialLessonId(null);
    refreshRecentGames();
  }

  async function handleLogout() {
    try {
      const res = await apiFetch<{ user: UserProfile }>('/api/auth/logout', { method: 'POST' });
      setSessionToken(null);
      setAuthenticated(false);
      if (res?.user) {
        setUser(res.user);
        setSelectedGradeFilter(getUserGradeChoice(res.user));
      }
      setSelectedSubjectFilter('all');
      setInitialLessonId(null);
      refreshRecentGames();
    } catch {
      setSessionToken(null);
      setAuthenticated(false);
      void loadData();
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="font-display text-xl font-bold text-teal-800">EDUVERSE AI</div>
          <p className="text-sm text-slate-500">
            {loading ? 'Đang khởi tạo không gian học tập...' : 'Không thể tải dữ liệu từ máy chủ.'}
          </p>
          {!loading && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadData();
              }}
              className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
            >
              Thử tải lại
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/75 via-slate-50 to-emerald-50/40 flex flex-col">
      <Navbar
        activeSection={activeSection}
        user={user}
        authenticated={authenticated}
        onNavigate={(section) => {
          setInitialLessonId(null);
          setActiveSection(section);
        }}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {activeSection === 'home' && (
              <HomeDashboard
                user={user}
                lessons={lessons}
                questions={questions}
                onNavigate={setActiveSection}
                onUserUpdated={handleUserUpdated}
                onCurriculumUpdated={handleCurriculumUpdated}
                onOpenLesson={handleOpenLesson}
                onStartStudy={handleStartStudy}
                onStartPlay={handleStartPlay}
              />
            )}

            {activeSection === 'lessons' && (
              <LessonsView
                user={user}
                lessons={lessons}
                assignments={assignments}
                allQuestions={questions}
                initialLessonId={initialLessonId}
                initialGradeFilter={selectedGradeFilter}
                initialSubjectFilter={selectedSubjectFilter}
                onUserUpdated={handleUserUpdated}
                onCurriculumUpdated={handleCurriculumUpdated}
                onLaunchGameFromLesson={(grade, subject) => handleStartPlay(grade, subject)}
              />
            )}

            {activeSection === 'learned' && (
              <LearnedLogView
                user={user}
                allLessons={lessons}
                onOpenLessons={() => {
                  setInitialLessonId(null);
                  setActiveSection('lessons');
                }}
                onOpenLessonDetail={(lessonId) => {
                  setInitialLessonId(lessonId);
                  setActiveSection('lessons');
                }}
              />
            )}

            {activeSection === 'games' && (
              <GamesView
                user={user}
                lessons={lessons}
                questions={questions}
                recentGames={recentGames}
                initialGradeFilter={selectedGradeFilter}
                initialSubjectFilter={selectedSubjectFilter}
                onUserUpdated={handleUserUpdated}
                onCurriculumUpdated={handleCurriculumUpdated}
                onRefreshRecentGames={refreshRecentGames}
              />
            )}

            {activeSection === 'ai-tutor' && <AiTutorView user={user} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-5 no-print">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div>EDUVERSE AI – Thế Giới Học Tập Thông Minh · Học vui mỗi ngày – Giỏi hơn mỗi ngày</div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-teal-800 font-medium">
              <ShieldCheck className="w-4 h-4" />
              Bảo vệ dữ liệu & An toàn học sinh
            </span>
            <button
              type="button"
              onClick={() => setSafetyOpen(true)}
              className="text-slate-700 font-semibold hover:text-teal-800 underline"
            >
              Báo cáo nội dung / Hỗ trợ an toàn
            </button>
          </div>
        </div>
      </footer>

      <SafetyReportModal open={safetyOpen} onClose={() => setSafetyOpen(false)} />
      <AuthModal
        key={authModalTab}
        open={authModalOpen}
        initialTab={authModalTab}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
