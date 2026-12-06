import type { Lesson, Question } from "../types.ts";

export const EXTRA_QUESTIONS: Question[] = [
  // Toán học Lớp 6 (bổ sung cùng q_g6_toan để đạt 8 câu hỏi Toán Lớp 6)
  {
    id: "q_g6_toan_2",
    subjectId: "toan",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Cho tập hợp M = {2; 4; 6; 8}. Khẳng định nào sau đây là đúng?",
    options: ["3 ∈ M", "6 ∈ M", "8 ∉ M", "0 ∈ M"],
    correctIndex: 1,
    explanation: "Số 6 là một phần tử nằm trong tập hợp M nên viết 6 ∈ M.",
    hint: "Ký hiệu ∈ đọc là \"thuộc\", tức là có mặt trong tập hợp M."
  },
  {
    id: "q_g6_toan_3",
    subjectId: "toan",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Ước chung lớn nhất của 18 và 24, ký hiệu ƯCLN(18, 24), là bao nhiêu?",
    options: ["3", "6", "9", "12"],
    correctIndex: 1,
    explanation: "Ư(18) = {1, 2, 3, 6, 9, 18} và Ư(24) = {1, 2, 3, 4, 6, 8, 12, 24}. Số lớn nhất cùng chia hết cả 18 và 24 là 6.",
    hint: "Tìm số lớn nhất mà cả 18 và 24 đều chia hết."
  },
  {
    id: "q_g6_toan_4",
    subjectId: "toan",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Bội chung nhỏ nhất khác 0 của 6 và 8, ký hiệu BCNN(6, 8), là bao nhiêu?",
    options: ["12", "18", "24", "48"],
    correctIndex: 2,
    explanation: "24 là số nhỏ nhất khác 0 chia hết cho cả 6 và 8.",
    hint: "Liệt kê các bội của 8: 8, 16, 24, 32... rồi xem số đầu tiên chia hết cho 6."
  },
  {
    id: "q_g6_toan_5",
    subjectId: "toan",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Kết quả của phép cộng số nguyên (-15) + 9 là bao nhiêu?",
    options: ["-24", "-6", "6", "24"],
    correctIndex: 1,
    explanation: "Cộng hai số nguyên khác dấu: lấy 15 - 9 = 6 và đặt dấu trừ của số có giá trị lớn hơn, được -6.",
    hint: "Bạn đang nợ 15 nghìn và trả được 9 nghìn, vậy còn thiếu mấy nghìn?"
  },
  {
    id: "q_g6_toan_6",
    subjectId: "toan",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Giá trị của biểu thức lũy thừa 2³ + 3² là bao nhiêu?",
    options: ["12", "13", "17", "19"],
    correctIndex: 2,
    explanation: "Ta có 2³ = 2 x 2 x 2 = 8 và 3² = 3 x 3 = 9. Tổng 8 + 9 = 17.",
    hint: "Tính từng lũy thừa trước: 2³ = 8 và 3² = 9."
  },
  {
    id: "q_g6_toan_7",
    subjectId: "toan",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "hard",
    prompt: "Lớp 6: Tìm số nguyên x biết 2x - 4 = -10.",
    options: ["x = -7", "x = -3", "x = 3", "x = 7"],
    correctIndex: 1,
    explanation: "2x = -10 + 4 = -6, suy ra x = (-6) : 2 = -3.",
    hint: "Chuyển -4 sang vế phải thành +4 để tìm 2x trước."
  },
  {
    id: "q_g6_toan_8",
    subjectId: "toan",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "hard",
    prompt: "Lớp 6: Một hình lục giác đều có cạnh dài 5 cm. Tổng độ dài tất cả các cạnh (chu vi) của hình đó là bao nhiêu?",
    options: ["20 cm", "25 cm", "30 cm", "35 cm"],
    correctIndex: 2,
    explanation: "Hình lục giác đều có 6 cạnh bằng nhau nên chu vi bằng 6 x 5 = 30 cm.",
    hint: "\"Lục\" có nghĩa là 6 cạnh bằng nhau."
  },

  // Khoa học tự nhiên Lớp 6 (bổ sung cùng q_g6_khtn)
  {
    id: "q_g6_khtn_2",
    subjectId: "khtn",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Dụng cụ nào dùng để đo thể tích chất lỏng trong phòng thí nghiệm KHTN?",
    options: ["Thước cuộn", "Ống đong chia độ", "Cân đồng hồ", "Nhiệt kế"],
    correctIndex: 1,
    explanation: "Ống đong (hoặc bình chia độ) có vạch chia mL dùng để đo thể tích chất lỏng.",
    hint: "Dụng cụ hình trụ đứng có vạch chia mi-li-lít (mL)."
  },
  {
    id: "q_g6_khtn_3",
    subjectId: "khtn",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Đơn vị cơ bản cấu tạo nên mọi cơ thể sinh vật là gì?",
    options: ["Mô", "Cơ quan", "Tế bào", "Hệ cơ quan"],
    correctIndex: 2,
    explanation: "Tế bào là đơn vị cấu trúc và chức năng cơ bản của mọi cơ thể sống.",
    hint: "Mọi sinh vật từ vi khuẩn đến con người đều bắt đầu từ đơn vị nhỏ nhất này."
  },
  {
    id: "q_g6_khtn_4",
    subjectId: "khtn",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Lực xuất hiện cản trở chuyển động của một vật trượt trên mặt sàn là lực gì?",
    options: ["Trọng lực", "Lực đàn hồi", "Lực ma sát trượt", "Lực đẩy Ác-si-mét"],
    correctIndex: 2,
    explanation: "Lực ma sát trượt sinh ra ở bề mặt tiếp xúc khi vật trượt trên bề mặt khác và cản trở chuyển động.",
    hint: "Chính lực này giúp đế giày không bị trơn trượt khi đi bộ."
  },
  {
    id: "q_g6_khtn_5",
    subjectId: "khtn",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Phương pháp nào thích hợp nhất để tách cát lẫn trong nước?",
    options: ["Lọc qua phễu lọc", "Chiết bằng phễu chiết", "Cô cạn đun sôi", "Dùng nam châm"],
    correctIndex: 0,
    explanation: "Cát không tan trong nước nên dùng giấy lọc sẽ giữ lại cát và cho nước chảy qua.",
    hint: "Cát là chất rắn không tan trong chất lỏng."
  },
  {
    id: "q_g6_khtn_6",
    subjectId: "khtn",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "hard",
    prompt: "Lớp 6: Khí nào chiếm tỉ lệ thể tích lớn nhất (khoảng 78%) trong không khí tự nhiên?",
    options: ["Khí Oxy (O2)", "Khí Nitơ (N2)", "Khí Carbon dioxide (CO2)", "Hơi nước"],
    correctIndex: 1,
    explanation: "Không khí gồm khoảng 78% khí Nitơ, 21% khí Oxy và 1% các khí khác.",
    hint: "Không phải Oxy (21%), khí này chiếm tới gần 4/5 bầu khí quyển."
  },

  // Tiếng Anh Lớp 6 (bổ sung cùng q_anh_2)
  {
    id: "q_g6_anh_2",
    subjectId: "tieng_anh",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Listen! The students ____ English songs in the music room now.",
    options: ["sing", "sings", "are singing", "sang"],
    correctIndex: 2,
    explanation: "Dấu hiệu \"Listen!\" và \"now\" dùng thì hiện tại tiếp diễn (are + V-ing) với chủ ngữ số nhiều.",
    hint: "Có từ \"Listen!\" và \"now\" diễn tả hành động đang xảy ra."
  },
  {
    id: "q_g6_anh_3",
    subjectId: "tieng_anh",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: My books are ____ the desk, next to the lamp.",
    options: ["on", "between", "underneath of", "at"],
    correctIndex: 0,
    explanation: "Giới từ chỉ vị trí trên bề mặt chiếc bàn là \"on the desk\".",
    hint: "Sách đặt ở phía trên mặt bàn."
  },
  {
    id: "q_g6_anh_4",
    subjectId: "tieng_anh",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: How ____ do you play badminton with your classmates? — Twice a week.",
    options: ["many", "much", "often", "far"],
    correctIndex: 2,
    explanation: "Câu trả lời chỉ tần suất \"Twice a week\" đi với câu hỏi \"How often\".",
    hint: "Hỏi về tần suất làm một việc gì đó."
  },
  {
    id: "q_g6_anh_5",
    subjectId: "tieng_anh",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Choose the word that has a different sound in the underlined part: s(u)n, f(u)n, c(u)te, r(u)n.",
    options: ["sun", "fun", "cute", "run"],
    correctIndex: 2,
    explanation: "\"cute\" phát âm /juː/, trong khi sun, fun, run phát âm là /ʌ/.",
    hint: "Đọc to từng từ xem từ nào âm u kéo dài thành /juː/."
  },
  {
    id: "q_g6_anh_6",
    subjectId: "tieng_anh",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "hard",
    prompt: "Lớp 6: There ____ a pencil case and two notebooks in my school bag.",
    options: ["is", "are", "be", "have"],
    correctIndex: 0,
    explanation: "Với cấu trúc \"There is/are\", động từ chia theo danh từ đứng ngay sau nó là \"a pencil case\" (số ít) -> is.",
    hint: "Danh từ đứng ngay sau chỗ trống là \"a pencil case\" (1 chiếc)."
  },

  // Ngữ văn Lớp 6
  {
    id: "q_g6_van_1",
    subjectId: "ngu_van",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Truyện \"Thánh Gióng\" thuộc thể loại truyện dân gian nào?",
    options: ["Cổ tích", "Truyền thuyết", "Ngụ ngôn", "Truyện cười"],
    correctIndex: 1,
    explanation: "Thánh Gióng là truyền thuyết kể về nhân vật và sự kiện có liên quan tới lịch sử giữ nước thời Hùng Vương.",
    hint: "Thể loại gắn với lịch sử dựng nước và giữ nước của dân tộc."
  },
  {
    id: "q_g6_van_2",
    subjectId: "ngu_van",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Câu \"Mặt trời xuống biển như hòn lửa\" sử dụng biện pháp tu từ nào?",
    options: ["Nhân hóa", "So sánh", "Ẩn dụ", "Điệp ngữ"],
    correctIndex: 1,
    explanation: "Từ \"như\" đối chiếu mặt trời với hòn lửa là phép tu từ so sánh.",
    hint: "Chú ý từ kết nối so sánh \"như\"."
  },
  {
    id: "q_g6_van_3",
    subjectId: "ngu_van",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Trong các từ sau, từ nào là từ ghép?",
    options: ["Xinh xắn", "Lung linh", "Quần áo", "Rì rào"],
    correctIndex: 2,
    explanation: "\"Quần áo\" tạo nên từ hai tiếng có nghĩa ghép lại; các từ còn lại là từ láy.",
    hint: "Từ ghép được tạo bằng cách ghép các tiếng có nghĩa với nhau."
  },
  {
    id: "q_g6_van_4",
    subjectId: "ngu_van",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Phép tu từ nhân hóa có tác dụng chính là gì trong câu văn miêu tả?",
    options: [
      "Làm cho sự vật, loài vật trở nên sống động, gần gũi như con người",
      "Rút ngắn độ dài của câu văn",
      "Thay thế hoàn toàn danh từ bằng động từ",
      "Làm câu văn chỉ mang tính thông báo khô khan"
    ],
    correctIndex: 0,
    explanation: "Nhân hóa gán hành động, tính cách, cảm xúc của con người cho vật để hình ảnh trở nên có hồn và gần gũi.",
    hint: "\"Nhân\" là người — làm cho vật mang nét giống con người."
  },
  {
    id: "q_g6_van_5",
    subjectId: "ngu_van",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "hard",
    prompt: "Lớp 6: Trong bài văn kể chuyện (tự sự) ngôi thứ nhất, người kể chuyện xưng là gì?",
    options: ["Họ", "Anh ấy / Cô ấy", "Tôi / Em / Mình", "Chúng ta"],
    correctIndex: 2,
    explanation: "Ngôi thứ nhất do chính nhân vật trực tiếp tham gia câu chuyện kể lại nên xưng \"tôi\" (hoặc em/mình).",
    hint: "Người trực tiếp trải nghiệm và kể lại câu chuyện của bản thân."
  },
  {
    id: "q_g6_van_6",
    subjectId: "ngu_van",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Chú dế mèn trong tác phẩm \"Dế Mèn phiêu lưu ký\" là sáng tác của nhà văn nào?",
    options: ["Nam Cao", "Tô Hoài", "Võ Quảng", "Nguyễn Nhật Ánh"],
    correctIndex: 1,
    explanation: "Tác phẩm kinh điển \"Dế Mèn phiêu lưu ký\" do nhà văn Tô Hoài sáng tác năm 1941.",
    hint: "Tác giả cũng là nhà văn nổi tiếng với tác phẩm Vợ chồng A Phủ."
  },

  // Tin học Lớp 6
  {
    id: "q_g6_tin_1",
    subjectId: "tin_hoc",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Đơn vị cơ bản nhỏ nhất để đo dung lượng thông tin trong máy tính là gì?",
    options: ["Byte", "Bit", "Kilobyte (KB)", "Megabyte (MB)"],
    correctIndex: 1,
    explanation: "Bit (viết tắt của Binary Digit, gồm 0 hoặc 1) là đơn vị nhỏ nhất biểu diễn thông tin.",
    hint: "1 Byte bằng 8 đơn vị nhỏ nhất này."
  },
  {
    id: "q_g6_tin_2",
    subjectId: "tin_hoc",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Thiết bị nào sau đây là thiết bị vào (Input) của máy tính?",
    options: ["Màn hình", "Loa", "Bàn phím", "Máy in"],
    correctIndex: 2,
    explanation: "Bàn phím nhận thao tác gõ của người dùng đưa thông tin vào máy tính xử lý.",
    hint: "Dùng để nhập chữ và số vào máy tính."
  },
  {
    id: "q_g6_tin_3",
    subjectId: "tin_hoc",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Sơ đồ tư duy giúp học sinh làm gì hiệu quả nhất khi học bài?",
    options: [
      "Tóm tắt và hệ thống hóa kiến thức bằng nhánh từ khóa trực quan",
      "Chép nguyên văn toàn bộ sách giáo khoa thành đoạn dài",
      "Tăng tốc độ kết nối Wi-Fi cho máy tính",
      "Xóa các tệp hình ảnh trong thư mục"
    ],
    correctIndex: 0,
    explanation: "Sơ đồ tư duy biểu diễn chủ đề trung tâm cùng các nhánh ý chính, màu sắc giúp ghi nhớ nhanh.",
    hint: "Bắt đầu từ chủ đề ở giữa và tỏa ra các nhánh."
  },
  {
    id: "q_g6_tin_4",
    subjectId: "tin_hoc",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Để tìm kiếm chính xác cụm từ trên công cụ tìm kiếm, em nên đặt cụm từ đó trong dấu nào?",
    options: ["Dấu ngoặc kép \"...\"", "Dấu hỏi chấm ?", "Dấu chấm than !", "Dấu phẩy ,"],
    correctIndex: 0,
    explanation: "Đặt cụm từ trong ngoặc kép \"...\" giúp máy tìm kiếm trả về kết quả chứa đúng cụm từ theo thứ tự.",
    hint: "Dấu dùng khi trích dẫn nguyên văn."
  },
  {
    id: "q_g6_tin_5",
    subjectId: "tin_hoc",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Mật khẩu mạnh để bảo vệ tài khoản học tập nên có đặc điểm nào?",
    options: [
      "Chỉ dùng 123456 cho dễ nhớ",
      "Dùng đúng ngày sinh nhật của em",
      "Kết hợp chữ hoa, chữ thường, chữ số và ký tự đặc biệt đủ dài",
      "Chia sẻ cho bạn bè cùng lớp"
    ],
    correctIndex: 2,
    explanation: "Mật khẩu mạnh cần đủ dài (từ 8 ký tự trở lên) và phối hợp nhiều loại ký tự, không dùng thông tin dễ đoán.",
    hint: "Tránh các dãy số đơn giản hoặc thông tin cá nhân dễ đoán."
  },
  {
    id: "q_g6_tin_6",
    subjectId: "tin_hoc",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "hard",
    prompt: "Lớp 6: Tập hợp hữu hạn các bước chỉ dẫn rõ ràng để máy tính giải quyết một nhiệm vụ gọi là gì?",
    options: ["Phần cứng", "Thuật toán", "Trình duyệt", "Thư mục"],
    correctIndex: 1,
    explanation: "Thuật toán là dãy các chỉ dẫn từng bước rõ ràng, hữu hạn để đi từ đầu vào đến kết quả đầu ra.",
    hint: "Tiếng Anh là Algorithm."
  },

  // Lịch sử Lớp 6
  {
    id: "q_g6_su_1",
    subjectId: "lich_su",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Nhà nước đầu tiên trong lịch sử Việt Nam do các Vua Hùng sáng lập có tên là gì?",
    options: ["Âu Lạc", "Văn Lang", "Vạn Xuân", "Đại Việt"],
    correctIndex: 1,
    explanation: "Nhà nước Văn Lang ra đời khoảng thế kỉ VII TCN với người đứng đầu là Hùng Vương.",
    hint: "Kinh đô đặt tại Phong Châu (Phú Thọ ngày nay)."
  },
  {
    id: "q_g6_su_2",
    subjectId: "lich_su",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Nền văn minh Ai Cập cổ đại hình thành gắn liền với dòng sông lớn nào?",
    options: ["Sông Ấn", "Sông Hoàng Hà", "Sông Nin", "Sông Hồng"],
    correctIndex: 2,
    explanation: "Sông Nin bồi đắp phù sa màu mỡ, tạo nên nền văn minh Ai Cập cổ đại rực rỡ.",
    hint: "Dòng sông dài nhất châu Phi."
  },
  {
    id: "q_g6_su_3",
    subjectId: "lich_su",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Kinh đô của nhà nước Âu Lạc dưới thời An Dương Vương được xây dựng ở đâu?",
    options: ["Cổ Loa (Đông Anh, Hà Nội)", "Hoa Lư (Ninh Bình)", "Phong Châu (Phú Thọ)", "Thăng Long (Hà Nội)"],
    correctIndex: 0,
    explanation: "An Dương Vương dời đô về Cổ Loa và xây dựng thành ốc Cổ Loa kiên cố.",
    hint: "Ngôi thành nổi tiếng hình xoắn ốc gắn với truyền thuyết nỏ thần."
  },
  {
    id: "q_g6_su_4",
    subjectId: "lich_su",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Một thế kỉ theo cách tính lịch sử tương ứng với bao nhiêu năm?",
    options: ["10 năm", "100 năm", "500 năm", "1.000 năm"],
    correctIndex: 1,
    explanation: "1 thập kỉ = 10 năm; 1 thế kỉ = 100 năm; 1 thiên niên kỉ = 1.000 năm.",
    hint: "Từ năm 1 đến năm 100 là thế kỉ I."
  },
  {
    id: "q_g6_su_5",
    subjectId: "lich_su",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "hard",
    prompt: "Lớp 6: Hiện vật tiêu biểu nhất thể hiện trình độ đúc đồng đỉnh cao của cư dân Văn Lang – Âu Lạc là gì?",
    options: ["Trống đồng Đông Sơn", "Đồ gốm Chu Đậu", "Tiền đồng Thái Bình", "Tượng đá Chăm-pa"],
    correctIndex: 0,
    explanation: "Trống đồng Đông Sơn (như trống Ngọc Lũ) thể hiện kỹ thuật đúc đồng điêu luyện và đời sống văn hóa người Việt cổ.",
    hint: "Mặt trống thường có hình ngôi sao nhiều cánh và chim Lạc bay."
  },
  {
    id: "q_g6_su_6",
    subjectId: "lich_su",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Kim loại nào được con người phát hiện và chế tác công cụ đầu tiên sau thời kì đồ đá?",
    options: ["Sắt", "Đồng", "Nhôm", "Thép"],
    correctIndex: 1,
    explanation: "Khoảng thiên niên kỉ IV TCN, con người phát hiện ra đồng đỏ rồi đồng thau trước khi luyện được sắt.",
    hint: "Có màu đỏ ánh vàng, dễ nấu chảy hơn sắt."
  },

  // Địa lý Lớp 6
  {
    id: "q_g6_dia_1",
    subjectId: "dia_ly",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Đường vĩ tuyến lớn nhất chia Trái Đất thành hai nửa Bắc Bán Cầu và Nam Bán Cầu là đường nào?",
    options: ["Chí tuyến Bắc", "Xích đạo (0°)", "Kinh tuyến gốc (0°)", "Vòng cực Nam"],
    correctIndex: 1,
    explanation: "Xích đạo là vĩ tuyến 0° dài nhất, chia quả Địa Cầu thành Bắc Bán Cầu và Nam Bán Cầu.",
    hint: "Vĩ độ của đường này là 0°."
  },
  {
    id: "q_g6_dia_2",
    subjectId: "dia_ly",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "easy",
    prompt: "Lớp 6: Chuyển động tự quay quanh trục của Trái Đất từ Tây sang Đông sinh ra hiện tượng chính nào?",
    options: [
      "Hiện tượng bốn mùa xuân, hạ, thu, đông",
      "Hiện tượng ngày và đêm luân phiên",
      "Hiện tượng núi lửa phun trào",
      "Sự hình thành các đại dương"
    ],
    correctIndex: 1,
    explanation: "Trái Đất hình cầu tự quay quanh trục trong khoảng 24 giờ tạo nên sự luân phiên ngày và đêm.",
    hint: "Chu kì quay một vòng là 24 giờ (một ngày đêm)."
  },
  {
    id: "q_g6_dia_3",
    subjectId: "dia_ly",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Trên bản đồ có tỉ lệ 1 : 100.000, khoảng cách 2 cm trên bản đồ ứng với bao nhiêu km ngoài thực tế?",
    options: ["0,2 km", "2 km", "20 km", "200 km"],
    correctIndex: 1,
    explanation: "2 cm x 100.000 = 200.000 cm = 2.000 m = 2 km.",
    hint: "1 km = 100.000 cm."
  },
  {
    id: "q_g6_dia_4",
    subjectId: "dia_ly",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Lớp vỏ ngoài cùng cứng và mỏng nhất của Trái Đất được gọi là gì?",
    options: ["Nhân Trái Đất", "Lớp Manti", "Vỏ Trái Đất", "Tầng đối lưu"],
    correctIndex: 2,
    explanation: "Cấu tạo bên trong Trái Đất từ ngoài vào trong gồm: Vỏ Trái Đất, lớp Manti và Nhân Trái Đất.",
    hint: "Nơi chứa lục địa và đáy đại dương mà chúng ta sinh sống."
  },
  {
    id: "q_g6_dia_5",
    subjectId: "dia_ly",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "medium",
    prompt: "Lớp 6: Thời gian để Trái Đất chuyển động hết một vòng quanh Mặt Trời là bao lâu?",
    options: ["24 giờ", "30 ngày", "365 ngày 6 giờ (1 năm)", "10 năm"],
    correctIndex: 2,
    explanation: "Trái Đất quay quanh Mặt Trời theo quỹ đạo hình elip hết khoảng 365 ngày 6 giờ và sinh ra các mùa.",
    hint: "Chính chu kì này tạo nên 1 năm và 4 mùa."
  },
  {
    id: "q_g6_dia_6",
    subjectId: "dia_ly",
    level: "thcs",
    gradeNumber: 6,
    difficulty: "hard",
    prompt: "Lớp 6: Kinh tuyến gốc (0°) đi qua đài thiên văn Greenwich nằm ở quốc gia nào?",
    options: ["Pháp", "Vương quốc Anh", "Hoa Kỳ", "Nhật Bản"],
    correctIndex: 1,
    explanation: "Kinh tuyến gốc 0° đi qua đài thiên văn Greenwich ở ngoại ô thủ đô London (Vương quốc Anh).",
    hint: "Thành phố London là thủ đô của quốc gia này."
  }
];

export const EXTRA_LESSONS: Lesson[] = [
  {
    id: "lesson_g6_integers_geometry",
    title: "Số nguyên âm, ƯCLN – BCNN & Hình học trực quan (Toán 6)",
    subjectId: "toan",
    level: "thcs",
    gradeNumber: 6,
    gradeLabel: "Lớp 6",
    durationMinutes: 15,
    summary: "Làm chủ tập hợp số tự nhiên, phép cộng số nguyên âm và tính chất các hình đều phổ biến trong Toán Lớp 6.",
    keyConcepts: [
      "Ước chung lớn nhất (ƯCLN) là số lớn nhất chia hết tất cả các số đã cho; BCNN là số nhỏ nhất khác 0 chia hết cho tất cả các số đó.",
      "Số nguyên âm dùng biểu thị nhiệt độ dưới 0°C, độ sâu dưới mực nước biển hoặc số tiền nợ.",
      "Hình lục giác đều có 6 cạnh bằng nhau và 6 góc bằng nhau (mỗi góc 120°)."
    ],
    realWorldExample: "Chia đều 18 quyển vở và 24 cây bút vào nhiều phần quà nhất có thể bằng cách tìm ƯCLN(18, 24) = 6 phần quà.",
    videoScriptTitle: "Nhiệt kế số nguyên âm & Tổ ong lục giác đều",
    videoScenes: [
      {
        time: "00:00",
        caption: "Trục số mở rộng sang trái số 0 để ghi -1, -2, -3...",
        visualCue: "Trục số nguyên đối xứng qua mốc 0"
      },
      {
        time: "00:25",
        caption: "Ghép các tam giác đều tạo thành tổ ong hình lục giác đều",
        visualCue: "6 tam giác đều khép kín quanh tâm"
      }
    ],
    simulationType: "fractions",
    practiceQuestions: [
      EXTRA_QUESTIONS[0],
      EXTRA_QUESTIONS[1],
      EXTRA_QUESTIONS[3]
    ],
    finalQuiz: [
      EXTRA_QUESTIONS[2],
      EXTRA_QUESTIONS[4],
      EXTRA_QUESTIONS[6]
    ],
    xpReward: 60
  },
  {
    id: "lesson_g6_khtn_matter",
    title: "Tế bào, Đo lường & Phương pháp tách chất (KHTN 6)",
    subjectId: "khtn",
    level: "thcs",
    gradeNumber: 6,
    gradeLabel: "Lớp 6",
    durationMinutes: 14,
    summary: "Thực hành chọn dụng cụ đo trong phòng thí nghiệm KHTN 6, tìm hiểu cấu tạo tế bào và cách tách hỗn hợp đơn giản.",
    keyConcepts: [
      "Mọi cơ thể sống đều được cấu tạo từ tế bào; đo thể tích chất lỏng dùng ống đong chia độ.",
      "Lọc dùng tách chất rắn không tan khỏi chất lỏng; không khí có 78% Nitơ và 21% Oxy."
    ],
    realWorldExample: "Dùng phin pha cà phê là ứng dụng phương pháp lọc giữ lại bã cà phê không tan và thu lấy nước cà phê.",
    videoScriptTitle: "Phòng thí nghiệm KHTN Lớp 6",
    videoScenes: [
      {
        time: "00:00",
        caption: "Đọc vạch chia thể tích ngang tầm mắt trên ống đong",
        visualCue: "Mặt thoáng chất lỏng ngang vạch 50 mL"
      }
    ],
    simulationType: "ph_lab",
    practiceQuestions: [EXTRA_QUESTIONS[7], EXTRA_QUESTIONS[8]],
    finalQuiz: [EXTRA_QUESTIONS[9], EXTRA_QUESTIONS[10], EXTRA_QUESTIONS[11]],
    xpReward: 55
  },
  {
    id: "lesson_g6_english_routines",
    title: "My New School & Present Simple vs Continuous (Tiếng Anh 6)",
    subjectId: "tieng_anh",
    level: "thcs",
    gradeNumber: 6,
    gradeLabel: "Lớp 6",
    durationMinutes: 14,
    summary: "Phân biệt thì Hiện tại đơn (thói quen) và Hiện tại tiếp diễn (đang diễn ra), giới từ chỉ vị trí và từ vựng trường lớp.",
    keyConcepts: [
      "Hiện tại đơn dùng với always, usually, every morning...; Hiện tại tiếp diễn (am/is/are + V-ing) dùng với now, at the moment, Listen!.",
      "Cấu trúc There is + danh từ số ít và There are + danh từ số nhiều."
    ],
    realWorldExample: "Giới thiệu lịch học hằng ngày của em ở trường THCS với bạn mới bằng tiếng Anh.",
    videoScriptTitle: "Một ngày ở trường THCS cùng Tiếng Anh 6",
    videoScenes: [
      {
        time: "00:00",
        caption: "So sánh 'I walk to school every day' và 'I am reading now'",
        visualCue: "Đồng hồ thói quen vs Đồng hồ thời điểm hiện tại"
      }
    ],
    simulationType: "grammar",
    practiceQuestions: [EXTRA_QUESTIONS[12], EXTRA_QUESTIONS[13]],
    finalQuiz: [EXTRA_QUESTIONS[14], EXTRA_QUESTIONS[15], EXTRA_QUESTIONS[16]],
    xpReward: 55
  },
  {
    id: "lesson_g6_van_truyen",
    title: "Truyền thuyết Thánh Gióng & Biện pháp So sánh, Nhân hóa (Ngữ văn 6)",
    subjectId: "ngu_van",
    level: "thcs",
    gradeNumber: 6,
    gradeLabel: "Lớp 6",
    durationMinutes: 14,
    summary: "Khám phá vẻ đẹp truyền thuyết Việt Nam và cách sử dụng từ ghép, từ láy, phép so sánh – nhân hóa trong bài văn tự sự.",
    keyConcepts: [
      "Truyền thuyết là truyện dân gian kể về sự kiện, nhân vật lịch sử kết hợp yếu tố kỳ ảo thể hiện tình cảm của nhân dân.",
      "So sánh và nhân hóa giúp câu văn miêu tả sinh động, giàu hình ảnh và cảm xúc."
    ],
    realWorldExample: "Viết đoạn văn miêu tả sân trường giờ ra chơi có sử dụng ít nhất một câu nhân hóa và một câu so sánh.",
    videoScriptTitle: "Hình tượng anh hùng làng Gióng",
    videoScenes: [
      {
        time: "00:00",
        caption: "Từ cậu bé làng Phù Đổng vươn vai thành tráng sĩ bảo vệ đất nước",
        visualCue: "Tre ngà và ngựa sắt bay về trời"
      }
    ],
    simulationType: "grammar",
    practiceQuestions: [EXTRA_QUESTIONS[17], EXTRA_QUESTIONS[18]],
    finalQuiz: [EXTRA_QUESTIONS[19], EXTRA_QUESTIONS[20], EXTRA_QUESTIONS[21]],
    xpReward: 55
  },
  {
    id: "lesson_g6_tin_info",
    title: "Thông tin, Dữ liệu & Thuật toán cơ bản (Tin học 6)",
    subjectId: "tin_hoc",
    level: "thcs",
    gradeNumber: 6,
    gradeLabel: "Lớp 6",
    durationMinutes: 12,
    summary: "Phân biệt thông tin và dữ liệu, nắm vững đơn vị Bit/Byte, cách tạo sơ đồ tư duy và tìm kiếm thông tin an toàn.",
    keyConcepts: [
      "Bit là đơn vị nhỏ nhất (0 hoặc 1); 1 Byte = 8 Bit.",
      "Thuật toán là dãy chỉ dẫn hữu hạn, rõ ràng từng bước để giải quyết một bài toán hoặc nhiệm vụ."
    ],
    realWorldExample: "Dùng dấu ngoặc kép \"...\" khi tra cứu tài liệu học tập trên công cụ tìm kiếm để lọc đúng kết quả cần tìm.",
    videoScriptTitle: "Từ Bit nhỏ xíu đến Sơ đồ tư duy",
    videoScenes: [
      {
        time: "00:00",
        caption: "Biểu diễn ký tự chữ cái thành chuỗi 8 bit (1 byte)",
        visualCue: "Dãy đèn 0 và 1 sáng tắt nhịp nhàng"
      }
    ],
    simulationType: "circuit",
    practiceQuestions: [EXTRA_QUESTIONS[23], EXTRA_QUESTIONS[24]],
    finalQuiz: [EXTRA_QUESTIONS[25], EXTRA_QUESTIONS[26], EXTRA_QUESTIONS[28]],
    xpReward: 55
  },
  {
    id: "lesson_g6_su_vanlang",
    title: "Văn Lang – Âu Lạc & Các nền Văn minh Cổ đại (Lịch sử 6)",
    subjectId: "lich_su",
    level: "thcs",
    gradeNumber: 6,
    gradeLabel: "Lớp 6",
    durationMinutes: 14,
    summary: "Tìm hiểu cách tính thời gian trong lịch sử, nền văn minh Ai Cập sông Nin và buổi đầu dựng nước Văn Lang – Âu Lạc.",
    keyConcepts: [
      "1 thế kỉ = 100 năm; 1 thiên niên kỉ = 1.000 năm.",
      "Nhà nước Văn Lang do Hùng Vương lập nên và Âu Lạc do An Dương Vương lập nên với kinh đô Cổ Loa."
    ],
    realWorldExample: "Quan sát hoa văn mặt trống đồng Đông Sơn để đọc câu chuyện đời sống người Việt cổ.",
    videoScriptTitle: "Thành Cổ Loa & Trống đồng Đông Sơn",
    videoScenes: [
      {
        time: "00:00",
        caption: "Bản đồ đồng bằng sông Hồng thời các Vua Hùng",
        visualCue: "Lưu vực sông Hồng – sông Mã rực rỡ"
      }
    ],
    simulationType: "solar",
    practiceQuestions: [EXTRA_QUESTIONS[29], EXTRA_QUESTIONS[30]],
    finalQuiz: [EXTRA_QUESTIONS[31], EXTRA_QUESTIONS[32], EXTRA_QUESTIONS[33]],
    xpReward: 55
  },
  {
    id: "lesson_g6_dia_earth",
    title: "Kinh vĩ tuyến & Chuyển động của Trái Đất (Địa lý 6)",
    subjectId: "dia_ly",
    level: "thcs",
    gradeNumber: 6,
    gradeLabel: "Lớp 6",
    durationMinutes: 14,
    summary: "Xác định tọa độ địa lý trên quả Địa Cầu, tính khoảng cách thực tế qua tỉ lệ bản đồ và giải thích ngày đêm, bốn mùa.",
    keyConcepts: [
      "Xích đạo (vĩ tuyến 0°) chia Trái Đất thành Bắc Bán Cầu và Nam Bán Cầu; kinh tuyến gốc 0° đi qua Greenwich.",
      "Trái Đất tự quay quanh trục (24 giờ) sinh ra ngày và đêm; quay quanh Mặt Trời (1 năm) sinh ra các mùa."
    ],
    realWorldExample: "Đo khoảng cách giữa hai địa điểm trên bản đồ du lịch có tỉ lệ 1 : 100.000 để tính quãng đường đi thực tế.",
    videoScriptTitle: "Chuyển động kép của Trái Đất",
    videoScenes: [
      {
        time: "00:00",
        caption: "Trục Trái Đất nghiêng 23°27' khi chuyển động quanh Mặt Trời",
        visualCue: "Quỹ đạo elip quanh Mặt Trời"
      }
    ],
    simulationType: "solar",
    practiceQuestions: [EXTRA_QUESTIONS[35], EXTRA_QUESTIONS[36]],
    finalQuiz: [EXTRA_QUESTIONS[37], EXTRA_QUESTIONS[38], EXTRA_QUESTIONS[39]],
    xpReward: 55
  }
];
