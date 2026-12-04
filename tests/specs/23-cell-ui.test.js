/* Ô bảng: wrap mặc định, con trỏ chuột, gõ qua bộ gõ IME, đậm dòng tổng (CLAUDE.md §3.1 §7). */
const { loadApp, closeApp, makeState } = require("../helpers/env");

exports.name = "cell ui — wrap mặc định, con trỏ, gõ IME, đậm dòng tổng";

exports.run = function (t) {
  const APP = loadApp({ silent: true });
  const win = APP.__dom.window, doc = win.document;
  const cell = (r, c) => doc.querySelector('#gridBody tr[data-i="' + r + '"]').children[c].querySelector("input,textarea");
  /* jsdom không có stylesheet mặc định của trình duyệt. Chromium đặt sẵn
     cursor:text cho input/textarea và font-weight riêng cho textarea — đó
     chính là thứ gây lỗi con trỏ và lỗi cột Tên không đậm. Giả lập hai thuộc
     tính đó ở độ ưu tiên thấp nhất, đặt ĐẦU <head> để CSS của app thắng khi hòa. */
  const ua = doc.createElement("style");
  ua.textContent = "input,textarea{cursor:text} textarea{font-weight:400}";
  doc.head.insertBefore(ua, doc.head.firstChild);
  try {
    t.case("dự án mới bật Wrap text cho mọi cột");
    APP.newProject();
    t.eq(APP.state.font.wrap, true);
    t.eq(cell(0, APP.colIdxOf("name")).tagName, "TEXTAREA", "cột Tên dùng ô xuống dòng");

    t.case("hồ sơ cũ: giữ nguyên thiết lập wrap đã lưu");
    makeState(APP, { tasks: [{ name: "A", dur: 2 }], font: { family: "Arial", size: 12, wrap: false } });
    APP.renderAll();
    t.eq(APP.state.font.wrap, false);
    makeState(APP, { tasks: [{ name: "A", dur: 2 }], font: undefined });
    APP.renderAll();
    t.eq(APP.state.font.wrap, false, "hồ sơ không có font → như trước đây, không wrap");

    t.case("ô chưa từng focus vẫn hiện con trỏ dấu cộng, chỉ ô đang gõ mới chữ I");
    [false, true].forEach(wrap => {
      makeState(APP, { tasks: [{ name: "Có dữ liệu", dur: 2 }, { name: "" }], font: { size: 12, wrap } });
      APP.renderAll();
      for (const r of [0, 1]) for (const c of [1, 2])
        t.eq(win.getComputedStyle(cell(r, c)).cursor, "cell", "wrap=" + wrap + " ô " + r + "," + c);
      const el = cell(0, 1);
      el.dispatchEvent(new win.MouseEvent("dblclick", { bubbles: true }));
      t.eq(win.getComputedStyle(el).cursor, "text", "wrap=" + wrap + " ô đang gõ");
      t.eq(win.getComputedStyle(cell(1, 1)).cursor, "cell", "wrap=" + wrap + " ô khác khi đang gõ");
      el.blur();
    });

    t.case("ô đang chọn nhận phím từ bộ gõ IME (Process / 229) → vào chế độ gõ");
    [false, true].forEach(wrap => {
      makeState(APP, { tasks: [{ name: "" }, { name: "Cũ" }], font: { size: 12, wrap } });
      APP.renderAll();
      for (const r of [0, 1]) {
        APP.focusCell(r, 1);
        const el = cell(r, 1);
        t.ok(el.readOnly, "wrap=" + wrap + " dòng " + r + " đang ở chế độ chọn");
        el.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Process", keyCode: 229, bubbles: true }));
        t.eq(el.readOnly, false, "wrap=" + wrap + " dòng " + r + " mở cho bộ gõ");
        t.eq(el.value, "", "wrap=" + wrap + " dòng " + r + " gõ đè nội dung như Excel");
        el.blur();
      }
    });

    t.case("dòng tổng: cột Tên và Nhân lực cũng đậm khi bật Wrap text");
    [false, true].forEach(wrap => {
      makeState(APP, { tasks: [{ name: "Cha" }, { name: "Con", level: 1, dur: 2 }], font: { size: 12, wrap } });
      APP.renderAll();
      for (const k of ["name", "dur", "start", "finish", "res"])
        t.eq(win.getComputedStyle(cell(0, APP.colIdxOf(k))).fontWeight, "600", "wrap=" + wrap + " cột " + k);
      t.ne(win.getComputedStyle(cell(1, APP.colIdxOf("name"))).fontWeight, "600", "wrap=" + wrap + " dòng con không đậm");
    });
  } finally {
    closeApp(APP);
  }
};
