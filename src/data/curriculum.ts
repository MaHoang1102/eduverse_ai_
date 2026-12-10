import type { Assignment, GameRecord, Lesson, Question, UserProfile } from '../types.ts';
import { SYLLABUS_LESSONS, SYLLABUS_QUESTIONS } from './syllabus/index.ts';

export const LESSONS: Lesson[] = SYLLABUS_LESSONS;

export const QUESTIONS: Question[] = SYLLABUS_QUESTIONS;

export const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: 'assign_1',
    title: 'Đề kiểm tra SGK Toán 6: Tập hợp, Chia hết & Phân số (6 câu)',
    classId: 'class_6a',
    subjectId: 'toan',
    dueDate: '2026-12-12',
    questionIds: [
      'q_g6_toan_b1_1',
      'q_g6_toan_b1_2',
      'q_g6_toan_b1_3',
      'q_g6_toan_b2_1',
      'q_g6_toan_b2_2',
      'q_g6_toan_b3_1',
    ],
    createdBy: 'teacher_lan_huong',
    type: 'homework',
    completedBy: [
      {
        studentId: 'student_gia_bao',
        studentName: 'Nguyễn Gia Bảo',
        score: 100,
        submittedAt: '2026-12-03T14:20:00.000Z',
      },
    ],
  },
  {
    id: 'assign_2',
    title: 'Đề kiểm tra 15 phút SGK KHTN 6: Đo lường, Chất & Tế bào (6 câu)',
    classId: 'class_6a',
    subjectId: 'khtn',
    dueDate: '2026-12-14',
    questionIds: [
      'q_g6_khtn_b1_1',
      'q_g6_khtn_b1_2',
      'q_g6_khtn_b2_1',
      'q_g6_khtn_b2_2',
      'q_g6_khtn_b3_1',
      'q_g6_khtn_b4_1',
    ],
    createdBy: 'teacher_lan_huong',
    type: 'exam',
    completedBy: [],
  },
];

export const INITIAL_USER: UserProfile = {
  id: 'student_6a',
  username: 'hocsinh6a',
  displayName: 'bạn',
  role: 'student',
  avatarId: 'owl',
  classId: 'class_6a',
  level: 'thcs',
  gradeNumber: 6,
  gradeLabel: 'Lớp 6A',
  preferredSubjectId: 'toan',
  xp: 480,
  studyLevel: 5,
  streakDays: 6,
  bricks: 7,
  badges: [
    {
      id: 'badge_starter',
      name: 'Nhà Thám Hiểm Khởi Đầu',
      description: 'Hoàn thành bài học đầu tiên trên EDUVERSE AI',
      earnedAt: '2026-11-28',
    },
    {
      id: 'badge_math_star',
      name: 'Ngôi Sao Toán Học',
      description: 'Đạt độ chính xác trên 85% môn Toán học',
      earnedAt: '2026-12-01',
    },
  ],
  cityBuildings: [
    {
      id: 'library',
      name: 'Thư viện Tri Thức',
      description: 'Mở khóa kho sách tương tác và huy hiệu đọc hiểu.',
      costBricks: 3,
      unlocked: true,
      tier: 1,
    },
    {
      id: 'observatory',
      name: 'Đài Thiên Văn Xanh',
      description: 'Quan sát Hệ Mặt Trời và các chòm sao qua từng bài học KHTN.',
      costBricks: 5,
      unlocked: true,
      tier: 2,
    },
    {
      id: 'science_lab',
      name: 'Phòng Thí Nghiệm Sáng Tạo',
      description: 'Nâng cấp thiết bị an toàn cho Nhà khoa học nhí.',
      costBricks: 8,
      unlocked: false,
      tier: 3,
    },
    {
      id: 'eco_garden',
      name: 'Vườn Sinh Thái Năng Lượng',
      description: 'Trồng cây quang hợp và tạo điện mặt trời cho thành phố.',
      costBricks: 12,
      unlocked: false,
      tier: 4,
    },
    {
      id: 'art_theater',
      name: 'Nhà Hát Ngôn Từ & Nghệ Thuật',
      description: 'Sân khấu kể chuyện song ngữ Anh - Việt và trưng bày tranh.',
      costBricks: 15,
      unlocked: false,
      tier: 5,
    },
    {
      id: 'light_bridge',
      name: 'Cầu Ánh Sáng Kết Nối',
      description: 'Biểu tượng hoàn thành hành trình học tập xuất sắc.',
      costBricks: 20,
      unlocked: false,
      tier: 6,
    },
  ],
  completedLessonIds: ['lesson_g5_toan_b1', 'lesson_g4_toan_b1'],
  studyMinutesToday: 34,
  weeklyMinutes: [25, 40, 30, 45, 35, 50, 34],
  subjectStats: {
    toan: {
      subjectId: 'toan',
      correct: 14,
      total: 16,
      xpEarned: 220,
    },
    khtn: {
      subjectId: 'khtn',
      correct: 9,
      total: 11,
      xpEarned: 150,
    },
    tieng_anh: {
      subjectId: 'tieng_anh',
      correct: 7,
      total: 10,
      xpEarned: 110,
    },
  },
};

export const INITIAL_RECENT_GAMES: GameRecord[] = [
  {
    id: 'gs_seed_1',
    userId: 'student_6a',
    displayName: 'bạn',
    gameId: 'arena-duel',
    gameTitle: 'Đấu trường tri thức',
    difficulty: 'medium',
    score: 140,
    correctCount: 5,
    totalCount: 6,
    xpEarned: 150,
    playedAt: '2026-12-04T08:15:00.000Z',
  },
];
