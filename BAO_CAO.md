# Báo cáo - Hoàng Thị Như Ý

Phần có dấu (*) phải tự viết, không giao cho AI.

## Mục 6. Calculation Exercise 1 — Tổng hợp (*)
| Tổng phút hợp lệ | Bản ghi hợp lệ | Bản ghi lỗi |
|---|---|---|
| 720 phút | 8 | 4 |

Tổng phút hợp lệ = 30 + 45 + 15 + 0 + 60 + 510 + 30 + 30 = 720 phút.

Những bản ghi ERROR và quy tắc áp dụng:

- Bản ghi 8: Ngày 2026-02-30 không tồn tại (quy tắc 3).
- Bản ghi 9: Owner bị bỏ trống (quy tắc 3).
- Bản ghi 10: Minutes = -5, có dấu âm (quy tắc 3 và 4).
- Bản ghi 11: Minutes = 15.5, có dấu thập phân (quy tắc 3 và 4).

Bản ghi 6 có cảnh báo OVERLOAD vì 510 > 480 phút/ngày. Bản ghi 12 có cảnh báo DUPLICATE vì trùng bản ghi 1. Cả hai vẫn được tính vào tổng phút hợp lệ.

## Mục 7. Calculation Exercise 2 — Bản trùng (*)
Bản ghi 12 trùng bản ghi 1 ở cả sáu trường sau khi chuẩn hóa. Theo quy tắc 7 và 11, giữ bản ghi đầu tiên khi tính tổng giả định bỏ trùng, đồng thời giữ nguyên tổng gốc.

Tổng phút nếu bỏ bản trùng = 720 - 30 = 690 phút.

| Tổng phút gốc | Số phút trùng | Tổng phút nếu bỏ bản trùng |
|---|---|---|
| 720 | 30 | 690 |

## 1. Requirement Check (*) - phút 0-20
| Chỗ mơ hồ/mâu thuẫn trong email | Vấn đề | Quy tắc giải quyết |
|---|---|---|
| “Mấy dòng nhập trùng thì em bỏ đi” và “đừng tự xóa dữ liệu” | Nếu tự xóa, quản lý sẽ không kiểm tra lại được hai lần nhập. | Theo quy tắc 7 và 11, giữ mọi dòng hợp lệ trong tổng gốc, đánh dấu trùng từ lần thứ hai và tính thêm tổng giả định bỏ trùng. Theo mục 12, quản lý quyết định loại và phải ghi lý do. |
| “Cùng người, cùng việc, cùng ngày mà số phút lại khác nhau” | Cùng tên việc nhưng khác dự án có thể là hai công việc riêng. Email chưa nói rõ vai trò của trạng thái. | Quy tắc 9 yêu cầu trùng ngày, người, việc và dự án. Nếu có ít nhất hai giá trị phút khác nhau, đánh dấu CONFLICT cho cả nhóm, kể cả khi trạng thái khác nhau. |
| “Ai làm quá nhiều trong ngày thì báo anh biết” | Chưa rõ giới hạn là bao nhiêu, tính theo từng dự án hay cả ngày, có cộng dòng trùng hay không. | Theo quy tắc 3, 8 và 11, cộng các dòng hợp lệ của cùng người trong cùng ngày trên mọi dự án, kể cả bản trùng. Chỉ báo OVERLOAD khi tổng lớn hơn 480 phút. |

Tình huống đề chưa nói tới, cách tôi xử lý và lý do: Tệp chỉ có header hợp lệ nhưng không có bản ghi. Trả `ok = true`, các tổng bằng 0 và thông báo chưa có bản ghi. Tệp rỗng hoàn toàn thì báo lỗi cấu trúc do thiếu header. Cách này giúp phân biệt mẫu chưa điền với file sai cấu trúc.

## 2. Calculation và Prediction (*) - phút 0-20
Dữ liệu mẫu: tổng phút = 720, hợp lệ = 8, lỗi = 4, tổng nếu bỏ bản trùng = 690

Bản ghi lỗi: #8 ngày không tồn tại, #9 thiếu owner, #10 phút âm, #11 phút thập phân (quy tắc 3 và 4). Bản ghi #6 và #12 vẫn hợp lệ nhưng có WARNING. Bỏ trùng #12 thì 720 − 30 = 690 phút.

| Đầu vào cụ thể | Kết quả đúng | Vì sao AI dễ làm sai | Thực tế trên sản phẩm (điền sau) |
|---|---|---|---|
| Ngày 01/12/2026, Alice làm Report 300 phút và Other 180 phút tại Alpha. Sau đó đổi việc thứ hai thành 181 phút tại Beta. | Lần đầu đúng 480 phút, không cảnh báo. Lần sau 481 phút, một nhóm OVERLOAD gồm cả hai dòng. | Có thể dùng điều kiện “lớn hơn hoặc bằng” hoặc tách tổng theo dự án. | Test 18 và 19 đạt. Hai lần chạy lần lượt cho 0 và 1 nhóm cảnh báo. |
| Ba dòng ngày 01/12/2026 cùng Alice, Report, Done, Alpha có phút lần lượt là 230, 230, 21. | Tổng gốc 481, bỏ trùng 251. Dòng 2 có ba lý do DUPLICATE, CONFLICT và OVERLOAD. | Nếu chỉ chọn lý do đầu tiên hoặc xét quá tải sau khi bỏ trùng thì mất cảnh báo. | Test 21 đạt. Có ba nhóm cảnh báo, dòng 2 có đủ ba lý do. |
| Cùng ngày, người và dự án nhưng khác tên việc. Cột minutes lần lượt là `-5`, `15.5`, `30.0`, `+30`, `1e2`, ô rỗng, hai dấu cách, `12abc`, `0` và `" 30 "`. | Chỉ hai dòng cuối hợp lệ, tổng 30 phút, tám lỗi. | Chuyển kiểu số trước khi kiểm tra chuỗi có thể chấp nhận nhầm `+30`, `1e2` hoặc ô rỗng. | Test 12 đạt với 2 hợp lệ, 8 lỗi và 30 phút. |

## 3. Error Analysis (*)
| Lỗi gặp khi xây dựng | Nguyên nhân gốc | Loại lỗi | Phát hiện bằng | Cách sửa |
|---|---|---|---|---|
| Nhập 9007199254740993 phút nhưng nhận 9007199254740992. Với chuỗi 400 chữ số 9, kết quả ban đầu là Infinity. | Chuyển trực tiếp mọi chuỗi phút sang Number làm mất độ chính xác hoặc vượt phạm vi biểu diễn. | Ranh giới | Gọi analyze với hai giá trị lớn rồi so kết quả với phép cộng bằng BigInt. | Đọc bằng BigInt. Hàm exact trả số nếu biểu diễn an toàn, nếu vượt ngưỡng thì giữ chuỗi thập phân. Hàm plus và subtract bảo toàn giá trị khi cộng và duyệt. |

Loại lỗi: ranh giới / ánh xạ dữ liệu / chuẩn hóa / lọc dữ liệu / lịch ngày / giao diện / hiểu sai yêu cầu / khác

Tình huống đã thử để tìm lỗi: Ngày nhuận, ngày 30/02, CSV có dấu phẩy và xuống dòng trong ô, header đảo cột, 480 và 481 phút, nhiều cảnh báo trên một dòng, loại thiếu lý do, hoàn tác và số phút vượt giới hạn an toàn. Sau khi sửa, hai giá trị rất lớn đều cộng đúng thêm 7 phút và khi loại bản ghi lớn thì tổng đã duyệt còn 7 phút. Hai biểu hiện số quá lớn có cùng nguyên nhân nên ghi chung một lỗi.

## 4. AI Usage Log (ít nhất 3 lần)

Nhật ký sử dụng AI gồm ba giai đoạn xây dựng WorkPulse: xử lý dữ liệu, xây dựng giao diện và duyệt cảnh báo.

| Lần | Prompt | AI đã tạo | Tôi đã sửa | Tôi đã xác minh bằng |
|---|---|---|---|---|
| 1 – Build 1 | Xây dựng hàm analyze(csv) theo quy tắc nghiệp vụ, xử lý CSV, phân loại ERROR và WARNING, tính tổng phút và viết test. | src/core.js và test.cjs. | Ví dụ: Sửa cách xử lý số nguyên lớn và kiểm tra logic tính tổng. | Chạy node --test test.cjs. Kết quả 24/24 test đạt, tổng gốc 720 phút và tổng bỏ trùng 690 phút. |
| 2 – Build 2 | Xây dựng giao diện WorkPulse bằng HTML, CSS và JavaScript, hỗ trợ nhập CSV, hiển thị dữ liệu, truy vết và xuất báo cáo. | index.html và src/app.js. | Ví dụ: Điều chỉnh giao diện bảng và cách hiển thị trên màn hình nhỏ. | Kiểm tra 12 bản ghi mẫu, chức năng truy vết, xuất CSV và giao diện 375px. |
| 3 – Build 3 | Xây dựng chức năng duyệt WARNING, loại bản ghi có lý do, hoàn tác và tính tổng đã duyệt. Viết test kiểm tra các chức năng. | src/review.js và review.test.cjs. | Ví dụ: Sửa logic tính tổng sau khi loại bản ghi và hoàn tác quyết định. | Chạy node --test review.test.cjs. Kết quả 7/7 test đạt. Loại bản ghi 12, tổng giảm từ 720 xuống 690 phút. |

Kết quả tổng hợp của bản tham khảo sau khi chạy `node --test test.cjs review.test.cjs`: 31 test đạt, 0 lỗi.

## 5. AI Success vs AI Failure (*)
- AI làm tốt (2 ví dụ, kèm bằng chứng): (1) Test 07 đọc đúng ô có dấu phẩy, ngoặc kép và xuống dòng, tổng 40 phút. (2) Test duyệt #12 xác nhận tổng đã duyệt 690 phút, Alice 555 phút, Alpha 600 phút. Tổng gốc vẫn 720.
- AI làm sai, thiếu hoặc tôi không chấp nhận (2 ví dụ, kèm bằng chứng): (1) Number làm tròn 9007199254740993 thành 9007199254740992 và biến chuỗi 400 chữ số 9 thành Infinity. (2) Bộ 31 test ban đầu chưa bao phủ giới hạn số nguyên, dù tất cả đều đạt. Phép thử bổ sung ở mục 3 phát hiện vấn đề và xác nhận kết quả 
**Kết luận:** AI hỗ trợ tốt việc viết mã nguồn, xây dựng giao diện và đề xuất các trường hợp kiểm thử. Tuy nhiên, cần tự kiểm chứng quy tắc nghiệp vụ, phép tính và các trường hợp dữ liệu đặc biệt trước khi sử dụng kết quả.au khi sửa.


## 6. Reproducibility
- Phiên bản Node / Claude Code / model: Node.js v26.14.0 / Claude Code 
- Lệnh chạy test và kết quả: `node --test test.cjs review.test.cjs`

  ```text
  ✔ Duyệt mặc định giữ cả cảnh báo (3.7956ms)
  ✔ Cấm loại VALID, ERROR và số thứ tự không tồn tại (1.3291ms)
  ✔ Bắt buộc lý do có nội dung (0.4241ms)
  ✔ Loại #12 và kiểm tra từng tổng, không sửa dữ liệu gốc (0.5687ms)
  ✔ Loại hai dòng, hoàn tác và không trừ một dòng hai lần (0.7239ms)
  ✔ Dữ liệu mới không mang theo quyết định cũ (0.4039ms)
  ✔ Một dòng có ba cảnh báo chỉ bị trừ một lần (0.2212ms)
  ✔ 01. Toàn bộ mẫu trang 2 (5.0752ms)
  ✔ 02. Đổi thứ tự, trim và hoa thường của header (0.2718ms)
  ✔ 03. Header thiếu (0.4788ms)
  ✔ 04. Header thừa (0.1535ms)
  ✔ 05. Header trùng sau chuẩn hóa (0.1099ms)
  ✔ 06. Ngoặc chưa đóng hủy cả các dòng đã đọc (0.1263ms)
  ✔ 07. Dấu phẩy, ngoặc kép kép và CRLF trong ô (0.2912ms)
  ✔ 08. Dòng trống không chiếm số thứ tự (0.1929ms)
  ✔ 09. Dòng thiếu hoặc thừa trường chỉ lỗi cục bộ (0.3153ms)
  ✔ 10. Ngày nhuận và ngày không tồn tại (0.2609ms)
  ✔ 11. Thiếu từng trường bắt buộc (0.1328ms)
  ✔ 12. Kiểm cú pháp phút trước khi chuyển số (0.2647ms)
  ✔ 13. Status chuẩn hóa và giá trị lạ (0.2025ms)
  ✔ 14. Nhãn từ bản ghi hợp lệ đầu tiên (0.1107ms)
  ✔ 15. Ba bản trùng chỉ tạo một nhóm, giữ đầu (0.159ms)
  ✔ 16. Khác status nhưng cùng phút (0.2132ms)
  ✔ 17. Xung đột bỏ qua status và đánh dấu cả nhóm (0.2148ms)
  ✔ 18. 480 chưa quá tải (0.2541ms)
  ✔ 19. 481 quá tải, tính xuyên dự án (0.2371ms)
  ✔ 20. Dòng lỗi không tham gia bất kỳ phép tính nào (0.0713ms)
  ✔ 21. Quá tải trên tổng gốc, một dòng có ba cảnh báo (0.1035ms)
  ✔ 22. Phân tách người, ngày, dự án (0.0892ms)
  ✔ 23. Hai nhóm trùng độc lập (0.0804ms)
  ✔ 24. Chỉ có header (0.0429ms)
  ℹ tests 31
  ℹ suites 0
  ℹ pass 31
  ℹ fail 0
  ℹ cancelled 0
  ℹ skipped 0
  ℹ todo 0
  ℹ duration_ms 105.0392
  ```
- Phần chưa xong, giới hạn đã biết: Chưa có dữ liệu chấm kín, chưa đo hiệu năng tệp CSV rất lớn, chưa thử trên điện thoại vật lý. Dữ liệu chỉ ở trong bộ nhớ, tải lại trang sẽ mất quyết định. Chưa có nhật ký ba lần dùng Claude Code của người luyện tập.

## 7. Code Walkthrough (*) - 5 đến 8 câu
Theo dấu bản ghi 12 của dữ liệu mẫu, từ dòng CSV đến tổng đã duyệt. Ghi tên file, tên hàm và con số ở mỗi bước.
**Câu hỏi mục 12: Vì sao phải giữ cả tổng gốc lẫn tổng đã duyệt?**

Tổng gốc giúp đối chiếu với dữ liệu ban đầu, còn tổng đã duyệt phản ánh quyết định của người quản lý. Giữ cả hai giúp truy vết thay đổi, xác định chênh lệch và tránh mất dữ liệu.

Trong `src/core.js`, hàm `parseCSV` đọc dòng cuối và `analyze` đánh số 12 sau khi bỏ header cùng dòng trống. Hàm `makeRecord` xác nhận #12 có đủ sáu trường hợp lệ, trong đó Alice ghi 30 phút cho Prepare report ngày 01/12/2026 tại Alpha với trạng thái Done. Hàm `group` xếp #12 cùng nhóm với #1, rồi `flag` gắn DUPLICATE cho riêng #12. Khi `analyze` cộng #12, tổng gốc tăng từ 690 lên 720 phút còn tổng bỏ trùng vẫn là 690. Trong `src/app.js`, hàm `drawRecords` tạo nút **Loại** để quản lý ghi lý do “Nhập lại #1” cho 30 phút này. Trong `src/review.js`, `exclude` lưu quyết định và `totals` giảm tổng đã duyệt từ 720 xuống 690, Alice từ 585 xuống 555 và Alpha từ 630 xuống 600. Tổng gốc vẫn là 720 phút và hàm `undo` có thể khôi phục tổng đã duyệt về 720.

## 8. Reflection (*) - 150 đến 250 từ
Phần giá trị nhất mà bạn đóng góp cho sản phẩm này là gì? Nêu ít nhất một quyết định của chính bạn làm sản phẩm đúng hơn hoặc dễ dùng hơn.

Điều tôi thấy quan trọng nhất khi làm WorkPulse là giúp người quản lý giải thích được vì sao một con số thay đổi. Khi tính tay dữ liệu mẫu, tôi nhận thấy 690 phút và 720 phút đều có thể đúng, tùy câu hỏi đang được đặt ra. Nếu chỉ nhìn thấy 690 phút, người quản lý sẽ khó biết 30 phút còn lại đã đi đâu.

Vì vậy, tôi chọn đặt tổng gốc, tổng giả định bỏ trùng và tổng đã duyệt cạnh nhau. Tôi cũng muốn người quản lý bấm vào cảnh báo trùng để xem cả bản ghi đầu tiên và bản ghi nhập lại. Với dòng 12, họ có thể so sánh hai lần ghi công việc trước khi quyết định giữ hay loại.

Để kiểm tra quyết định này, tôi đối chiếu kết quả theo cả người và dự án. Sau khi loại dòng 12, tổng của Alice và dự án Alpha phải cùng giảm 30 phút. Khi hoàn tác, cả hai phải trở về giá trị ban đầu. Phép kiểm tra đó giúp tôi đánh giá ứng dụng bằng một tình huống người quản lý thực sự gặp khi rà soát báo cáo.
