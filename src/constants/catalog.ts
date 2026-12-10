import type { EducationLevel, GameDefinition, GradeChoice, SubjectId, UserProfile } from '../types.ts';

export const EDUCATION_LEVELS: Array<{ id: EducationLevel; label: string; ageRange: string }> = [
  { id: 'mam_non', label: 'Mầm non', ageRange: '3 – 5 tuổi' },
  { id: 'tieu_hoc', label: 'Tiểu học', ageRange: 'Lớp 1 – 5' },
  { id: 'thcs', label: 'THCS', ageRange: 'Lớp 6 – 9' },
  { id: 'thpt', label: 'THPT', ageRange: 'Lớp 10 – 12' },
  { id: 'gdtx', label: 'Giáo dục thường xuyên', ageRange: 'Mọi lứa tuổi' },
];

export const SUBJECTS: Array<{ id: SubjectId; label: string; shortCode: string }> = [
  { id: 'toan', label: 'Toán học', shortCode: 'TOAN' },
  { id: 'ngu_van', label: 'Tiếng Việt & Ngữ văn', shortCode: 'VAN' },
  { id: 'tieng_anh', label: 'Tiếng Anh', shortCode: 'ENG' },
  { id: 'khtn', label: 'Khoa học tự nhiên', shortCode: 'KHTN' },
  { id: 'vat_ly', label: 'Vật lý', shortCode: 'LY' },
  { id: 'hoa_hoc', label: 'Hóa học', shortCode: 'HOA' },
  { id: 'sinh_hoc', label: 'Sinh học', shortCode: 'SINH' },
  { id: 'lich_su', label: 'Lịch sử', shortCode: 'SU' },
  { id: 'dia_ly', label: 'Địa lý', shortCode: 'DIA' },
  { id: 'tin_hoc', label: 'Tin học', shortCode: 'TIN' },
  { id: 'gdcd', label: 'Giáo dục công dân', shortCode: 'GDCD' },
  { id: 'ky_nang_song', label: 'Kỹ năng sống', shortCode: 'KNS' },
  { id: 'nghe_thuat', label: 'Nghệ thuật', shortCode: 'ART' },
];

export function getSubjectLabel(id: string): string {
  return SUBJECTS.find((s) => s.id === id)?.label || id;
}

export function getLevelLabel(id: string): string {
  return EDUCATION_LEVELS.find((l) => l.id === id)?.label || id;
}

export function getUserGradeChoice(user?: Pick<UserProfile, 'level' | 'gradeNumber'> | null): GradeChoice {
  if (!user) return 6;
  if (user.level === 'mam_non') return 'mam_non';
  if (user.level === 'gdtx') return 'gdtx';
  if (typeof user.gradeNumber === 'number' && user.gradeNumber >= 1 && user.gradeNumber <= 12) {
    return user.gradeNumber;
  }
  return 6;
}

export function formatGradeTitle(grade: GradeChoice): string {
  if (grade === 'mam_non') return 'Mầm non';
  if (grade === 'gdtx') return 'GDTX';
  if (typeof grade === 'number') return `Lớp ${grade}`;
  return 'Tất cả lớp';
}

export function matchesGradeChoice(
  item: { level: EducationLevel; gradeNumber?: number },
  grade: GradeChoice
): boolean {
  if (grade === 'all') return true;
  if (grade === 'mam_non' || grade === 'gdtx') return item.level === grade;
  return item.gradeNumber === grade;
}

export const AVATARS = [
  {
    id: 'owl',
    name: 'Cú Trí Tuệ',
    tagline: 'Thông thái & kiên nhẫn',
    image: '/src/assets/images/mascot_owl_tutor_1796445418400.jpg',
  },
  { id: 'fox', name: 'Cáo Nhanh Nhẹn', tagline: 'Tư duy nhạy bén', accent: '#D97706' },
  { id: 'cat', name: 'Mèo Sáng Tạo', tagline: 'Khéo léo & giàu ý tưởng', accent: '#0D9488' },
  { id: 'panda', name: 'Gấu Trúc Khoa Học', tagline: 'Bình tĩnh & tỉ mỉ', accent: '#2563EB' },
];

export const GAMES: GameDefinition[] = [
  {
    id: 'arena-duel',
    title: 'Đấu trường tri thức',
    category: 'Đối kháng',
    description: 'Thi đấu trực tiếp trả lời câu hỏi cùng đối thủ AI thông minh theo từng hiệp.',
    howToPlay: 'Chọn cấp độ, trả lời nhanh và chính xác hơn đối thủ qua 6 lượt đấu để giành cúp vô địch.',
    xpNote: '+10 XP mỗi câu đúng · +100 XP chiến thắng',
  },
  {
    id: 'obstacle-run',
    title: 'Vượt chướng ngại vật',
    category: 'Phiêu lưu',
    description: 'Giải đúng thử thách để nhảy qua 6 chướng ngại vật và tiến về đích.',
    howToPlay: 'Bạn có 3 trái tim bảo vệ. Mỗi câu trả lời đúng giúp nhân vật vượt qua một chặng thử thách.',
    xpNote: '+10 XP mỗi chướng ngại · +100 XP về đích',
  },
  {
    id: 'millionaire',
    title: 'Ai là triệu phú',
    category: 'Kinh điển',
    description: 'Chinh phục tháp 10 câu hỏi tăng dần độ khó cùng 3 quyền trợ giúp thực thụ.',
    howToPlay: 'Sử dụng quyền trợ giúp 50:50, Hỏi Cú Trí Tuệ hoặc Đổi câu hỏi khi gặp thử thách khó.',
    xpNote: 'Thưởng XP tăng dần theo bậc tháp tri thức',
  },
  {
    id: 'knowledge-race',
    title: 'Đường đua kiến thức',
    category: 'Tốc độ',
    description: 'Trả lời đúng để tăng tốc chiếc xe tri thức vượt qua hai đối thủ trên đường đua.',
    howToPlay: 'Mỗi câu trả lời đúng đẩy xe tiến thêm 20% quãng đường. Cán mốc 100% đầu tiên để thắng.',
    xpNote: '+10 XP mỗi nhịp tăng tốc · +100 XP về nhất',
  },
  {
    id: 'save-planet',
    title: 'Giải cứu hành tinh',
    category: 'Khoa học',
    description: 'Kích hoạt lá chắn bảo vệ Trái Đất khỏi thiên thạch bằng câu trả lời chuẩn xác.',
    howToPlay: 'Ngăn chặn 6 đợt thiên thạch tiến gần Trái Đất trước khi năng lượng lá chắn cạn kiệt.',
    xpNote: '+10 XP mỗi thiên thạch · +100 XP bảo vệ thành công',
  },
  {
    id: 'treasure-hunt',
    title: 'Thám hiểm kho báu',
    category: 'Giải mã',
    description: 'Giải mật mã 5 chữ số trên bản đồ cổ để mở rương kho báu tri thức.',
    howToPlay: 'Mỗi câu trả lời đúng mở khóa một chữ số bí mật trên ổ khóa kho báu.',
    xpNote: '+10 XP mỗi mật mã · +100 XP mở rương',
  },
  {
    id: 'smart-match',
    title: 'Ghép đôi thông minh',
    category: 'Ghi nhớ',
    description: 'Nối khái niệm và đáp án tương ứng trên bảng thẻ lật rèn luyện trí nhớ.',
    howToPlay: 'Lần lượt chọn 1 thẻ Câu hỏi và 1 thẻ Đáp án khớp nhau cho đến khi hoàn thành cả bảng.',
    xpNote: '+10 XP mỗi cặp đúng · +100 XP hoàn tất bảng',
  },
  {
    id: 'secret-crossword',
    title: 'Ô chữ bí mật',
    category: 'Ngôn ngữ',
    description: 'Giải các hàng ngang theo gợi ý để tìm ra từ khóa hàng dọc bí mật.',
    howToPlay: 'Chọn từng hàng ngang, đọc gợi ý và điền chữ cái chính xác vào ô chữ.',
    xpNote: '+10 XP mỗi từ đúng · +100 XP giải ô chữ',
  },
  {
    id: 'lucky-wheel',
    title: 'Vòng quay may mắn',
    category: 'Ngẫu nhiên',
    description: 'Quay vòng quay tri thức để nhận hệ số nhân điểm hoặc thử thách bất ngờ.',
    howToPlay: 'Nhấn Quay vòng quay, sau đó giải câu hỏi tương ứng với ô bạn vừa quay trúng.',
    xpNote: 'Nhân hệ số điểm thưởng lên tới x2 XP',
  },
  {
    id: 'challenge-60s',
    title: 'Thử thách 60 giây',
    category: 'Phản xạ',
    description: 'Chạy đua với đồng hồ 60 giây để trả lời liên tiếp thật nhiều câu hỏi.',
    howToPlay: 'Chuỗi trả lời đúng liên tiếp sẽ nhân đôi điểm thưởng trong vòng 60 giây.',
    xpNote: '+10 XP mỗi câu đúng · +100 XP hoàn thành',
  },
  {
    id: 'knowledge-city',
    title: 'Xây dựng thành phố tri thức',
    category: 'Chiến lược',
    description: 'Trả lời câu hỏi kiếm Gạch Tri Thức và mở khóa 6 công trình kiến trúc xanh.',
    howToPlay: 'Giải câu đố nhận Gạch Tri Thức, sau đó dùng gạch để xây dựng Thư viện, Đài thiên văn và Phòng Lab.',
    xpNote: '+50 XP mỗi công trình được xây mới',
  },
  {
    id: 'junior-scientist',
    title: 'Nhà khoa học nhí',
    category: 'Thí nghiệm ảo',
    description: 'Thực hiện thí nghiệm pH axit-bazơ và mạch điện an toàn trong phòng Lab ảo.',
    howToPlay: 'Điều chỉnh thanh đo và pha chế dung dịch an toàn, quan sát kết quả rồi trả lời câu hỏi kiểm chứng.',
    xpNote: '+100 XP hoàn thành báo cáo thí nghiệm',
  },
  {
    id: 'knowledge-detective',
    title: 'Thám tử kiến thức',
    category: 'Suy luận',
    description: 'Thu thập manh mối từ hiện trường để suy luận và phá giải vụ án tri thức.',
    howToPlay: 'Đọc 4 hồ sơ manh mối, giải đáp câu hỏi suy luận ở mỗi manh mối để tìm ra lời giải cuối.',
    xpNote: '+10 XP mỗi manh mối · +100 XP phá án',
  },
  {
    id: 'learning-bingo',
    title: 'Bingo học tập',
    category: 'Bảng số',
    description: 'Đánh dấu các ô đáp án đúng trên bảng 4x4 để tạo thành hàng ngang, dọc hoặc chéo.',
    howToPlay: 'Đọc câu hỏi ở phía trên và bấm vào ô có đáp án chính xác trên bảng Bingo 4x4.',
    xpNote: '+100 XP khi tạo đủ 1 đường Bingo',
  },
  {
    id: 'fill-blanks',
    title: 'Điền từ còn thiếu',
    category: 'Điền từ',
    description: 'Hoàn thiện câu văn, công thức toán học và thuật ngữ khoa học còn khuyết.',
    howToPlay: 'Mức Dễ và Trung bình chọn thẻ từ trong kho từ gợi ý; mức Khó gõ trực tiếp từ hoặc công thức chuẩn xác.',
    xpNote: '+18 XP mỗi câu đúng · +100 XP hoàn thành',
  },
  {
    id: 'sequence-order',
    title: 'Sắp xếp thứ tự chuẩn',
    category: 'Sắp xếp',
    description: 'Xếp dãy số, dòng thời gian lịch sử, quy trình khoa học và câu tiếng Anh đúng thứ tự.',
    howToPlay: 'Chạm các thẻ để đưa vào hàng theo thứ tự đúng từ 1 đến hết, dùng mũi tên để tinh chỉnh vị trí trước khi kiểm tra.',
    xpNote: '+22 XP mỗi thử thách · +100 XP hoàn thành',
  },
  {
    id: 'creative-studio',
    title: 'Sáng tạo không giới hạn',
    category: 'Sáng tạo',
    description: 'Vẽ sơ đồ tư duy, minh họa khoa học và viết ý tưởng để AI Gia sư nhận xét.',
    howToPlay: 'Chọn đề tài sáng tạo, vẽ trên bảng vẽ kỹ thuật số và viết lời thuyết minh của em.',
    xpNote: '+100 XP khi hoàn thành tác phẩm',
  },
];

export const GAME_FORMAT_GROUPS: Array<{ id: string; label: string; gameIds: string[] }> = [
  { id: 'all', label: 'Tất cả (17)', gameIds: GAMES.map((g) => g.id) },
  {
    id: 'multiple_choice',
    label: 'Trắc nghiệm nhiều đáp án',
    gameIds: ['arena-duel', 'millionaire', 'obstacle-run', 'save-planet', 'treasure-hunt', 'knowledge-race'],
  },
  {
    id: 'fill_blank',
    label: 'Điền từ còn thiếu',
    gameIds: ['fill-blanks', 'secret-crossword'],
  },
  {
    id: 'matching',
    label: 'Nối câu hỏi & đáp án',
    gameIds: ['smart-match'],
  },
  {
    id: 'puzzle',
    label: 'Giải đố kiến thức',
    gameIds: ['secret-crossword', 'knowledge-detective', 'learning-bingo', 'lucky-wheel'],
  },
  {
    id: 'ordering',
    label: 'Sắp xếp câu trả lời đúng',
    gameIds: ['sequence-order'],
  },
  {
    id: 'speed',
    label: 'Thử thách trả lời nhanh',
    gameIds: ['challenge-60s', 'knowledge-race'],
  },
  {
    id: 'creative',
    label: 'Khám phá & Sáng tạo',
    gameIds: ['knowledge-city', 'junior-scientist', 'creative-studio'],
  },
];

export const SCENE_IMAGES = {
  homeHero: '/src/assets/images/home_learning_hero_1796454584890.jpg',
  knowledgeCity: '/src/assets/images/knowledge_city_banner_1796454582475.jpg',
  gameArena: '/src/assets/images/game_arena_banner_1796445419198.jpg',
  owlMascot: '/src/assets/images/mascot_owl_tutor_1796445418400.jpg',
  scienceLab: '/src/assets/images/lesson_science_lab_1796454581392.jpg',
  literatureEnglish: '/src/assets/images/lesson_literature_english_1796454580664.jpg',
  historyGeography: '/src/assets/images/lesson_history_geography_1796454581341.jpg',
  codingTech: '/src/assets/images/lesson_coding_tech_1796454583494.jpg',
  arenaDuel: '/src/assets/images/game_arena_duel_1796458440446.jpg',
  obstacleAdventure: '/src/assets/images/game_obstacle_adventure_1796458439689.jpg',
  spaceDefense: '/src/assets/images/game_space_defense_1796458440382.jpg',
  treasureIsland: '/src/assets/images/game_treasure_island_1796458440422.jpg',
  knowledgeRace: '/src/assets/images/game_knowledge_race_1796458443581.jpg',
  detectiveMystery: '/src/assets/images/game_detective_mystery_1796458441578.jpg',
  fillBlanks: '/src/assets/images/game_fill_blanks_1796909982049.jpg',
  sequenceOrder: '/src/assets/images/game_sequence_order_1796909984568.jpg',
};

export const GAME_IMAGES: Record<string, string> = {
  'arena-duel': SCENE_IMAGES.arenaDuel,
  'obstacle-run': SCENE_IMAGES.obstacleAdventure,
  millionaire: SCENE_IMAGES.gameArena,
  'knowledge-race': SCENE_IMAGES.knowledgeRace,
  'save-planet': SCENE_IMAGES.spaceDefense,
  'treasure-hunt': SCENE_IMAGES.treasureIsland,
  'smart-match': SCENE_IMAGES.codingTech,
  'secret-crossword': SCENE_IMAGES.literatureEnglish,
  'lucky-wheel': SCENE_IMAGES.homeHero,
  'challenge-60s': '/src/assets/images/lesson_solar_system_1796445418739.jpg',
  'knowledge-city': SCENE_IMAGES.knowledgeCity,
  'junior-scientist': SCENE_IMAGES.scienceLab,
  'knowledge-detective': SCENE_IMAGES.detectiveMystery,
  'learning-bingo': '/src/assets/images/lesson_fractions_lab_1796445419125.jpg',
  'fill-blanks': SCENE_IMAGES.fillBlanks,
  'sequence-order': SCENE_IMAGES.sequenceOrder,
  'creative-studio': SCENE_IMAGES.historyGeography,
};

export const LESSON_IMAGES: Record<string, string> = {
  toan: '/src/assets/images/lesson_fractions_lab_1796445419125.jpg',
  khtn: '/src/assets/images/lesson_solar_system_1796445418739.jpg',
  ngu_van: '/src/assets/images/lesson_literature_english_1796454580664.jpg',
  tieng_anh: '/src/assets/images/lesson_literature_english_1796454580664.jpg',
  nghe_thuat: '/src/assets/images/lesson_literature_english_1796454580664.jpg',
  vat_ly: '/src/assets/images/lesson_science_lab_1796454581392.jpg',
  hoa_hoc: '/src/assets/images/lesson_science_lab_1796454581392.jpg',
  sinh_hoc: '/src/assets/images/lesson_science_lab_1796454581392.jpg',
  lich_su: '/src/assets/images/lesson_history_geography_1796454581341.jpg',
  dia_ly: '/src/assets/images/lesson_history_geography_1796454581341.jpg',
  gdcd: '/src/assets/images/lesson_history_geography_1796454581341.jpg',
  ky_nang_song: '/src/assets/images/lesson_history_geography_1796454581341.jpg',
  tin_hoc: '/src/assets/images/lesson_coding_tech_1796454583494.jpg',
};

