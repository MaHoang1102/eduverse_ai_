import { GoogleGenAI, Type } from '@google/genai';
import type { EducationLevel, Lesson, Question, SimulationType, SubjectId } from '../../src/types.ts';

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Thiếu cấu hình GEMINI_API_KEY trên Vercel Environment Variables.');
  }
  return new GoogleGenAI({ apiKey });
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawAction = req.query?.action;
  const action = Array.isArray(rawAction) ? rawAction[0] : rawAction || '';
  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}) as Record<string, unknown>;

  try {
    if (action === 'tutor') {
      const {
        question = '',
        level = 'thcs',
        subject = 'Toán học',
        mode = 'hint',
        history = [],
        imageBase64,
        imageMimeType,
      } = body as {
        question?: string;
        level?: string;
        subject?: string;
        mode?: string;
        history?: Array<{ role: string; text: string }>;
        imageBase64?: string;
        imageMimeType?: string;
      };

      const modeInstructions: Record<string, string> = {
        hint: 'Chỉ đưa ra gợi ý tư duy và câu hỏi dẫn dắt để học sinh tự suy nghĩ, KHÔNG giải trọn vẹn đáp án ngay.',
        step_by_step: 'Hướng dẫn giải bài tập từng bước rõ ràng, dễ hiểu, có kiểm tra lại kết quả.',
        explain: 'Giải thích bản chất kiến thức kèm 1 ví dụ thực tế gần gũi với học sinh Việt Nam.',
        english: 'Sửa lỗi ngữ pháp/từ vựng Tiếng Anh thân thiện, giải thích bằng tiếng Việt và gợi ý câu mẫu tự nhiên.',
        creative_feedback: 'Nhận xét bức vẽ và ý tưởng sáng tạo với lời khen tích cực và 1 gợi ý mở rộng.',
      };

      const systemInstruction = [
        'Bạn là Cú Trí Tuệ — AI Gia sư thân thiện, kiên nhẫn của nền tảng EDUVERSE AI.',
        `Cấp học: ${level}. Môn học: ${subject}.`,
        `Phương pháp: ${modeInstructions[mode] || modeInstructions.hint}`,
        'Trả lời bằng tiếng Việt trong sáng, an toàn lứa tuổi, súc tích.',
      ].join('\n');

      const ai = getAiClient();
      const contents: Array<Record<string, unknown>> = [];
      for (const item of history.slice(-4)) {
        if (item.text) {
          contents.push({
            role: item.role === 'model' ? 'model' : 'user',
            parts: [{ text: item.text }],
          });
        }
      }

      const userParts: Array<Record<string, unknown>> = [];
      if (imageBase64) {
        const base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        userParts.push({
          inlineData: {
            mimeType: imageMimeType || 'image/png',
            data: base64Data,
          },
        });
      }
      userParts.push({ text: question || 'Hãy hướng dẫn em hiểu bài này nhé.' });
      contents.push({ role: 'user', parts: userParts });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contents as never,
        config: { systemInstruction },
      });

      res.status(200).json({
        reply: response.text || 'Cú Trí Tuệ chưa đọc rõ câu hỏi, em hãy thử diễn đạt lại chi tiết hơn nhé!',
      });
      return;
    }

    if (action === 'generate-practice') {
      const {
        topic = 'Phân số',
        subjectLabel = 'Toán học',
        level = 'thcs',
        difficulty = 'medium',
        count = 4,
      } = body as {
        topic?: string;
        subjectLabel?: string;
        level?: string;
        difficulty?: string;
        count?: number;
      };

      const ai = getAiClient();
      const prompt = `Tạo ${Math.min(6, Math.max(2, Number(count)))} câu hỏi trắc nghiệm khách quan (4 đáp án A/B/C/D) bằng tiếng Việt cho học sinh cấp "${level}", môn "${subjectLabel}", chủ đề "${topic}", độ khó "${difficulty}". Đảm bảo chính xác khoa học và có giải thích + gợi ý sư phạm.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                prompt: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ['prompt', 'options', 'correctIndex', 'explanation', 'hint'],
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || '[]').trim());
      res.status(200).json({ questions: Array.isArray(parsed) ? parsed : [] });
      return;
    }

    if (action === 'generate-study-pack') {
      const {
        gradeNumber,
        gradeLabel = 'Lớp 6',
        level = 'thcs',
        subjectId = 'toan',
        subjectLabel = 'Toán học',
      } = body as {
        gradeNumber?: number;
        gradeLabel?: string;
        level?: EducationLevel;
        subjectId?: SubjectId;
        subjectLabel?: string;
      };

      const validLevel: EducationLevel = ['mam_non', 'tieu_hoc', 'thcs', 'thpt', 'gdtx'].includes(level)
        ? level
        : 'thcs';

      const simBySubject: Record<string, SimulationType> = {
        toan: 'fractions',
        khtn: 'solar',
        hoa_hoc: 'ph_lab',
        vat_ly: 'circuit',
        sinh_hoc: 'water_cycle',
        dia_ly: 'water_cycle',
        tieng_anh: 'grammar',
        ngu_van: 'grammar',
        tin_hoc: 'circuit',
      };

      const ai = getAiClient();
      const prompt = [
        `Hãy biên soạn 1 bài học tương tác chuẩn chương trình Việt Nam cho ${gradeLabel} (cấp ${validLevel}), môn ${subjectLabel}.`,
        'Bao gồm: tiêu đề hấp dẫn, tóm tắt 1-2 câu, 3 kiến thức trọng tâm, 1 ví dụ thực tế gần gũi, và ĐÚNG 6 câu hỏi trắc nghiệm 4 lựa chọn có giải thích và gợi ý.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              keyConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
              realWorldExample: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    difficulty: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    hint: { type: Type.STRING },
                  },
                  required: ['difficulty', 'prompt', 'options', 'correctIndex', 'explanation', 'hint'],
                },
              },
            },
            required: ['title', 'summary', 'keyConcepts', 'realWorldExample', 'questions'],
          },
        },
      });

      const raw = JSON.parse((response.text || '{}').trim()) as {
        title?: string;
        summary?: string;
        keyConcepts?: string[];
        realWorldExample?: string;
        questions?: Array<{
          difficulty?: string;
          prompt?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
          hint?: string;
        }>;
      };

      const stamp = Date.now();
      const builtQuestions: Question[] = (raw.questions || []).slice(0, 6).map((q, idx) => {
        const diff = q.difficulty === 'easy' || q.difficulty === 'hard' ? q.difficulty : 'medium';
        const opts = Array.isArray(q.options) && q.options.length >= 2 ? q.options.slice(0, 4) : ['A', 'B', 'C', 'D'];
        const safeCorrect =
          typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < opts.length
            ? q.correctIndex
            : 0;
        return {
          id: `q_ai_${stamp}_${idx}`,
          subjectId,
          level: validLevel,
          gradeNumber: typeof gradeNumber === 'number' && gradeNumber > 0 ? gradeNumber : undefined,
          difficulty: diff,
          prompt: q.prompt || `${gradeLabel} (${subjectLabel}): Câu hỏi ôn tập số ${idx + 1}`,
          options: opts,
          correctIndex: safeCorrect,
          explanation: q.explanation || 'Kiến thức trọng tâm trong bài học.',
          hint: q.hint || 'Hãy đọc kỹ dữ kiện trong đề bài.',
        };
      });

      const lesson: Lesson = {
        id: `lesson_ai_${stamp}`,
        title: raw.title || `${subjectLabel} · ${gradeLabel}: Bài học tương tác`,
        subjectId,
        level: validLevel,
        gradeNumber: typeof gradeNumber === 'number' && gradeNumber > 0 ? gradeNumber : undefined,
        gradeLabel,
        durationMinutes: 12,
        summary: raw.summary || `Bài học trọng tâm môn ${subjectLabel} dành cho học sinh ${gradeLabel}.`,
        keyConcepts:
          Array.isArray(raw.keyConcepts) && raw.keyConcepts.length > 0
            ? raw.keyConcepts
            : [`Nắm vững kiến thức cơ bản môn ${subjectLabel} ${gradeLabel}.`],
        realWorldExample:
          raw.realWorldExample || `Áp dụng kiến thức ${subjectLabel} ${gradeLabel} vào giải quyết tình huống thực tế.`,
        videoScriptTitle: `Tóm tắt nhanh: ${subjectLabel} ${gradeLabel}`,
        videoScenes: [
          {
            time: '00:00',
            caption: `Khởi động kiến thức ${subjectLabel} ${gradeLabel}`,
            visualCue: 'Sơ đồ trực quan từng bước',
          },
        ],
        simulationType: simBySubject[subjectId] || 'fractions',
        practiceQuestions: builtQuestions.slice(0, 2),
        finalQuiz: builtQuestions.slice(2, 6).length > 0 ? builtQuestions.slice(2, 6) : builtQuestions.slice(0, 2),
        xpReward: 55,
      };

      res.status(200).json({ lesson, questions: builtQuestions });
      return;
    }

    if (action === 'analyze-learning') {
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Phân tích hồ sơ học tập sau bằng tiếng Việt thân thiện, khích lệ:\n${JSON.stringify(body)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              focusAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['strengths', 'focusAreas', 'nextSteps'],
          },
        },
      });

      const analysis = JSON.parse((response.text || '{}').trim());
      res.status(200).json({ analysis });
      return;
    }

    res.status(404).json({ error: 'Unknown AI endpoint' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Lỗi kết nối dịch vụ AI.';
    res.status(500).json({ error: msg });
  }
}
