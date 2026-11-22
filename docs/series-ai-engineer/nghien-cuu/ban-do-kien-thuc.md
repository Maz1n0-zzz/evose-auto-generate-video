# Bản đồ kiến thức cho giáo trình 6 tập

Chặng A, soạn ngày 22/11/2026. Tài liệu này là tư liệu soạn bài, không phải lời đọc. Mỗi kiến thức đều ghi chỗ kiểm lại được.

## Quy ước ghi nguồn

| Ký hiệu | Nghĩa |
|---|---|
| PDF 2.3 | Câu hỏi 2.3 trong PDF "Lộ Trình Hoàn Chỉnh Để Trở Thành Kỹ Sư Agentic AI 2026" (Lamhot Siagian, bản dịch Phan Đông Giang) |
| R 11/06 | Bài `phases/11-llm-engineering/06-rag` trong repo rohitg00/ai-engineering-from-scratch (MIT) |
| LP | `learning-paths/agentic-ai-engineer.json` của repo |

Ba điểm lệch trong chính PDF, cần biết khi trích số câu:

1. Tiêu đề chương lệch một số so với số câu hỏi. Chương in "3 Kiến Thức Cơ Bản về LLM" nhưng các câu đánh số 2.1 tới 2.10. Tài liệu này luôn dùng số câu hỏi.
2. PDF không có câu 1.8 và câu 8.1. Đừng dẫn hai số này.
3. PDF chỉ có 8 trang, mỗi câu một đoạn trả lời ngắn. Repo sâu hơn nhiều, nên repo dùng để kiểm cơ chế, PDF dùng để chọn câu phỏng vấn.

Lộ trình agentic của repo (LP) có 4 chặng, 14 bài, ước tính 865 phút học. Bốn chặng là Common Core, Role Practice, Proof Project, Interview and Readiness Evidence. Sáu tập của series phủ được cả bốn chặng, trừ phần bộ nhớ dài hạn và điều phối nhiều agent (xem mục cuối).

---

## Tập 1. AI thật ra làm gì

**a. Khái niệm bắt buộc**

| Khái niệm | Nguồn |
|---|---|
| Mô hình đoán token kế tiếp, lặp tới khi gặp điều kiện dừng | PDF 2.1, R 10/01 |
| Token là mẩu chữ (thường là phần của từ), quyết định chi phí, độ trễ, lượng ngữ cảnh | PDF 2.2, R 10/01 |
| Cửa sổ ngữ cảnh là số token tối đa mô hình chú ý cùng lúc | PDF 2.3, R 11/05 |
| Temperature và top-p điều khiển độ ngẫu nhiên | PDF 2.5 |
| Ảo giác là câu nghe tự tin nhưng không dựa trên sự thật | PDF 2.8 |

**b. Phát biểu đúng bằng lời thường**

- AI không "biết" rồi "nói". Nó tính xác suất cho mẩu chữ tiếp theo, chọn một mẩu, rồi lặp lại. Vì thế "lý luận" của nó dựa trên mẫu đã thấy, và người làm phải cho thêm cấu trúc, công cụ, ràng buộc (PDF 2.1).
- Hết chỗ trong cửa sổ ngữ cảnh thì nội dung cũ bị cắt hoặc phải tóm tắt. Cần giữ phần hướng dẫn quan trọng không bị đẩy ra ngoài (PDF 2.3).
- Temperature cao cho kết quả đa dạng hơn. Việc cần độ tin cậy như sinh JSON hay gọi công cụ thì để thấp. Brainstorm thì có thể để cao (PDF 2.5).
- Số liệu duy nhất về ngân sách ngữ cảnh trong nguồn là ví dụ ở PDF 5.5: tối đa 30% cho tài liệu tra được, tối đa 20% cho tóm tắt bộ nhớ. Đây là ví dụ minh hoạ, không phải chuẩn.

**c. Lỗi hay gặp cho chương 4**

- Tin rằng AI tra cứu sự thật khi trả lời. Thực tế nó đoán chữ, nên bịa khi thiếu dữ kiện (PDF 2.8).
- Dán quá nhiều vào một cuộc trò chuyện dài, AI quên ràng buộc đã dặn ở đầu. Repo gọi là "context loss" (R 14/26, mục năm lỗi thường gặp).
- Đếm chi phí theo số chữ thay vì số token. Tiếng Việt có dấu thường tách nhiều token hơn tiếng Anh. Điều này cần đo bằng máy trong chương 3, nguồn không ghi con số.

**d. Code cho chương 5**

| File | Xem gì |
|---|---|
| `phases/10-llms-from-scratch/01-tokenizers/code/bpe.py` | Lớp `BPETokenizer` (dòng 4), `demo_bpe` (dòng 62) cho thấy ghép cặp ký tự thành token. `demo_tiktoken` (dòng 101) đếm token bằng tiktoken, khớp phần dev của kế hoạch |

**e. Câu hỏi phỏng vấn (diễn đạt lại)**

1. Giải thích bằng lời đơn giản cách một mô hình ngôn ngữ sinh ra câu chữ (PDF 2.1).
2. Token ảnh hưởng thế nào tới chi phí và thiết kế hệ thống (PDF 2.2).
3. Cửa sổ ngữ cảnh giới hạn agent ra sao, và bạn xử lý thế nào (PDF 2.3).
4. Vì sao hệ thống thực hiện hành động thường để độ ngẫu nhiên thấp (PDF 2.5).

---

## Tập 2. Nói chuyện với AI cho ra việc

**a. Khái niệm bắt buộc**

| Khái niệm | Nguồn |
|---|---|
| Prompt là thiết kế giao diện: vai trò, nhiệm vụ, ràng buộc, khuôn đầu ra, ví dụ | PDF 2.4, R 11/01 |
| Ví dụ mẫu (few-shot) và yêu cầu nghĩ từng bước | R 11/02 |
| Đầu ra có cấu trúc: JSON theo schema để máy kiểm được | PDF 4.7, R 11/03, R 13/04 |
| Lưu phiên bản prompt như lưu code, có bài kiểm | PDF 2.4, PDF 1.7 |

**b. Phát biểu đúng**

- Prompt tốt làm giảm chỗ mơ hồ và làm cho kiểu thất bại dự đoán được (PDF 2.4).
- Đầu ra có cấu trúc là dữ liệu máy xác thực được. Nó thay cho việc bóc chuỗi chữ dễ vỡ, và chỉ khi JSON qua kiểm schema thì mới chạy bước sau (PDF 4.7).
- Đầu ra của AI có tính xác suất. Cách kiểm là bộ câu hỏi mẫu cố định, chấm bằng khớp chính xác, JSON hợp lệ theo schema, hoặc chấm theo thang tiêu chí (PDF 1.7).

**c. Lỗi hay gặp cho chương 4**

- Bảo AI "trả về JSON" mà không đưa schema, nhận về JSON thiếu trường hoặc kèm lời dẫn.
- Không kiểm đầu ra, đưa thẳng vào bước sau. Cách sửa là kiểm schema rồi thử lại có giới hạn số lần (R 11/03, hàm `extract_with_retry`).
- Sửa prompt mà không chạy lại bộ câu mẫu, nên không biết vừa làm tốt lên hay tệ đi (PDF 1.7).

**d. Code cho chương 5**

| File | Xem gì |
|---|---|
| `phases/11-llm-engineering/03-structured-outputs/code/main.py` | `validate_schema` (dòng 4) kiểm JSON theo schema. `next_valid_tokens` (dòng 121) và `demonstrate_constrained_decoding` (dòng 157) cho thấy ý tưởng chỉ cho phép token hợp lệ. `extract_with_retry` (dòng 193) là vòng thử lại |
| `phases/11-llm-engineering/01-prompt-engineering/code/prompt_engineering.py` | Các mẫu prompt có vai trò, ràng buộc, ví dụ |

**e. Câu hỏi phỏng vấn**

1. Prompting gồm những gì ngoài chuyện viết một câu lệnh hay (PDF 2.4).
2. Đầu ra có cấu trúc là gì và vì sao agent cần nó (PDF 4.7).
3. Kiểm thử thế nào khi đầu ra của mô hình không cố định (PDF 1.7).
4. Framework hỗ trợ đầu ra có cấu trúc ra sao (PDF 3.7).

---

## Tập 3. Cho AI tra tài liệu của bạn

**a. Khái niệm bắt buộc**

| Khái niệm | Nguồn |
|---|---|
| Embedding: biến chữ thành vector, nghĩa gần thì vector gần | PDF 2.9, R 11/04 |
| RAG: tra tài liệu liên quan rồi đưa vào prompt | PDF 7.1, R 11/06 |
| Chia đoạn (chunking) và độ chồng lấp | PDF 7.2, R 11/04 |
| Tìm theo nghĩa (dense), theo từ khoá (sparse, BM25), kết hợp (hybrid) | PDF 7.3, R 11/07 |
| Xếp hạng lại (re-ranking) | PDF 7.4, R 11/07 |
| Trả lời có trích nguồn | PDF 7.9 |

**b. Phát biểu đúng**

- RAG giúp AI dùng kiến thức riêng hoặc mới mà không phải huấn luyện lại, và giảm bịa (PDF 7.1).
- Điểm khởi đầu chia đoạn phổ biến là 300 tới 800 token, chồng lấp 10 tới 20%, rồi chỉnh theo kết quả đo. Nên chia theo tiêu đề khi tài liệu có cấu trúc (PDF 7.2).
- Tìm theo từ khoá mạnh ở khớp chính xác như mã sản phẩm. Tìm theo nghĩa mạnh khi khách dùng chữ khác. Kết hợp hai cách thường tìm được nhiều đoạn đúng hơn (PDF 7.3).
- Xếp hạng lại làm ngữ cảnh chính xác hơn nhưng chậm hơn (PDF 7.4).
- Đánh dấu mỗi đoạn bằng ID và bắt AI dẫn ID, sau đó máy tự kiểm lại trích dẫn (PDF 7.9).

**c. Lỗi hay gặp cho chương 4**

PDF 7.10 liệt kê: chia đoạn kém, embedding yếu với lĩnh vực hoặc ngôn ngữ, thiếu lọc metadata, top-k quá cao hoặc quá thấp, câu hỏi "làm thế nào" mà tra ra đoạn "cái gì". PDF 7.5 thêm cách chặn: top-k vừa phải, lọc theo ngày, nguồn, quyền, và khi không có bằng chứng liên quan thì từ chối hoặc hỏi lại. Với cửa hàng nhỏ, ví dụ dễ quay là bảng giá cũ và mới cùng nằm trong kho, AI trích nhầm bản cũ (lọc metadata theo ngày, PDF 7.8). Lưu ý văn bản tra được cũng là nguồn không đáng tin (PDF 2.7), nối sang tập 6.

**d. Code cho chương 5**

| File | Xem gì |
|---|---|
| `phases/11-llm-engineering/04-embeddings/code/embeddings.py` | `chunk_text` (dòng 6), `cosine_similarity` (dòng 73), `VectorIndex` (dòng 98), `SemanticSearchEngine` (dòng 138). Khớp phần dev "vector và cosine" |
| `phases/11-llm-engineering/06-rag/code/main.py` | Đường ống trọn vẹn không cần thư viện: `compute_tf` và `compute_idf` (dòng 24, 33), `search` (dòng 56), `build_rag_prompt` (dòng 65), lớp `RAGPipeline` (dòng 105) |

Lưu ý khi chiếu: bản RAG trong R 11/06 dùng TF-IDF làm vector, không phải embedding thật. Phải nói rõ đây là bản đồ chơi để thấy cơ chế.

**e. Câu hỏi phỏng vấn**

1. RAG giải quyết vấn đề gì cho hệ thống agent (PDF 7.1).
2. Chọn kích thước đoạn và độ chồng lấp thế nào (PDF 7.2).
3. Phân biệt tìm theo nghĩa, theo từ khoá và kết hợp (PDF 7.3).
4. Đo chất lượng RAG bằng chỉ số nào (PDF 7.6: recall@k, precision@k, MRR, nDCG cho phần tra, độ đúng sự thật và độ đúng trích dẫn cho phần trả lời).

---

## Tập 4. Cho AI cầm công cụ

**a. Khái niệm bắt buộc**

| Khái niệm | Nguồn |
|---|---|
| Gọi công cụ: mô hình viết ra tên công cụ và đối số, chương trình mới thực thi | PDF 2.6, R 11/09, R 13/01, R 13/02 |
| Công cụ thân thiện với agent | PDF 6.1, R 13/05 |
| Tách công cụ đọc và công cụ ghi | PDF 6.2 |
| Lỗi công cụ có cấu trúc để agent tự sửa | PDF 6.6 |
| Giữ đầu ra công cụ gọn | PDF 6.4 |

**b. Phát biểu đúng**

- Mô hình không tự chạy gì. Nó trả về một lệnh gọi có cấu trúc, hệ thống chạy công cụ rồi trả kết quả lại cho mô hình (PDF 2.6). Đây là câu chốt của tập.
- Công cụ tốt có tên rõ, mục đích hẹp, đầu vào có kiểu, đầu ra cố định, có giới hạn thời gian, trả mã lỗi hữu ích, gọi nhiều lần vẫn an toàn (PDF 6.1).
- Lỗi nên có mã, thông báo và cờ "thử lại được". Lỗi quá hạn chờ thì thử lại có giãn cách. Lỗi đầu vào thì bảo mô hình sửa đối số. Luôn giới hạn số lần thử lại (PDF 6.6).
- Chỉ trả về trường cần thiết, có phân trang hoặc top-k, bỏ HTML và log thừa (PDF 6.4).

**c. Lỗi hay gặp cho chương 4**

Repo R 14/26 nêu hai lỗi thuộc tập này: gọi công cụ không tồn tại hoặc bịa đối số (hallucinated actions), và gọi đúng công cụ với đối số sai hoặc gọi nhầm công cụ (tool misuse). PDF 6.9 thêm lỗi gọi công cụ khi không cần, cách chặn là quy định "chỉ gọi khi cần sự thật bên ngoài" và một bước phân loại trước. Với công cụ tra đơn hàng, ví dụ cụ thể là AI bịa mã đơn. Cách kiểm là kiểm đối số trước khi chạy (R 11/09, `validate_tool_arguments`).

**d. Code cho chương 5**

| File | Xem gì |
|---|---|
| `phases/11-llm-engineering/09-function-calling/code/function_calling.py` | `register_tool` (dòng 14) đăng ký schema, `simulate_model_decision` (dòng 212) giả lập mô hình chọn công cụ, `execute_tool_call` (dòng 261) phía chương trình thực thi, `validate_tool_arguments` (dòng 281). Có thư mục `tests` |
| `phases/13-tools-and-protocols/05-tool-schema-design/code/main.py` | Thiết kế schema công cụ, khớp phần dev của kế hoạch |

Cảnh báo khi chiếu R 11/09: file có công cụ `run_code` (dòng 105) và `read_file` (dòng 95). Nếu chiếu thì nói luôn đây là công cụ nguy hiểm cần sandbox (PDF 6.3).

**e. Câu hỏi phỏng vấn**

1. Function calling là gì và vì sao hữu ích (PDF 2.6).
2. Điều gì làm một công cụ dễ dùng cho agent (PDF 6.1).
3. Mở công cụ có tác dụng phụ như gửi email hay xoá dữ liệu thế nào cho an toàn (PDF 6.2).
4. Xử lý lỗi công cụ để agent tự phục hồi (PDF 6.6).

---

## Tập 5. Để AI tự làm nhiều bước

**a. Khái niệm bắt buộc**

| Khái niệm | Nguồn |
|---|---|
| Vòng lặp agent: gọi mô hình, chạy công cụ, đưa kết quả lại, lặp | R 14/01, LP chặng Common Core |
| Chặn lặp vô hạn: số bước tối đa, ngân sách thời gian, điều kiện dừng | PDF 4.6 |
| Tách lập kế hoạch và thực thi | PDF 8.4, R 14/02 |
| Bước kiểm (critic, verifier) | PDF 4.8, R 14/05 |
| Người duyệt cho hành động không hoàn tác được | PDF 6.2 |
| Mẫu luồng việc cố định so với agent tự quyết | R 14/12, PDF 4.5 |

**b. Phát biểu đúng**

- Chặn lặp bằng số bước tối đa, ngân sách thời gian, điều kiện dừng theo tín hiệu xong việc. Theo dõi lệnh gọi lặp lại. Khi kẹt thì hỏi người dùng hoặc trả kết quả dở dang (PDF 4.6).
- Bước kiểm dùng kiểm cứng trước (schema, regex, quy tắc nghiệp vụ). Cho AI chấm theo thang chỉ là lớp thứ hai. Kiểm trượt thì chuyển sang bước sửa hoặc hỏi lại (PDF 4.8).
- Người lập kế hoạch chỉ đề xuất. Bên thực thi kiểm và chỉ chạy hành động an toàn, giống chạy thử rồi mới commit (PDF 8.4).

**c. Lỗi hay gặp cho chương 4**

Ba lỗi còn lại trong năm lỗi của R 14/26: làm vượt phạm vi được giao (scope creep), một lệnh sai kéo theo chuỗi lệnh sai (cascading errors, repo dùng ví dụ một mã hàng bịa dẫn tới bốn lệnh gọi API), và quên ràng buộc ở đầu với việc dài (context loss). R 14/26 mở đầu bằng nhận định agent chạy đúng trên 90% trace và 10% hỏng rơi vào vài nhóm lặp lại. Đây là phát biểu của bài học, không phải số đo cụ thể, nên nếu dùng phải nói là ước lượng.

**d. Code cho chương 5**

| File | Xem gì |
|---|---|
| `phases/14-agent-engineering/01-the-agent-loop/code/main.py` (177 dòng) | `ToolRegistry` (dòng 34), `ToyLLM` (dòng 78), `AgentLoop` (dòng 98) với `max_turns: int = 12`, vòng `for step in range(self.max_turns)`, và trả về "budget exhausted" khi hết lượt. `pretty_trace` (dòng 124) in lịch sử từng bước. Đây là file tốt nhất của cả series cho phần dev |
| `phases/14-agent-engineering/26-failure-modes-agentic/code/main.py` | Bộ dò gắn nhãn lỗi cho trace, nối sang tập 6 |

**e. Câu hỏi phỏng vấn**

1. Làm sao để agent không lặp mãi (PDF 4.6).
2. Thiết kế bước kiểm hoặc người chấm thế nào (PDF 4.8).
3. Vì sao tách lập kế hoạch khỏi thực thi (PDF 8.4).
4. Một agent có công cụ khác hệ nhiều agent ở đâu (PDF 4.4).

---

## Tập 6. Đưa trợ lý ra dùng thật

**a. Khái niệm bắt buộc**

| Khái niệm | Nguồn |
|---|---|
| Prompt injection: chữ trong tài liệu hoặc kết quả công cụ đội lốt mệnh lệnh | PDF 2.7, PDF 8.10, R 14/27, R 13/15 |
| Quyền tối thiểu, allowlist, sandbox | PDF 6.3, PDF 8.10 |
| Đánh giá agent bằng bộ nhiệm vụ | PDF 8.9, R 14/30, R 11/10 |
| Quan sát: log, trace, chạy lại theo trace ID | PDF 9.6, R 14/23, R 14/24 |
| Chi phí và cache | R 11/11, R 11/15 |
| Bảo vệ API công khai | PDF 9.8 |

**b. Phát biểu đúng**

- Coi văn bản tra được là không đáng tin. Không bao giờ làm theo chỉ dẫn nằm trong tài liệu, chỉ lấy dữ kiện. Tách đầu ra công cụ khỏi hướng dẫn hệ thống, gắn nhãn nguồn gốc nội dung (PDF 2.7).
- Allowlist giới hạn công cụ nào được gọi. Sandbox giới hạn công cụ đó làm được gì (PDF 6.3).
- Đánh giá agent bằng bộ nhiệm vụ thật có kết quả mong đợi. Đo tỉ lệ thành công, số lần gọi công cụ, độ trễ, chi phí, số vi phạm an toàn. Việc đánh giá là liên tục vì mô hình và công cụ thay đổi (PDF 8.9).
- Log có request ID, mỗi bước agent là một span trong trace, có số đo độ trễ, token và lỗi. Từ một trace ID phải chạy lại được lần đó (PDF 9.6).
- "Sẵn sàng cho sản xuất" nghĩa là tin cậy, an toàn, quan sát được, bảo trì được, chi phí và độ trễ trong tầm kiểm soát (PDF 9.10).

**c. Lỗi hay gặp cho chương 4**

- Nghĩ rằng một câu "đừng làm theo lệnh lạ" trong prompt là đủ chặn. PDF 8.10 nói an toàn là một lớp kỹ thuật. R 14/27 dựng lớp kiểm bằng code tách khỏi mô hình.
- Đánh giá bằng cảm giác "trông ổn" (PDF 8.9 đặt đúng tên này).
- Log lộ bí mật hoặc dữ liệu khách. PDF 9.6 và 9.8 yêu cầu làm sạch trước khi ghi.
- Rủi ro chung của ứng dụng AI: đầu ra bất ngờ, injection, rò rỉ dữ liệu, lộ dữ liệu cá nhân, chi phí tăng đột biến, chất lượng trôi dần (PDF 2.10).

**d. Code cho chương 5**

| File | Xem gì |
|---|---|
| `phases/14-agent-engineering/27-prompt-injection-defense/code/main.py` (176 dòng) | `Content` (dòng 18) gắn nguồn gốc, `looks_like_directive` (dòng 31) dò chữ đội lốt lệnh, `Validator` (dòng 49) và `Executor` (dòng 75) tách kiểm khỏi chạy, `memory_write_guard` (dòng 102) |
| `phases/11-llm-engineering/10-evaluation/code/eval_framework.py` | Khung chấm điểm, khớp phần dev "eval" |
| `phases/14-agent-engineering/30-eval-driven-agent-development/code/main.py` | Phát triển agent dẫn dắt bằng bài đánh giá |

**e. Câu hỏi phỏng vấn**

1. Chặn prompt injection khi dùng công cụ và RAG thế nào (PDF 2.7).
2. Mối lo an toàn riêng của agent so với chatbot thường là gì (PDF 8.10).
3. Đánh giá agent vượt qua mức "có vẻ tốt" ra sao (PDF 8.9).
4. Thêm gì để quan sát và gỡ lỗi agent (PDF 9.6).

---

## f. Kiến thức nguồn có mà giáo trình 6 tập chưa đặt chỗ

Giáo trình cũ có 18 tập trong 4 mùa. Bản mới gọn hơn nên phải chốt rõ từng phần đi đâu.

| Kiến thức | Nguồn | Đề xuất |
|---|---|---|
| Bộ nhớ ngắn hạn và dài hạn, checkpoint, người dùng sửa bộ nhớ | PDF 5.1 tới 5.10, R 14/07 tới 14/09, LP chặng Role Practice | Đặt một phần vào tập 5 (trợ lý nhớ đơn hàng đang hỏi dở). Bộ nhớ dài hạn để video phụ, vì cần thêm kho dữ liệu |
| Lập ngân sách ngữ cảnh | PDF 5.5, R 11/05 | Đặt vào tập 1 chương 4, dùng ví dụ 30% và 20% có ghi rõ là ví dụ |
| MCP, chuẩn nối công cụ | R 13/06 tới 13/18, LP chặng Common Core | Nhắc ở tập 4 chương 5 một đoạn, vì Claude Code và Cursor đều dùng MCP. Không dạy dựng server |
| Nhiều agent, supervisor, giao thức agent | PDF 4.4, 8.2 tới 8.8, R 14/28, R 13/19 | Để ngoài. Cửa hàng nhỏ không cần, và PDF 4.4 khuyên bắt đầu bằng một agent có công cụ |
| Chọn framework (LangGraph, CrewAI) | PDF 3.1 tới 3.10, 4.1 tới 4.2, R 11/16, R 11/17 | Để ngoài mạch chính. Người vibe code dùng Claude Code và Cursor. Có thể thành câu phỏng vấn thưởng ở tập 5 (PDF 3.3, anti-pattern khi dùng framework) |
| Python, cấu trúc dự án, async, cấu hình môi trường | PDF 1.1 tới 1.10 | Chuyển vào video phụ "Chuẩn bị máy" như kế hoạch đã chốt |
| FastAPI, Docker, AWS, CI/CD, streaming | PDF 9.1 tới 9.5, 9.7, 9.9 | Để ngoài, chỉ nhắc ở tập 6 một câu rằng bước đóng gói có tồn tại. Đi sâu là sang mảng hạ tầng |
| Chạy song song và việc chạy dài | PDF 4.9, 4.10 | Để ngoài, nâng cao quá so với lớp người xem chính |
| Huấn luyện mô hình, fine-tuning, LoRA | R 10/04 tới 10/09, R 11/08 | Để ngoài. Một câu ở tập 3 chương 2: RAG thêm kiến thức mà không cần huấn luyện lại (PDF 7.1) |

## Chỗ PDF và repo lệch nhau

1. **Chặn lặp.** PDF 4.6 nói giới hạn bước, thời gian, điều kiện dừng. Repo R 14/01 chỉ cài giới hạn lượt (12 lượt mặc định). Không mâu thuẫn, nhưng chương 5 phải nói code mẫu chỉ có một trong ba lớp chặn.
2. **Ví dụ RAG.** PDF 2.9 và 7.3 nói tìm theo nghĩa dùng embedding. Code R 11/06 dùng TF-IDF, thực chất gần với tìm theo từ khoá. Lời đọc không được gọi bản code đó là "tìm theo nghĩa".
3. **Vai trò framework.** PDF dành hai chương cho LangChain, LangGraph, CrewAI. LP của repo nói MCP chỉ là một bề mặt tích hợp và không đặt framework vào lõi. Series theo hướng của repo: dạy cơ chế, không dạy framework.
4. **Câu thiếu số.** PDF không có câu 1.8 và 8.1, và tiêu đề chương lệch một số so với số câu. Không có câu nào bị mâu thuẫn nội dung với repo.
