/* Lượt kiểm tra lỗi tồn đọng (đã tái hiện trên Chromium trước khi sửa):
   A1 — màu/dáng riêng do hộp Bar Style cũ ghi (tk.bar.color/shape) chặn mọi
        thay đổi qua hộp Bar Styles của công việc đó, và không xóa được
   A2 — gõ một ký tự vào ô chỉ đọc cố định (cột Kết thúc, ô dòng tổng) làm ô
        hiện chữ vừa gõ thay cho ngày thật
   B3 — nhãn Trái/Phải đặt trong bảng Bar Styles không được chừa chỗ ở mép
        thang thời gian → nhãn của thanh đầu bị cắt mất                      */
const { loadApp, closeApp, makeState } = require("../helpers/env");

exports.name = "audit — style riêng cũ, ô chỉ đọc, chỗ cho nhãn mép";

exports.run = function (t) {
  const APP = loadApp({ silent: true });
  const win = APP.__dom.window, doc = win.document;
  const $ = s => doc.querySelector(s);
  const cell = (r, c) => doc.querySelector('#gridBody tr[data-i="' + r + '"]').children[c].querySelector("input,textarea");
  const leafRects = () => [...doc.querySelectorAll("#ganttSvg rect.bar-leaf")];
  try {
    t.case("A1: công việc có màu riêng cũ — đổi màu trong Bar Styles thì áp được");
    makeState(APP, { tasks: [{ name: "A", dur: 3 }, { name: "B", dur: 2, bar: { shape: "thick", color: "#ff0000" } }] });
    APP.renderAll();
    t.eq(leafRects()[1].getAttribute("fill"), "#ff0000", "trước: màu riêng cũ");
    win.openBarStyleTask(1);
    $("#bsxMdColor").value = "#00aa00";
    $("#bsxOk").click();
    t.eq(leafRects()[1].getAttribute("fill"), "#00aa00", "sau: màu vừa chọn");
    t.eq(APP.state.tasks[1].bar.color, undefined, "màu riêng cũ đã bỏ");

    t.case("A1: dáng riêng cũ hiện trong hộp và đưa về dáng chung được");
    win.openBarStyleTask(1);
    t.ne($("#bsxShapeRow").style.display, "none", "chỉnh riêng vẫn thấy dòng dáng thanh");
    t.eq($("#bsxShape").value, "thick", "hiện dáng riêng đang dùng");
    $("#bsxShape").value = "";
    $("#bsxOk").click();
    t.eq(APP.state.tasks[1].bar.shape, undefined, "bỏ dáng riêng");
    t.eq(leafRects()[1].getAttribute("height"), "14", "theo dáng chung (bo góc)");
    t.eq(APP.state.barStyle.shape, "rounded", "dáng chung không bị đụng");

    t.case("A1: công việc không có dáng riêng → hộp hiện 'Theo dáng chung'");
    win.openBarStyleTask(0);
    t.eq($("#bsxShape").value, "");
    $("#bsxShape").value = "slim";
    $("#bsxOk").click();
    t.eq(APP.state.tasks[0].bar.shape, "slim", "đặt dáng riêng cho đúng công việc này");
    t.eq(APP.state.barStyle.shape, "rounded");

    t.case("A2: gõ vào ô chỉ đọc cố định thì không vào chế độ gõ");
    [false, true].forEach(wrap => {
      makeState(APP, { tasks: [{ name: "Cha" }, { name: "Con", level: 1, dur: 2 }], font: { size: 12, wrap } });
      APP.renderAll();
      const cases = [[1, "finish"], [0, "finish"], [0, "start"], [0, "dur"], [0, "res"]];
      for (const [r, k] of cases) {
        const c = APP.colIdxOf(k);
        APP.focusCell(r, c);
        const el = cell(r, c), v0 = el.value;
        el.dispatchEvent(new win.KeyboardEvent("keydown", { key: "x", bubbles: true }));
        t.eq(el.readOnly, true, "wrap=" + wrap + " dòng " + r + " cột " + k + ": phím ký tự");
        t.eq(el.value, v0, "wrap=" + wrap + " dòng " + r + " cột " + k + ": giữ nguyên giá trị");
        el.dispatchEvent(new win.MouseEvent("dblclick", { bubbles: true }));
        t.eq(el.readOnly, true, "wrap=" + wrap + " dòng " + r + " cột " + k + ": double-click");
        el.blur();
      }
      APP.focusCell(1, APP.colIdxOf("dur"));
      cell(1, APP.colIdxOf("dur")).dispatchEvent(new win.KeyboardEvent("keydown", { key: "5", bubbles: true }));
      t.eq(cell(1, APP.colIdxOf("dur")).readOnly, false, "wrap=" + wrap + " ô nhập được vẫn gõ được");
      cell(1, APP.colIdxOf("dur")).blur();
    });

    t.case("B3: nhãn Trái đặt trong Bar Styles được chừa chỗ như cấu hình cũ");
    const padFor = (legacyLeft, ruleLeft) => {
      makeState(APP, { tasks: [{ name: "Đào móng hố ga", dur: 5 }] });
      APP.renderAll();
      APP.state.barStyle.labels.left = legacyLeft;
      APP.state.barStyles.forEach(st => { st.text.left = ruleLeft; });
      APP.renderAll();
      return APP.buildTimeline().labelPadPx;
    };
    const viaLegacy = padFor("name", "");
    t.ok(viaLegacy > 8, "mốc so sánh: cấu hình cũ có chừa chỗ (" + viaLegacy + ")");
    t.eq(padFor("", "name"), viaLegacy, "nhãn Trái trong Bar Styles");
    t.eq(padFor("", ""), 8, "không có nhãn Trái → không chừa thừa");

    t.case("B3: nhãn Phải đặt trong Bar Styles được chừa chỗ khi Auto fit");
    const daysFor = (legacyRight, ruleRight) => {
      makeState(APP, { tasks: [{ name: "Đào móng hố ga", dur: 5 }] });
      APP.renderAll();
      APP.state.ts.auto = 1;
      APP.state.barStyle.labels.right = legacyRight;
      APP.state.barStyles.forEach(st => { st.text.right = ruleRight; });
      APP.renderAll();
      return APP.buildTimeline().days;
    };
    t.eq(daysFor("res", "name"), daysFor("name", "name"), "nhãn Phải = Tên trong Bar Styles");
  } finally {
    closeApp(APP);
  }
};
