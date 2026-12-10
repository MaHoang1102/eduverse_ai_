export type EducationLevel = 'mam_non' | 'tieu_hoc' | 'thcs' | 'thpt' | 'gdtx';

export type SubjectId =
  | 'toan'
  | 'ngu_van'
  | 'tieng_anh'
  | 'khtn'
  | 'vat_ly'
  | 'hoa_hoc'
  | 'sinh_hoc'
  | 'lich_su'
  | 'dia_ly'
  | 'tin_hoc'
  | 'gdcd'
  | 'ky_nang_song'
  | 'nghe_thuat';

export type SimulationType = 'fractions' | 'solar' | 'ph_lab' | 'circuit' | 'grammar' | 'water_cycle';

export interface Question {
  id: string;
  subjectId: SubjectId;
  level: EducationLevel;
  gradeNumber?: number;
  lessonId?: string;
  lessonTitle?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
}

export interface VideoScene {
  time: string;
  caption: string;
  visualCue: string;
}

export interface Lesson {
  id: string;
  title: string;
  lessonNumber?: number;
  textbookRef?: string;
  subjectId: SubjectId;
  level: EducationLevel;
  gradeNumber?: number;
  gradeLabel: string;
  durationMinutes: number;
  summary: string;
  keyConcepts: string[];
  realWorldExample: string;
  videoScriptTitle: string;
  videoScenes: VideoScene[];
  simulationType: SimulationType;
  practiceQuestions: Question[];
  finalQuiz: Question[];
  xpReward: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  earnedAt: string;
}

export interface CityBuilding {
  id: string;
  name: string;
  description: string;
  costBricks: number;
  unlocked: boolean;
  tier: number;
}

export interface SubjectStat {
  subjectId: string;
  correct: number;
  total: number;
  xpEarned: number;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  role: 'student' | 'teacher' | 'parent';
  avatarId: string;
  classId: string;
  level: EducationLevel;
  gradeNumber: number;
  gradeLabel: string;
  preferredSubjectId?: SubjectId;
  xp: number;
  studyLevel: number;
  streakDays: number;
  bricks: number;
  badges: Badge[];
  cityBuildings: CityBuilding[];
  completedLessonIds: string[];
  studyMinutesToday: number;
  weeklyMinutes: number[];
  subjectStats: Record<string, SubjectStat>;
}

export interface GameRecord {
  id: string;
  userId: string;
  displayName: string;
  gameId: string;
  gameTitle: string;
  difficulty: 'easy' | 'medium' | 'hard';
  score: number;
  correctCount: number;
  totalCount: number;
  xpEarned: number;
  playedAt: string;
}

export interface AssignmentCompletion {
  studentId: string;
  studentName: string;
  score: number;
  submittedAt: string;
}

export interface Assignment {
  id: string;
  title: string;
  classId: string;
  subjectId: SubjectId;
  dueDate: string;
  questionIds: string[];
  createdBy: string;
  type: 'homework' | 'exam';
  completedBy: AssignmentCompletion[];
}

export interface SubmittedAssignmentSummary {
  id: string;
  title: string;
  subjectId: SubjectId;
  score: number;
  submittedAt: string;
}

export interface GameDefinition {
  id: string;
  title: string;
  category: string;
  description: string;
  howToPlay: string;
  xpNote: string;
}

export type AppSection = 'home' | 'lessons' | 'learned' | 'games' | 'ai-tutor';

export type GradeChoice = 'all' | 'mam_non' | 'gdtx' | number;

