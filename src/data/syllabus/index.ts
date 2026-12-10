import type { Lesson, Question, SubjectId } from '../../types.ts';
import { DIA_LY_BOOK } from './diaLy.ts';
import { GDCD_BOOK } from './gdcd.ts';
import { HOA_HOC_BOOK } from './hoaHoc.ts';
import { KHTN_BOOK } from './khtn.ts';
import { KY_NANG_SONG_BOOK } from './kyNangSong.ts';
import { LICH_SU_BOOK } from './lichSu.ts';
import { NGHE_THUAT_BOOK } from './ngheThuat.ts';
import { NGU_VAN_BOOK } from './nguVan.ts';
import { ALL_GRADE_KEYS, buildLessonFromSeed, type SubjectGradeBook } from './shared.ts';
import { SINH_HOC_BOOK } from './sinhHoc.ts';
import { TIENG_ANH_BOOK } from './tiengAnh.ts';
import { TIN_HOC_BOOK } from './tinHoc.ts';
import { TOAN_BOOK } from './toan.ts';
import { VAT_LY_BOOK } from './vatLy.ts';

const SUBJECT_BOOKS: Record<SubjectId, SubjectGradeBook> = {
  toan: TOAN_BOOK,
  ngu_van: NGU_VAN_BOOK,
  tieng_anh: TIENG_ANH_BOOK,
  khtn: KHTN_BOOK,
  vat_ly: VAT_LY_BOOK,
  hoa_hoc: HOA_HOC_BOOK,
  sinh_hoc: SINH_HOC_BOOK,
  lich_su: LICH_SU_BOOK,
  dia_ly: DIA_LY_BOOK,
  tin_hoc: TIN_HOC_BOOK,
  gdcd: GDCD_BOOK,
  ky_nang_song: KY_NANG_SONG_BOOK,
  nghe_thuat: NGHE_THUAT_BOOK,
};

const SYLLABUS_LESSONS: Lesson[] = [];
const SYLLABUS_QUESTIONS: Question[] = [];

for (const gradeKey of ALL_GRADE_KEYS) {
  for (const subjectId of Object.keys(SUBJECT_BOOKS) as SubjectId[]) {
    const gradeTopics = SUBJECT_BOOKS[subjectId][gradeKey];
    gradeTopics.forEach((seed, slotIndex) => {
      const { lesson, gameQuestions } = buildLessonFromSeed(
        subjectId,
        gradeKey,
        slotIndex,
        seed,
        gradeTopics
      );
      SYLLABUS_LESSONS.push(lesson);
      SYLLABUS_QUESTIONS.push(...gameQuestions);
    });
  }
}

export { SYLLABUS_LESSONS, SYLLABUS_QUESTIONS };
