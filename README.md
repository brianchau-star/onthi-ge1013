# GE1013 Cram — ôn thi trắc nghiệm thích ứng

Web tĩnh (GitHub Pages / mở file trực tiếp), không backend, tiến độ lưu **trên trình duyệt** (localStorage).

- `index.html` — **Cram mode**: hàng đợi tự động theo hạn thi, ôn cách quãng, phản hồi kèm giải thích tiếng Việt, hình minh hoạ, bẫy đáp án.
- `legacy.html` — thư viện câu hỏi / app cũ (Luyện, Lướt, Thi thử, Danh sách).
- `visualizations/preview.html` — xem tất cả hình minh hoạ.

## Cách học
- Chọn đáp án (click hoặc phím `1–4`/`A–D`) = **chắc chắn**. `Shift`+chọn, hoặc bật nút 🤔 = **chưa chắc**. `0` = không biết. `Enter` = câu tiếp.
- Sai → ôn lại sau ~5 phút; đúng-chưa-chắc → ~10 phút; đúng-chắc → ~45 phút; ôn cách quãng thành công → khoảng giãn dần, luôn gói gọn trước giờ thi.
- **Đã thuộc** chỉ được tính khi trả lời đúng & chắc ở lần ôn *cách quãng* (không tính lặp lại ngay, không tính sau khi xem đáp án, không tính thử thách hình ảnh).
- Tần suất câu xuất hiện trong ~230 lượt làm bài LMS chỉ là *bằng chứng lịch sử* để ưu tiên, không phải xác suất ra đề.
- **Bẫy**: 20 câu có đáp án LMS khác kiến thức khoa học — hiển thị song song "đáp án LMS" và "khoa học", không tính vào mức thuộc của concept.

## Dữ liệu
- `data.js` — 1 704 câu (đáp án LMS đã xác minh; không bao giờ bị ghi đè).
- `concepts.js` — 378 đơn vị kiến thức nguyên tử (mỗi câu thuộc đúng 1 concept), sinh từ `concepts/*.json` bằng `tools/build-concepts.py`.
- `traps.js` — câu có khoá LMS mâu thuẫn khoa học (lý do biên soạn trong `tools/trap-reasons.json`).
- `qmeta.js` — chủ đề của từng câu.

## Dev
```
node --test tests/                       # acceptance tests (đồng hồ giả lập)
python3 tools/build-concepts.py          # gộp + kiểm tra concept, sinh concepts.js/traps.js
node tools/check-viz.js visualizations/<module>.js
```
Mã: `js/scheduler.js` (lập lịch, thuần), `js/model.js` (concept/nhóm/bẫy, xáo đáp án an toàn), `js/store.js` (lưu, migrate từ `onthi_v1`, xuất/nhập), `js/app.js` (UI). Hình minh hoạ: `visualizations/registry.js` + 4 module SVG.
