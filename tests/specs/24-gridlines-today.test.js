/* Hộp Gridlines → mục Current Date: bật/tắt vạch "hôm nay" (CLAUDE.md §3.2).
   Trước đây ô tích này chỉ nằm trong hộp Bar Style cũ, không còn nút nào mở được. */
const { loadApp, closeApp, makeState } = require("../helpers/env");

exports.name = "gridlines — Current Date bật/tắt vạch hôm nay";

exports.run = function (t) {
  const APP = loadApp({ silent: true });
  const doc = APP.__dom.window.document;
  const $ = s => doc.querySelector(s);
  const lines = () => doc.querySelectorAll("#ganttSvg line.todayline").length;
  const setup = today => {
    makeState(APP, { start: APP.toISO(new Date()), tasks: [{ name: "Đang thi công", dur: 30 }] });
    APP.state.barStyle.today = today;
    APP.renderAll();
  };
  try {
    t.case("hộp Gridlines có ô tích Current Date, phản ánh thiết lập hiện tại");
    setup(1);
    $("#btnGridlines").click();
    t.ok($("#glToday"), "ô #glToday nằm trong hộp Gridlines");
    t.ok($("#glOverlay").contains($("#glToday")));
    t.eq($("#glToday").checked, true);
    $("#glCancel").click();
    setup(0);
    $("#btnGridlines").click();
    t.eq($("#glToday").checked, false, "hồ sơ đã tắt vạch → ô bỏ tích");
    $("#glCancel").click();

    t.case("bỏ tích rồi OK → tắt vạch hôm nay");
    setup(1);
    t.eq(lines(), 2, "trước: có vạch");
    $("#btnGridlines").click();
    $("#glToday").checked = false;
    $("#glOk").click();
    t.eq(APP.state.barStyle.today, 0);
    t.eq(lines(), 0, "sau: hết vạch");

    t.case("tích lại rồi OK → bật vạch hôm nay");
    $("#btnGridlines").click();
    $("#glToday").checked = true;
    $("#glOk").click();
    t.eq(APP.state.barStyle.today, 1);
    t.eq(lines(), 2);

    t.case("Cancel thì không đổi gì");
    $("#btnGridlines").click();
    $("#glToday").checked = false;
    $("#glCancel").click();
    t.eq(APP.state.barStyle.today, 1);
    t.eq(lines(), 2);
  } finally {
    closeApp(APP);
  }
};
