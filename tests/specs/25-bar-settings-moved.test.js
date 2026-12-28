/* Các thiết lập của hộp Bar Style cũ (#barOverlay, không còn nút nào mở được)
   chuyển về chỗ dùng được (CLAUDE.md §3.2):
     dáng thanh        → hộp Bar Styles (chỉ khi chỉnh chung)
     màu chữ nhãn      → ribbon Text Bar
     đường phụ thuộc   → hộp Gridlines                                       */
const { loadApp, closeApp, makeState } = require("../helpers/env");

exports.name = "bar settings — dáng thanh, màu chữ nhãn, đường phụ thuộc";

exports.run = function (t) {
  const APP = loadApp({ silent: true });
  const win = APP.__dom.window, doc = win.document;
  const $ = s => doc.querySelector(s);
  const change = (el, v) => { el.value = v; el.dispatchEvent(new win.Event("change", { bubbles: true })); };
  const setup = () => {
    makeState(APP, { tasks: [{ name: "A", dur: 3 }, { name: "B", dur: 2, preds: "1" }] });
    APP.renderAll();
  };
  const linkPath = () => doc.querySelector("#ganttSvg path.link");
  try {
    t.case("đường phụ thuộc: hộp Gridlines hiện đúng thiết lập đang dùng");
    setup();
    APP.state.barStyle.link = { t: "dot", c: "#123456" };
    $("#btnGridlines").click();
    t.ok($("#glLkT") && $("#glOverlay").contains($("#glLkT")), "ô kiểu nét nằm trong Gridlines");
    t.eq($("#glLkT").value, "dot");
    t.eq($("#glLkC").value, "#123456");
    $("#glCancel").click();

    t.case("đường phụ thuộc: đổi rồi OK → áp vào biểu đồ");
    setup();
    $("#btnGridlines").click();
    $("#glLkT").value = "dash"; $("#glLkC").value = "#aa0000";
    $("#glOk").click();
    t.eq(APP.state.barStyle.link, { t: "dash", c: "#aa0000" });
    t.eq(linkPath().getAttribute("stroke-dasharray"), "5 3");
    t.eq(linkPath().getAttribute("stroke"), "#aa0000");

    t.case("đường phụ thuộc: Hủy thì không đổi");
    $("#btnGridlines").click();
    $("#glLkT").value = "solid";
    $("#glCancel").click();
    t.eq(APP.state.barStyle.link.t, "dash");

    t.case("dáng thanh: hộp Bar Styles hiện và ghi state.barStyle.shape");
    setup();
    $("#btnBar").click();
    t.ok($("#bsxShape") && $("#bsxOverlay").contains($("#bsxShape")), "ô dáng thanh nằm trong Bar Styles");
    t.eq($("#bsxShape").value, "rounded");
    t.ne($("#bsxShapeRow").style.display, "none", "chỉnh chung → hiện");
    $("#bsxShape").value = "thick";
    $("#bsxOk").click();
    t.eq(APP.state.barStyle.shape, "thick");
    $("#btnBar").click();
    $("#bsxShape").value = "square";
    $("#bsxCancel").click();
    t.eq(APP.state.barStyle.shape, "thick", "Hủy thì không đổi");

    t.case("dáng thanh: chỉnh riêng một công việc thì ghi vào công việc đó, không đụng dáng chung");
    APP.__dom.window.openBarStyleTask(0);
    $("#bsxShape").value = "slim";
    $("#bsxOk").click();
    t.eq(APP.state.tasks[0].bar.shape, "slim");
    t.eq(APP.state.barStyle.shape, "thick");

    t.case("màu chữ nhãn: ô màu trên ribbon Text Bar");
    setup();
    t.ok($("#qTc"), "có ô #qTc");
    t.eq($("#qTc").value, "#1d2733", "chưa đặt màu → hiện màu mặc định");
    change($("#qTc"), "#ff0000");
    t.eq(APP.state.barStyle.text.c, "#ff0000");
    change($("#qTc"), "#1d2733");
    t.eq(APP.state.barStyle.text.c, "", "về màu mặc định → bỏ ghi đè (giữ chữ trắng trong thanh)");

    t.case("hộp Bar Style cũ đã gỡ, app nạp không lỗi");
    t.eq($("#barOverlay"), null);
    t.eq(typeof APP.__dom.window.openBarStyle, "undefined");
    t.eq(APP.__errors.length, 0, "không lỗi khi nạp: " + APP.__errors.map(e => e.message).join("; "));
  } finally {
    closeApp(APP);
  }
};
