/* Khoảng trắng đáy mọi trang in (trừ trang cuối) khi Header đặt "Chỉ trang đầu".
   Nguyên nhân: buildPrint() đo phần đầu trang (header/legend/đệm) trên TRANG 1
   rồi trừ đúng số đó cho MỌI trang. Trang 2+ không có header nên mỗi trang hụt
   đúng chiều cao header (đo trên Chromium với file thật: 84–102px/trang so với
   11px khi không có header).
   jsdom không đo được DOM nên chạy nhánh ước lượng — nhánh đó cùng lỗi.       */
const { loadApp, closeApp, makeState } = require("../helpers/env");

exports.name = "in — phần đầu trang tính theo TỪNG trang, không lấy trang 1 áp cho tất cả";

exports.run = function (t) {
  const APP = loadApp({ silent: true });
  const doc = APP.__dom.window.document;
  // số hàng dữ liệu trên từng trang in
  const rowsPerPage = hdrOn => {
    const p = APP.state.print;
    p.hdr.on = hdrOn;
    p.hdr.c = "<b>BẢNG TIẾN ĐỘ THI CÔNG</b>\nDự án: Thử nghiệm\nGói thầu: Xây lắp 1";
    p.hdr.st.c.fs = 15;
    APP.buildPrint();
    return [...doc.querySelectorAll("#printRoot .pr-page")]
      .map(pg => pg.querySelectorAll("table.pgrid tr").length - 1);
  };
  try {
    makeState(APP, { tasks: Array.from({ length: 200 }, (_, i) => ({ name: "Việc " + (i + 1), dur: 2 })) });
    APP.renderAll();

    const none = rowsPerPage("none"), first = rowsPerPage("first"),
          every = rowsPerPage("every"), end = rowsPerPage("end");
    t.ok(none.length >= 4, "đủ nhiều trang để có trang giữa (" + none.length + " trang)");
    t.ok(every[0] < none[0], "header chiếm chỗ thật: trang có header chứa ít hàng hơn");

    t.case("Header chỉ trang đầu: trang 2+ dùng trọn chiều cao như khi không có header");
    t.eq(first[0], every[0], "trang 1 có header → chứa bằng trường hợp header mọi trang");
    t.eq(first[1], none[1], "trang 2 không có header → chứa bằng trường hợp không header");
    t.eq(first[2], none[2], "trang 3 cũng vậy");

    t.case("Header chỉ trang cuối: các trang trước không bị trừ chỗ header");
    t.eq(end[0], none[0], "trang 1 không có header");
    t.eq(end[1], none[1], "trang 2 không có header");

    t.case("Header mọi trang: giữ nguyên như trước");
    t.eq(every[1], every[0], "trang 2 chứa bằng trang 1");
  } finally { closeApp(APP); }
};
