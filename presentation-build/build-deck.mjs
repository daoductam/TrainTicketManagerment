import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const W = 1280;
const H = 720;
const FONT = "Inter";
const C = {
  navy: "#071725",
  navy2: "#0D2941",
  navy3: "#133B58",
  ink: "#0B1F33",
  white: "#FFFFFF",
  paper: "#F5F8FA",
  pale: "#E9F4F7",
  cyan: "#52D9F5",
  cyan2: "#B9F3FF",
  teal: "#36C6B7",
  red: "#F45B69",
  amber: "#F3B65B",
  green: "#45D69A",
  blue: "#4C8DFF",
  line: "#D3E1E8",
  muted: "#6D8292",
  mutedDark: "#9CB0C0",
  gray: "#EEF3F6",
};

const OUT = path.resolve("presentation-output/TrainTicketManagerment_BTL_QLDA_2026_final_v2.pptx");
const BUILD = path.resolve("presentation-build");
const CANDIDATE = path.join(BUILD, "candidate.pptx");
const SKILL_DIR = "/Users/daoductam/.codex/plugins/cache/openai-primary-runtime/presentations/26.1218.11356/skills/presentations";
const RUNTIME_PYTHON = "/Users/daoductam/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3.12";

const noLine = { style: "solid", fill: "none", width: 0 };
const line = (fill, width = 1) => ({ style: "solid", fill, width });

function addShape(slide, geometry, position, fill = "none", border = noLine, name) {
  return slide.shapes.add({ geometry, position, fill, line: border, ...(name ? { name } : {}) });
}

function addText(slide, text, position, style = {}, name) {
  const s = slide.shapes.add({
    geometry: "textbox",
    position,
    fill: "none",
    line: noLine,
    ...(name ? { name } : {}),
  });
  s.text = text;
  s.text.style = {
    fontFamily: FONT,
    color: C.ink,
    fontSize: "17pt",
    alignment: "left",
    ...style,
  };
  return s;
}

function addRound(slide, x, y, w, h, fill, radius = "rounded-xl", border = noLine, name) {
  return slide.shapes.add({
    geometry: "roundRect",
    position: { left: x, top: y, width: w, height: h },
    fill,
    line: border,
    borderRadius: radius,
    ...(name ? { name } : {}),
  });
}

function addRect(slide, x, y, w, h, fill, border = noLine, name) {
  return addShape(slide, "rect", { left: x, top: y, width: w, height: h }, fill, border, name);
}

function addCircle(slide, x, y, d, fill, border = noLine, name) {
  return addShape(slide, "ellipse", { left: x, top: y, width: d, height: d }, fill, border, name);
}

function addLine(slide, x, y, w, h, fill, name) {
  return addRect(slide, x, y, w, h, fill, noLine, name);
}

function addPill(slide, text, x, y, w, fill, color = C.white, border = noLine) {
  addRound(slide, x, y, w, 28, fill, "rounded-full", border);
  addText(slide, text, { left: x + 8, top: y + 4, width: w - 16, height: 20 }, {
    fontSize: "10pt", bold: true, color, alignment: "center",
  });
}

function bullet(slide, text, x, y, w, color = C.cyan, textColor = C.ink, size = "15pt", h = 32) {
  addCircle(slide, x, y + 8, 8, color);
  addText(slide, text, { left: x + 18, top: y, width: w - 18, height: h }, {
    fontSize: size, color: textColor,
  });
}

function title(slide, kicker, headline, sub, dark = false) {
  const tc = dark ? C.white : C.ink;
  const sc = dark ? C.mutedDark : C.muted;
  addText(slide, kicker.toUpperCase(), { left: 72, top: 42, width: 520, height: 20 }, {
    fontSize: "10pt", bold: true, color: dark ? C.cyan : C.teal,
  }, "Kicker");
  addText(slide, headline, { left: 72, top: 70, width: 1050, height: 55 }, {
    fontSize: "30pt", bold: true, color: tc,
  }, "Title");
  if (sub) addText(slide, sub, { left: 72, top: 126, width: 1060, height: 36 }, {
    fontSize: "14pt", color: sc,
  }, "Subtitle");
}

function footer(slide, page, source, dark = false) {
  const c = dark ? "#496579" : "#7C929F";
  addLine(slide, 72, 674, 1136, 1, dark ? "#1E3A50" : C.line);
  addText(slide, source, { left: 72, top: 686, width: 950, height: 18 }, {
    fontSize: "8.5pt", color: c,
  }, "Source");
  addText(slide, String(page).padStart(2, "0"), { left: 1160, top: 684, width: 48, height: 20 }, {
    fontSize: "10pt", bold: true, color: dark ? C.cyan : C.navy3, alignment: "right",
  }, "Page");
}

function notes(slide, note, sources) {
  slide.speakerNotes.text = `Notes\n${note}\n\nSources\n${sources}`;
}

function stationNode(slide, x, y, label, active = false) {
  addCircle(slide, x - 8, y - 8, 16, active ? C.red : C.white, line(active ? C.red : C.cyan, 2));
  addText(slide, label, { left: x - 42, top: y + 14, width: 84, height: 32 }, {
    fontSize: "10pt", color: C.ink, alignment: "center",
  });
}

function serviceBox(slide, x, y, w, h, label, port, fill = C.navy2, accent = C.cyan, body = "") {
  addRound(slide, x, y, w, h, fill, "rounded-lg", line(accent, 1.2));
  addText(slide, label, { left: x + 12, top: y + 10, width: w - 24, height: 30 }, {
    fontSize: "15pt", bold: true, color: C.white,
  });
  if (port) addPill(slide, port, x + 12, y + h - 35, 76, accent, C.navy);
  if (body) addText(slide, body, { left: x + 12, top: y + 42, width: w - 24, height: h - 72 }, {
    fontSize: "10pt", color: C.cyan2,
  });
}

function addCallout(slide, value, label, x, y, w, fill, valueColor = C.white, labelColor = C.white) {
  addRound(slide, x, y, w, 110, fill, "rounded-xl");
  addText(slide, value, { left: x + 18, top: y + 16, width: w - 36, height: 42 }, {
    fontSize: "28pt", bold: true, color: valueColor,
  });
  addText(slide, label, { left: x + 18, top: y + 66, width: w - 36, height: 30 }, {
    fontSize: "12pt", color: labelColor,
  });
}

async function readBlob(file) {
  const bytes = await fs.readFile(file);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

function baseSlide(presentation, dark = false) {
  const slide = presentation.slides.add();
  slide.background.fill = dark ? C.navy : C.paper;
  if (!dark) {
    addCircle(slide, 1186, 34, 16, C.red);
    addCircle(slide, 1208, 34, 16, C.cyan);
  }
  return slide;
}

async function build() {
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.mkdir(BUILD, { recursive: true });
  const presentation = Presentation.create({ slideSize: { width: W, height: H } });
  const coverBlob = await readBlob(path.join(BUILD, "assets/cover-concept.png"));

  // 1. Cover
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.navy;
    slide.images.add({ blob: coverBlob, contentType: "image/png", fit: "cover", position: { left: 0, top: 0, width: W, height: H } });
    addRect(slide, 0, 0, 650, H, C.navy);
    addRect(slide, 620, 0, 180, H, "#071725CC");
    addText(slide, "ĐỒ ÁN QUẢN LÝ DỰ ÁN CNTT", { left: 72, top: 76, width: 520, height: 24 }, {
      fontSize: "11pt", bold: true, color: C.cyan,
    });
    addText(slide, "Hệ thống bán vé điện tử\nsử dụng mã QR", { left: 72, top: 140, width: 580, height: 150 }, {
      fontSize: "34pt", bold: true, color: C.white,
    }, "Title");
    addText(slide, "Tuyến đường sắt đô thị Nhổn – Ga Hà Nội\nGiai đoạn 1: đoạn Nhổn – Cầu Giấy", { left: 76, top: 316, width: 500, height: 70 }, {
      fontSize: "17pt", color: C.cyan2,
    }, "Subtitle");
    addLine(slide, 76, 430, 120, 3, C.red);
    addText(slide, "Nhóm thực hiện", { left: 76, top: 456, width: 520, height: 28 }, {
      fontSize: "12pt", color: C.white,
    });
    addText(slide, "05/10/2026 – 11/12/2026", { left: 1004, top: 650, width: 200, height: 22 }, {
      fontSize: "10pt", color: C.cyan2, alignment: "right",
    });
    notes(slide, "Mở đầu bằng bài toán chuyển hoạt động bán và kiểm soát vé sang một luồng số có thể truy vết.", "BTL_QLDACNTT.docx, Phần I và Chương 1. Hình minh họa bìa là concept art được tạo riêng cho deck, không phải ảnh hiện trường.");
  }

  // 2. Problem and opportunity
  {
    const slide = baseSlide(presentation);
    title(slide, "01 · Bối cảnh", "Điểm nghẽn nằm ở quầy vé và dữ liệu rời rạc", "Đề tài gom trải nghiệm hành khách và khả năng đối soát về cùng một luồng nghiệp vụ");
    addRound(slide, 72, 192, 500, 398, C.white, "rounded-xl", line(C.line, 1));
    addText(slide, "VẤN ĐỀ TRONG QUY TRÌNH HIỆN TẠI", { left: 100, top: 218, width: 420, height: 24 }, { fontSize: "11pt", bold: true, color: C.red });
    bullet(slide, "Phụ thuộc vào thao tác bán vé trực tiếp của nhân viên", 100, 266, 420, C.red, C.ink, "15pt", 42);
    bullet(slide, "Thời gian chờ tăng vào giờ cao điểm", 100, 326, 420, C.red, C.ink, "15pt", 42);
    bullet(slide, "Token phát sinh nhu cầu cấp phát, thu hồi và xử lý thất lạc", 100, 386, 420, C.red, C.ink, "15pt", 48);
    bullet(slide, "Thanh toán, vé và sử dụng vé khó liên kết để đối soát", 100, 458, 420, C.red, C.ink, "15pt", 48);
    addRound(slide, 622, 192, 586, 398, C.navy, "rounded-xl");
    addText(slide, "CƠ HỘI CỦA HỆ THỐNG QR", { left: 656, top: 218, width: 500, height: 24 }, { fontSize: "11pt", bold: true, color: C.cyan });
    addText(slide, "Một vé điện tử,\nmột trạng thái xuyên suốt", { left: 656, top: 258, width: 380, height: 84 }, { fontSize: "25pt", bold: true, color: C.white });
    addLine(slide, 658, 382, 480, 2, C.navy3);
    const xs = [680, 820, 960, 1100];
    const labels = ["Chọn ga", "Tính giá", "Thanh toán", "Xác thực"];
    for (let i = 0; i < xs.length; i++) {
      addCircle(slide, xs[i], 430, 44, i === 3 ? C.red : C.cyan);
      addText(slide, String(i + 1), { left: xs[i], top: 440, width: 44, height: 24 }, { fontSize: "14pt", bold: true, color: C.navy, alignment: "center" });
      addText(slide, labels[i], { left: xs[i] - 30, top: 486, width: 104, height: 24 }, { fontSize: "11pt", color: C.cyan2, alignment: "center" });
      if (i < xs.length - 1) addLine(slide, xs[i] + 44, 451, xs[i + 1] - xs[i] - 44, 2, C.cyan);
    }
    addText(slide, "Mục tiêu: giảm thao tác thủ công, giữ dữ liệu giao dịch có thể truy vết", { left: 656, top: 542, width: 500, height: 24 }, { fontSize: "12pt", color: C.white });
    footer(slide, 2, "Nguồn: BTL_QLDACNTT, mục 1.2; hồ sơ TTQ-9, TTQ-10");
    notes(slide, "Nhấn mạnh lý do đề tài không chỉ là một màn hình mua vé. Giá trị nằm ở liên kết thanh toán, phát hành vé, quét vé và đối soát.", "BTL_QLDACNTT.docx, mục 1.2.1–1.2.3; QLDA_CNTT/1.1_Khoi_tao_du_an/TTQ-9_1_1_1_Xac_dinh_muc_tieu_du_an.docx.");
  }

  // 3. Charter and scope
  {
    const slide = baseSlide(presentation);
    title(slide, "02 · Tôn chỉ dự án", "Chốt phạm vi nhỏ để kiểm chứng luồng cốt lõi", "Giai đoạn 1 giới hạn ở đoạn Nhổn – Cầu Giấy, với 50 ngày và các tiêu chí nghiệm thu định lượng");
    addRound(slide, 72, 194, 430, 420, C.navy, "rounded-xl");
    addText(slide, "ĐÍCH ĐẾN CỦA DỰ ÁN", { left: 104, top: 222, width: 340, height: 22 }, { fontSize: "11pt", bold: true, color: C.cyan });
    addText(slide, "Phần mềm bán vé lượt tại kiosk: chọn ga, tính giá, thanh toán, phát hành QR, xác thực vé và quản trị dữ liệu.", { left: 104, top: 262, width: 350, height: 122 }, { fontSize: "16pt", bold: true, color: C.white });
    addPill(slide, "50 NGÀY", 104, 430, 108, C.red, C.white);
    addPill(slide, "NHỔN – CẦU GIẤY", 224, 430, 176, C.cyan, C.navy);
    addText(slide, "05/10/2026 → 11/12/2026", { left: 104, top: 486, width: 340, height: 24 }, { fontSize: "13pt", color: C.cyan2 });
    addText(slide, "Đơn vị vận hành dự kiến: Hanoi Metro", { left: 104, top: 532, width: 340, height: 22 }, { fontSize: "11pt", color: C.mutedDark });
    addText(slide, "Đoạn tuyến trong giai đoạn 1", { left: 588, top: 208, width: 500, height: 24 }, { fontSize: "11pt", bold: true, color: C.teal });
    addLine(slide, 620, 320, 496, 4, C.cyan);
    const stations = ["Nhổn", "Minh Khai", "Phú Diễn", "Cầu Diễn", "Lê Đức Thọ", "ĐHQG HN", "Chùa Hà", "Cầu Giấy"];
    stations.forEach((s, i) => stationNode(slide, 620 + i * 70, 322, s, i === 0 || i === 7));
    addText(slide, "Trong phạm vi", { left: 588, top: 410, width: 180, height: 22 }, { fontSize: "11pt", bold: true, color: C.teal });
    bullet(slide, "Kiosk bán vé lượt, ga, hành trình và bảng giá", 588, 444, 550, C.teal, C.ink, "14pt", 30);
    bullet(slide, "Thanh toán, phát hành và xác thực QR", 588, 484, 550, C.teal, C.ink, "14pt", 30);
    bullet(slide, "Quản lý giao dịch, báo cáo, phân quyền, nhật ký", 588, 524, 550, C.teal, C.ink, "14pt", 30);
    addText(slide, "Ngoài phạm vi: ứng dụng di động, theo dõi vị trí tàu, AI camera, mở rộng toàn mạng lưới", { left: 588, top: 580, width: 550, height: 24 }, { fontSize: "10.5pt", color: C.muted });
    footer(slide, 3, "Nguồn: BTL_QLDACNTT, mục 1.5; TTQ-10; TTQ-18 seed dữ liệu tham chiếu");
    notes(slide, "Đây là slide để chốt phạm vi với người nghe. Chỉ rõ điểm đầu, điểm cuối và những gì nhóm chủ động loại khỏi giai đoạn 1.", "BTL_QLDACNTT.docx, mục 1.5; QLDA_CNTT/1.1_Khoi_tao_du_an/TTQ-10_1_1_2_Xac_dinh_pham_vi_du_an.docx; TTQ-18_seed_du_lieu_tham_chieu.sql.");
  }

  // 4. Business flow and delivered code
  {
    const slide = baseSlide(presentation);
    title(slide, "03 · Luồng nghiệp vụ", "Một giao dịch đi từ chọn hành trình đến QR và cổng kiểm soát", "Đề tài hướng tới kiosk; code hiện tại hiện thực hóa Client Portal và Admin Dashboard để mô phỏng, quản trị và kiểm tra luồng");
    addRound(slide, 72, 190, 1136, 214, C.white, "rounded-xl", line(C.line, 1));
    const stepX = [110, 320, 530, 740, 950];
    const stepLabels = ["Tìm lịch trình", "Chọn vé\nvà hành khách", "Tạo Order", "Phát hành\nBooking + QR", "Quét tại\ncổng"];
    const stepColors = [C.blue, C.cyan, C.teal, C.amber, C.red];
    stepX.forEach((x, i) => {
      addCircle(slide, x, 244, 58, stepColors[i]);
      addText(slide, String(i + 1), { left: x, top: 258, width: 58, height: 26 }, { fontSize: "18pt", bold: true, color: C.navy, alignment: "center" });
      addText(slide, stepLabels[i], { left: x - 45, top: 320, width: 148, height: 48 }, { fontSize: "14pt", bold: true, color: C.ink, alignment: "center" });
      if (i < 4) addLine(slide, x + 60, 272, 148, 3, C.line);
    });
    addText(slide, "Code signals", { left: 72, top: 440, width: 150, height: 24 }, { fontSize: "11pt", bold: true, color: C.teal });
    const cards = [
      ["Client Portal", "Home · Booking · MyTickets", C.blue],
      ["Orders Service", "Tính lại tổng tiền, giữ vé, tạo booking", C.teal],
      ["Tickets Service", "QR token, gate scan, trạng thái vé", C.red],
      ["Admin Dashboard", "CRUD dữ liệu, dashboard, quét QR", C.amber],
    ];
    cards.forEach((c, i) => {
      const x = 72 + i * 284;
      addRound(slide, x, 476, 252, 94, C.white, "rounded-lg", line(c[2], 1.5));
      addText(slide, c[0], { left: x + 16, top: 492, width: 220, height: 22 }, { fontSize: "14pt", bold: true, color: c[2] });
      addText(slide, c[1], { left: x + 16, top: 526, width: 220, height: 30 }, { fontSize: "11pt", color: C.muted });
    });
    footer(slide, 4, "Nguồn: README.md; frontend-client/src/pages; frontend/src/pages; Orders/Tickets Service");
    notes(slide, "Tách rõ ý định của đề tài và phần code hiện có: kiosk là kênh đích trong báo cáo, còn repository đã có hai portal web để hiện thực hóa các nghiệp vụ tương ứng.", "README.md, mục 1–2; frontend-client/src/pages/Home.jsx, Booking.jsx, MyTickets.jsx; frontend/src/pages/GateScanner.jsx; multie_services/orders-service và tickets-service.");
  }

  // 5. Architecture
  {
    const slide = baseSlide(presentation, true);
    title(slide, "04 · Kiến trúc", "Gateway nối hai portal với bảy service", "Mỗi service có database riêng; Redis hỗ trợ rate limiting ở lớp Gateway", true);
    addRound(slide, 72, 188, 220, 124, C.navy2, "rounded-lg", line(C.cyan, 1));
    addText(slide, "Admin Dashboard", { left: 92, top: 214, width: 180, height: 26 }, { fontSize: "16pt", bold: true, color: C.white, alignment: "center" });
    addPill(slide, ":5173", 145, 258, 74, C.cyan, C.navy);
    addRound(slide, 72, 348, 220, 124, C.navy2, "rounded-lg", line(C.cyan, 1));
    addText(slide, "Client Portal", { left: 92, top: 374, width: 180, height: 26 }, { fontSize: "16pt", bold: true, color: C.white, alignment: "center" });
    addPill(slide, ":5174", 145, 418, 74, C.cyan, C.navy);
    addLine(slide, 292, 248, 66, 3, C.cyan);
    addLine(slide, 292, 408, 66, 3, C.cyan);
    addRound(slide, 358, 260, 160, 140, C.navy3, "rounded-lg", line(C.red, 1.5));
    addText(slide, "API Gateway", { left: 372, top: 292, width: 132, height: 26 }, { fontSize: "16pt", bold: true, color: C.white, alignment: "center" });
    addPill(slide, ":8888", 401, 342, 74, C.red, C.white);
    addText(slide, "CORS · route · rate limit", { left: 372, top: 376, width: 132, height: 20 }, { fontSize: "9pt", color: C.cyan2, alignment: "center" });
    addLine(slide, 518, 330, 40, 3, C.cyan);
    addLine(slide, 518, 330, 40, 3, C.cyan);
    const svc = [
      ["Auth", ":5001", 584, 208, C.blue], ["Trains", ":5002", 764, 208, C.teal], ["Stations", ":5003", 944, 208, C.amber],
      ["Tickets", ":5004", 584, 366, C.red], ["Schedules", ":5005", 764, 366, C.cyan], ["Orders", ":5006", 944, 366, C.green],
      ["Payment", ":5007", 764, 524, C.pale],
    ];
    svc.forEach(([label, port, x, y, accent]) => serviceBox(slide, x, y, 150, 102, label, port, C.navy2, accent));
    addLine(slide, 558, 330, 30, 3, C.cyan);
    addLine(slide, 558, 330, 30, 3, C.cyan);
    svc.slice(0, 6).forEach(([, , x, y]) => {
      addLine(slide, 558, 330, Math.max(12, x - 558), 1, "#2A536B");
      addLine(slide, x + 75, 330, 1, y < 330 ? 208 - y + 42 : y - 330, "#2A536B");
    });
    addRound(slide, 1010, 524, 204, 102, "#112D43", "rounded-lg", line(C.teal, 1));
    addText(slide, "MySQL × 7", { left: 1032, top: 546, width: 160, height: 24 }, { fontSize: "16pt", bold: true, color: C.white, alignment: "center" });
    addText(slide, "database riêng theo service", { left: 1032, top: 582, width: 160, height: 20 }, { fontSize: "10pt", color: C.cyan2, alignment: "center" });
    addRound(slide, 534, 546, 170, 80, "#112D43", "rounded-lg", line(C.red, 1));
    addText(slide, "Redis", { left: 548, top: 560, width: 142, height: 22 }, { fontSize: "15pt", bold: true, color: C.white, alignment: "center" });
    addText(slide, "rate limiting", { left: 548, top: 590, width: 142, height: 18 }, { fontSize: "10pt", color: C.cyan2, alignment: "center" });
    footer(slide, 5, "Nguồn: README.md, mục 2; gateway/application.yml; pom.xml của các service", true);
    notes(slide, "Giải thích kiến trúc ở mức người nghe cần: hai portal đi vào Gateway, Gateway định tuyến xuống các service, mỗi service sở hữu database riêng.", "README.md, mục 2; multie_services/gateway/src/main/resources/application.yml; các application.properties của auth, trains, stations, tickets, schedules, orders, payment.");
  }

  // 6. Orchestration
  {
    const slide = baseSlide(presentation);
    title(slide, "05 · Giao tiếp liên service", "Orders Service giữ vai trò điều phối giao dịch", "Luồng tạo order kiểm tra vé, tính lại tiền, chụp snapshot lịch trình, giảm tồn và phát hành Booking + QR");
    addRound(slide, 72, 196, 1136, 258, C.navy, "rounded-xl");
    const x0 = 108;
    const nodes = [
      ["USER", "POST /orders/create", C.blue],
      ["ORDERS", "validate + calculate", C.teal],
      ["TICKETS", "available qty", C.red],
      ["SCHEDULES", "snapshot route", C.cyan],
      ["PAYMENT", "payment status", C.amber],
      ["BOOKING + QR", "issue + gate", C.green],
    ];
    const nx = [108, 288, 480, 670, 860, 1050];
    nodes.forEach((n, i) => {
      addRound(slide, nx[i], 266, 132, 92, i === 1 ? C.navy3 : "#F9FBFC", "rounded-lg", line(n[2], 1.5));
      addText(slide, n[0], { left: nx[i] + 8, top: 282, width: 116, height: 22 }, { fontSize: "12pt", bold: true, color: i === 1 ? C.white : C.ink, alignment: "center" });
      addText(slide, n[1], { left: nx[i] + 8, top: 318, width: 116, height: 30 }, { fontSize: "9.5pt", color: i === 1 ? C.cyan2 : C.muted, alignment: "center" });
      if (i < nodes.length - 1) addLine(slide, nx[i] + 132, 310, nx[i + 1] - nx[i] - 132, 2, C.cyan);
    });
    addText(slide, "Bằng chứng trong code", { left: 72, top: 488, width: 250, height: 24 }, { fontSize: "11pt", bold: true, color: C.teal });
    addRound(slide, 72, 524, 356, 110, C.white, "rounded-lg", line(C.line, 1));
    addText(slide, "OrderServiceImpl", { left: 96, top: 546, width: 300, height: 22 }, { fontSize: "15pt", bold: true, color: C.navy3 });
    addText(slide, "@Transactional · validate quantity · calculate amount · decrease ticket quantity", { left: 96, top: 580, width: 300, height: 36 }, { fontSize: "10pt", color: C.muted });
    addRound(slide, 462, 524, 356, 110, C.white, "rounded-lg", line(C.line, 1));
    addText(slide, "QrTokenServiceImpl", { left: 486, top: 546, width: 300, height: 22 }, { fontSize: "15pt", bold: true, color: C.red });
    addText(slide, "RS256 · issuer/audience · expiry · jti · key id", { left: 486, top: 580, width: 300, height: 36 }, { fontSize: "10pt", color: C.muted });
    addRound(slide, 852, 524, 356, 110, C.white, "rounded-lg", line(C.line, 1));
    addText(slide, "GateScanServiceImpl", { left: 876, top: 546, width: 300, height: 22 }, { fontSize: "15pt", bold: true, color: C.teal });
    addText(slide, "ONLINE / OFFLINE · idempotency key · scan event", { left: 876, top: 580, width: 300, height: 36 }, { fontSize: "10pt", color: C.muted });
    footer(slide, 6, "Nguồn: OrdersService/OrderServiceImpl.java; TicketsService/QR + GateScan service; README.md");
    notes(slide, "Đây là phần kỹ thuật nên nói theo thứ tự: Order là điểm điều phối, Tickets và Schedules cung cấp dữ liệu, Payment xác nhận trạng thái, sau đó Booking và QR trở thành đầu ra.", "multie_services/orders-service/src/main/java/com/example/orders_service/service/impl/OrderServiceImpl.java; multie_services/tickets-service/src/main/java/com/example/tickets_service/service/impl/QrTokenServiceImpl.java; GateScanServiceImpl.java.");
  }

  // 7. Plan
  {
    const slide = baseSlide(presentation);
    title(slide, "06 · Kế hoạch", "50 ngày được chia thành sáu pha có điểm kiểm soát", "Đường găng nằm ở chuỗi tính giá, thanh toán, phát hành và xác thực QR");
    addText(slide, "05/10", { left: 130, top: 208, width: 70, height: 22 }, { fontSize: "11pt", bold: true, color: C.navy3, alignment: "center" });
    addText(slide, "11/12", { left: 1090, top: 208, width: 70, height: 22 }, { fontSize: "11pt", bold: true, color: C.navy3, alignment: "center" });
    addLine(slide, 136, 254, 1016, 2, C.line);
    const phases = [
      ["Mở dự án", 1, C.blue], ["Phân tích yêu cầu", 6, C.cyan], ["Thiết kế", 9, C.teal],
      ["Phát triển", 11, C.amber], ["Kiểm thử", 9, C.red], ["Triển khai + nghiệm thu", 14, C.navy3],
    ];
    const scale = 17;
    let cur = 136;
    phases.forEach(([label, days, color], i) => {
      const width = Math.max(74, days * scale);
      addRound(slide, cur, 294, width, 64, color, "rounded-lg");
      addText(slide, label, { left: cur + 8, top: 306, width: width - 16, height: 22 }, { fontSize: width < 50 ? "8pt" : "11pt", bold: true, color: color === C.navy3 ? C.white : C.navy, alignment: "center" });
      addText(slide, `${days} ngày`, { left: cur + 8, top: 330, width: width - 16, height: 18 }, { fontSize: "9pt", color: color === C.navy3 ? C.cyan2 : C.navy, alignment: "center" });
      cur += width + 3;
    });
    const milestones = [
      ["M2", "Chốt yêu cầu", "14/10", 240, C.blue], ["M3", "Rà soát thiết kế", "23/10", 420, C.cyan],
      ["M4", "Bản tích hợp", "18/11", 690, C.teal], ["M5", "Kiểm thử", "30/11", 890, C.red], ["M7", "Nghiệm thu", "09/12", 1050, C.amber],
    ];
    milestones.forEach(([code, label, date, x, color]) => {
      addLine(slide, x, 382, 2, 90, color);
      addCircle(slide, x - 8, 374, 16, color);
      addText(slide, code, { left: x - 22, top: 420, width: 46, height: 20 }, { fontSize: "10pt", bold: true, color, alignment: "center" });
      addText(slide, label, { left: x - 60, top: 448, width: 120, height: 20 }, { fontSize: "10pt", color: C.ink, alignment: "center" });
      addText(slide, date, { left: x - 44, top: 476, width: 88, height: 18 }, { fontSize: "9pt", color: C.muted, alignment: "center" });
    });
    addRound(slide, 72, 546, 1136, 78, C.pale, "rounded-lg");
    addText(slide, "ĐIỂM CẦN BẢO VỆ", { left: 96, top: 570, width: 160, height: 20 }, { fontSize: "10pt", bold: true, color: C.red });
    addText(slide, "TTQ-24 → TTQ-27: tính giá → thanh toán → tạo QR → kiểm tra QR. Trễ một khâu sẽ kéo theo tích hợp và kiểm thử.", { left: 280, top: 568, width: 850, height: 24 }, { fontSize: "13pt", bold: true, color: C.navy3 });
    footer(slide, 7, "Nguồn: BTL_QLDACNTT, mục 2.2; TTQ-12; TTQ-24–27");
    notes(slide, "Đọc timeline theo pha, sau đó dừng ở đường găng. Đây là điểm liên kết giữa quản lý dự án và thiết kế kỹ thuật.", "BTL_QLDACNTT.docx, mục 2.2.1 và 3.1.1; QLDA_CNTT/1.1_Khoi_tao_du_an/TTQ-12_1_1_4_Lap_ke_hoach_tong_the.docx.");
  }

  // 8. Team and governance
  {
    const slide = baseSlide(presentation, true);
    title(slide, "07 · Tổ chức thực hiện", "Năm vai trò, một nhịp phối hợp xuyên suốt", "PM giữ nhịp tiến độ và thay đổi; BA nối nghiệp vụ với thiết kế; dev, QA và triển khai khóa chất lượng đầu ra", true);
    const team = [
      ["Phạm Thế Anh", "Quản lý dự án", "Tiến độ · chi phí · rủi ro", C.blue],
      ["Đào Đức Tâm", "Phân tích nghiệp vụ", "SRS · quy tắc giá · UAT", C.cyan],
      ["Vũ Tuấn An", "Frontend / thiết kế", "UI kiosk · admin · CSDL", C.teal],
      ["Nguyễn Văn Phú", "Backend", "API · thanh toán · QR", C.amber],
      ["Nguyễn Hồng Diễn", "QA / triển khai", "Test case · lỗi · chạy thử", C.red],
    ];
    team.forEach((p, i) => {
      const x = 72 + i * 228;
      addRound(slide, x, 220, 200, 224, C.navy2, "rounded-xl", line(p[3], 1.2));
      addCircle(slide, x + 72, 252, 56, p[3]);
      addText(slide, p[0].split(" ").map(v => v[0]).join(""), { left: x + 72, top: 267, width: 56, height: 24 }, { fontSize: "14pt", bold: true, color: C.navy, alignment: "center" });
      addText(slide, p[0], { left: x + 16, top: 332, width: 168, height: 24 }, { fontSize: "13pt", bold: true, color: C.white, alignment: "center" });
      addText(slide, p[1], { left: x + 16, top: 370, width: 168, height: 24 }, { fontSize: "11pt", color: p[3], alignment: "center" });
      addText(slide, p[2], { left: x + 16, top: 408, width: 168, height: 22 }, { fontSize: "9.5pt", color: C.cyan2, alignment: "center" });
    });
    addLine(slide, 100, 510, 1080, 2, C.navy3);
    const governance = [
      ["Hằng ngày", "Cập nhật trạng thái theo mã công việc", C.cyan],
      ["Hằng tuần", "Đối chiếu Gantt, chi phí, rủi ro", C.teal],
      ["Theo mốc", "Rà soát sản phẩm, kiểm thử và hồ sơ", C.amber],
      ["Khi thay đổi", "Đánh giá tác động trước khi duyệt", C.red],
    ];
    governance.forEach((g, i) => {
      const x = 106 + i * 272;
      addCircle(slide, x, 540, 12, g[2]);
      addText(slide, g[0], { left: x + 24, top: 532, width: 100, height: 20 }, { fontSize: "11pt", bold: true, color: g[2] });
      addText(slide, g[1], { left: x + 24, top: 556, width: 212, height: 30 }, { fontSize: "10pt", color: C.mutedDark });
    });
    footer(slide, 8, "Nguồn: BTL_QLDACNTT, mục 2.2.2, 3.1–3.6; hồ sơ TTQ-11", true);
    notes(slide, "Đi qua vai trò theo trách nhiệm, rồi chuyển sang nhịp quản trị. Tránh đọc toàn bộ tên và nhiệm vụ như một bảng phân công.", "BTL_QLDACNTT.docx, mục 2.2.2 và Chương 3; QLDA_CNTT/1.1_Khoi_tao_du_an/TTQ-11_1_1_3_Thanh_lap_nhom_du_an.docx.");
  }

  // 9. Scope and risks
  {
    const slide = baseSlide(presentation);
    title(slide, "08 · Phạm vi và rủi ro", "Nhóm bảo vệ luồng giao dịch trước khi mở rộng tính năng", "Các rủi ro lớn nhất nằm ở tích hợp thiết bị, thanh toán, QR và điều kiện thử nghiệm tại ga");
    addRound(slide, 72, 192, 500, 412, C.white, "rounded-xl", line(C.line, 1));
    addText(slide, "PHẠM VI ĐƯỢC BẢO VỆ", { left: 100, top: 220, width: 420, height: 24 }, { fontSize: "11pt", bold: true, color: C.teal });
    const scopeRows = [
      ["Kiosk / portal", "Chọn ga, giá vé, thanh toán"],
      ["Vé điện tử", "Phát hành, trạng thái, QR"],
      ["Cổng kiểm soát", "Online / offline scan, idempotency"],
      ["Quản trị", "Ga, tàu, lịch, vé, đơn hàng, báo cáo"],
    ];
    scopeRows.forEach((r, i) => {
      const y = 266 + i * 68;
      addRound(slide, 100, y, 420, 52, i % 2 === 0 ? C.pale : C.gray, "rounded-lg");
      addText(slide, r[0], { left: 116, top: y + 10, width: 120, height: 22 }, { fontSize: "12pt", bold: true, color: C.navy3 });
      addText(slide, r[1], { left: 252, top: y + 10, width: 246, height: 28 }, { fontSize: "11pt", color: C.muted });
    });
    addText(slide, "Ngoài phạm vi giai đoạn 1: mobile app, camera AI, ví quốc tế, toàn mạng lưới Metro", { left: 100, top: 558, width: 420, height: 28 }, { fontSize: "10pt", color: C.muted });
    addText(slide, "SỔ RỦI RO CẦN THEO DÕI", { left: 622, top: 220, width: 500, height: 24 }, { fontSize: "11pt", bold: true, color: C.red });
    const risks = [
      ["Tích hợp thiết bị", "Thử kết nối sớm, chốt interface", C.red],
      ["Thanh toán lặp / trễ", "Quản lý trạng thái và đối soát", C.amber],
      ["QR giả / quét trùng", "Ký token, expiry, khóa trạng thái", C.blue],
      ["Mất mạng / thiếu quyền ga", "Mô phỏng + quy trình khôi phục", C.teal],
    ];
    risks.forEach((r, i) => {
      const x = i % 2 === 0 ? 622 : 900;
      const y = i < 2 ? 270 : 422;
      addRound(slide, x, y, 250, 122, C.navy, "rounded-xl", line(r[2], 1.2));
      addText(slide, r[0], { left: x + 18, top: y + 18, width: 214, height: 24 }, { fontSize: "14pt", bold: true, color: C.white });
      addText(slide, r[1], { left: x + 18, top: y + 60, width: 214, height: 34 }, { fontSize: "11pt", color: C.cyan2 });
    });
    footer(slide, 9, "Nguồn: BTL_QLDACNTT, mục 2.8 và 4.7; QLDA_CNTT/1.2–1.6");
    notes(slide, "Đừng trình bày rủi ro như danh sách chung chung. Mỗi rủi ro trên slide đã gắn với một biện pháp ứng phó hoặc bằng chứng kiểm soát.", "BTL_QLDACNTT.docx, mục 2.8, 4.5 và 4.7; các hồ sơ TTQ-16, TTQ-20, TTQ-21, TTQ-27.");
  }

  // 10. Code evidence
  {
    const slide = baseSlide(presentation, true);
    title(slide, "09 · Bằng chứng trong repository", "Các module đã nối được nghiệp vụ với mã nguồn", "Slide này chỉ ra nơi người nghe có thể mở code để kiểm tra lại từng nhóm chức năng", true);
    const evidence = [
      ["01", "Admin Dashboard", "Dashboard · trains · stations · schedules · tickets · gate scanner", "frontend/src/pages", C.blue],
      ["02", "Client Portal", "Home · booking · payment · my tickets · QR canvas", "frontend-client/src/pages", C.cyan],
      ["03", "Security + QR", "JWT filter · signed QR · expiry · gate scan event", "auth-service · tickets-service", C.red],
      ["04", "Quality", "Unit tests · integration test · Playwright scenarios", "src/test · tests · vitest", C.green],
    ];
    evidence.forEach((e, i) => {
      const x = i % 2 === 0 ? 72 : 650;
      const y = i < 2 ? 210 : 414;
      addRound(slide, x, y, 558, 170, C.navy2, "rounded-xl", line(e[4], 1.2));
      addCircle(slide, x + 24, y + 24, 46, e[4]);
      addText(slide, e[0], { left: x + 24, top: y + 36, width: 46, height: 20 }, { fontSize: "13pt", bold: true, color: C.navy, alignment: "center" });
      addText(slide, e[1], { left: x + 94, top: y + 24, width: 420, height: 28 }, { fontSize: "18pt", bold: true, color: C.white });
      addText(slide, e[2], { left: x + 94, top: y + 66, width: 430, height: 38 }, { fontSize: "12pt", color: C.cyan2 });
      addPill(slide, e[3], x + 94, y + 120, 310, e[4], C.navy);
    });
    addText(slide, "Ghi chú: repository là bằng chứng cấu trúc và logic; số liệu nghiệm thu ở slide kế tiếp lấy từ BTL/hồ sơ, không phải kết quả chạy lại trong phiên dựng deck.", { left: 72, top: 616, width: 1136, height: 26 }, { fontSize: "10.5pt", color: C.mutedDark });
    footer(slide, 10, "Nguồn: README.md; frontend/; frontend-client/; multie_services/; QLDA_CNTT/1.5", true);
    notes(slide, "Dùng slide này khi người nghe muốn biết nhóm đã làm gì trong code. Có thể mở trực tiếp các thư mục được ghi trên từng thẻ.", "README.md; frontend/src/pages; frontend-client/src/pages; multie_services/auth-service; multie_services/tickets-service; frontend/tests; frontend/src/services/__tests__.");
  }

  // 11. Acceptance
  {
    const slide = baseSlide(presentation);
    title(slide, "10 · Nghiệm thu", "Hồ sơ nghiệm thu đạt các ngưỡng cốt lõi", "Các con số dưới đây là kết quả được trình bày trong BTL và hồ sơ nghiệm thu của dự án");
    const kpis = [
      ["96%", "test case chức năng đạt", C.blue],
      ["3,8 giây", "thời gian xử lý giao dịch trung bình", C.teal],
      ["98,5%", "giao dịch thanh toán Sandbox thành công", C.amber],
      ["100%", "QR hợp lệ được xác thực đúng", C.red],
      ["50", "giao dịch đồng thời ổn định", C.navy3],
      ["0 / 1", "Critical / High tại nghiệm thu", C.green],
    ];
    kpis.forEach((k, i) => {
      const x = i % 3 === 0 ? 72 : i % 3 === 1 ? 412 : 752;
      const y = i < 3 ? 210 : 370;
      addCallout(slide, k[0], k[1], x, y, 288, k[2], k[2] === C.navy3 ? C.white : C.navy, k[2] === C.navy3 ? C.cyan2 : C.muted);
    });
    addRound(slide, 1050, 210, 158, 270, C.pale, "rounded-xl");
    addText(slide, "ĐIỀU KIỆN", { left: 1068, top: 232, width: 120, height: 22 }, { fontSize: "10pt", bold: true, color: C.red });
    bullet(slide, "100% ca cốt lõi", 1068, 274, 112, C.red, C.ink, "10pt", 34);
    bullet(slide, "≥ 95% ca chức năng", 1068, 334, 112, C.red, C.ink, "10pt", 34);
    bullet(slide, "0 Critical mở", 1068, 394, 112, C.red, C.ink, "10pt", 34);
    addRound(slide, 72, 546, 1136, 78, C.navy, "rounded-lg");
    addText(slide, "Kết luận", { left: 100, top: 570, width: 110, height: 22 }, { fontSize: "11pt", bold: true, color: C.cyan });
    addText(slide, "Luồng mua vé → thanh toán → QR → gate scan đã có tiêu chí đo, bằng chứng kiểm thử và hồ sơ bàn giao.", { left: 230, top: 568, width: 920, height: 24 }, { fontSize: "14pt", bold: true, color: C.white });
    footer(slide, 11, "Nguồn: BTL_QLDACNTT, mục 5.1; hồ sơ TTQ-29–40");
    notes(slide, "Nói rõ đây là số liệu trong hồ sơ nghiệm thu. Nếu giảng viên hỏi về tái lập, mở các biên bản TL502/TL503/TL702 và test tương ứng.", "BTL_QLDACNTT.docx, mục 5.1; QLDA_CNTT/1.5.Kiem_Thu_he_thong/TTQ-29–33; 1.7.Nghiem_Thu_Du_An/TTQ-38–40.");
  }

  // 12. Budget
  {
    const slide = baseSlide(presentation);
    title(slide, "11 · Chi phí", "Chi thực tế thấp hơn 6,74% so với dự toán", "Tổng ngân sách 531,718 triệu đồng; 12,5 triệu đồng dự phòng đã dùng cho thiết bị thử QR và máy chủ tải");
    addRound(slide, 72, 196, 400, 390, C.navy, "rounded-xl");
    addText(slide, "TỔNG NGÂN SÁCH", { left: 104, top: 230, width: 330, height: 22 }, { fontSize: "11pt", bold: true, color: C.cyan });
    addText(slide, "531,718", { left: 104, top: 274, width: 300, height: 70 }, { fontSize: "38pt", bold: true, color: C.white });
    addText(slide, "triệu đồng", { left: 106, top: 344, width: 200, height: 24 }, { fontSize: "16pt", color: C.cyan2 });
    addLine(slide, 104, 404, 300, 1, C.navy3);
    addText(slide, "Thực tế: 495,880 triệu đồng", { left: 104, top: 430, width: 300, height: 24 }, { fontSize: "15pt", bold: true, color: C.green });
    addText(slide, "Dư còn lại: 35,838 triệu đồng", { left: 104, top: 474, width: 300, height: 24 }, { fontSize: "12pt", color: C.cyan2 });
    addPill(slide, "−6,74%", 104, 520, 100, C.green, C.navy);
    addText(slide, "so với tổng ngân sách", { left: 218, top: 525, width: 180, height: 20 }, { fontSize: "10pt", color: C.mutedDark });
    addText(slide, "CƠ CẤU DỰ TOÁN", { left: 548, top: 208, width: 250, height: 24 }, { fontSize: "11pt", bold: true, color: C.teal });
    const costs = [
      ["Phần cứng + hạ tầng", 207.5, "39,02%", C.red],
      ["Nhân công", 187.88, "35,33%", C.blue],
      ["Đào tạo + vận hành", 58, "10,91%", C.amber],
      ["Dự phòng", 48.338, "9,09%", C.teal],
      ["Phần mềm + công cụ", 30, "5,64%", C.cyan],
    ];
    costs.forEach((c, i) => {
      const y = 266 + i * 64;
      addText(slide, c[0], { left: 548, top: y, width: 220, height: 20 }, { fontSize: "12pt", bold: true, color: C.ink });
      addText(slide, `${c[1].toLocaleString("vi-VN")} tr`, { left: 780, top: y, width: 100, height: 20 }, { fontSize: "11pt", color: C.muted, alignment: "right" });
      addRound(slide, 902, y + 2, 250, 16, C.gray, "rounded-full");
      addRound(slide, 902, y + 2, Math.max(18, (c[1] / 207.5) * 250), 16, c[3], "rounded-full");
      addText(slide, c[2], { left: 1136, top: y - 2, width: 80, height: 20 }, { fontSize: "9pt", bold: true, color: c[3], alignment: "right" });
    });
    addText(slide, "Đơn vị: triệu đồng · Tổng dự toán gồm 10% dự phòng", { left: 548, top: 586, width: 600, height: 22 }, { fontSize: "10pt", color: C.muted });
    footer(slide, 12, "Nguồn: BTL_QLDACNTT, mục 2.4 và 5.2; hồ sơ TTQ-12");
    notes(slide, "Dẫn người nghe từ tổng ngân sách sang cơ cấu chi phí rồi chốt với số thực tế. Nhấn mạnh phần dự phòng không phải chi phí thất thoát.", "BTL_QLDACNTT.docx, mục 2.4.7 và 5.2; QLDA_CNTT/1.1_Khoi_tao_du_an/TTQ-12_1_1_4_Lap_ke_hoach_tong_the.docx.");
  }

  // 13. Lessons and next release
  {
    const slide = baseSlide(presentation, true);
    title(slide, "12 · Bài học và hướng phát triển", "Khóa sớm, đo sớm, mở rộng sau", "Ba bài học rút ra từ hồ sơ dự án dẫn trực tiếp tới roadmap của phiên bản tiếp theo", true);
    addRound(slide, 72, 196, 520, 392, C.navy2, "rounded-xl", line(C.cyan, 1));
    addText(slide, "BÀI HỌC SAU DỰ ÁN", { left: 104, top: 226, width: 400, height: 24 }, { fontSize: "11pt", bold: true, color: C.cyan });
    const lessons = [
      ["01", "Chốt SRS và quy trình CR sớm", "Giảm phát sinh ngoài phạm vi"],
      ["02", "Chốt API contract trước khi code", "Giảm vòng chỉnh sửa giữa FE và BE"],
      ["03", "Dùng Sandbox, load test và mô phỏng", "Không chờ hạ tầng thực địa mới kiểm tra"],
    ];
    lessons.forEach((l, i) => {
      const y = 278 + i * 92;
      addCircle(slide, 104, y, 36, i === 2 ? C.red : C.cyan);
      addText(slide, l[0], { left: 104, top: y + 9, width: 36, height: 18 }, { fontSize: "10pt", bold: true, color: C.navy, alignment: "center" });
      addText(slide, l[1], { left: 160, top: y - 2, width: 372, height: 22 }, { fontSize: "14pt", bold: true, color: C.white });
      addText(slide, l[2], { left: 160, top: y + 32, width: 372, height: 20 }, { fontSize: "11pt", color: C.cyan2 });
    });
    addRound(slide, 632, 196, 576, 392, "#F5F8FA", "rounded-xl");
    addText(slide, "ROADMAP PHIÊN BẢN TIẾP THEO", { left: 664, top: 226, width: 500, height: 24 }, { fontSize: "11pt", bold: true, color: C.red });
    const roadmap = [
      ["01", "Kết nối cổng thanh toán thật", "thay sandbox bằng integration có kiểm soát", C.red],
      ["02", "Mở rộng kênh hành khách", "mobile app, vé điện tử và lịch sử giao dịch", C.blue],
      ["03", "Mở rộng toàn mạng lưới", "cloud, quan sát hệ thống và năng lực tải", C.teal],
    ];
    roadmap.forEach((r, i) => {
      const y = 278 + i * 92;
      addLine(slide, 664, y + 15, 12, 12, r[3]);
      addText(slide, r[0], { left: 694, top: y - 2, width: 44, height: 20 }, { fontSize: "10pt", bold: true, color: r[3] });
      addText(slide, r[1], { left: 752, top: y - 4, width: 392, height: 22 }, { fontSize: "14pt", bold: true, color: C.ink });
      addText(slide, r[2], { left: 752, top: y + 32, width: 392, height: 20 }, { fontSize: "11pt", color: C.muted });
    });
    footer(slide, 13, "Nguồn: BTL_QLDACNTT, mục 5.5 và Phần III; README.md", true);
    notes(slide, "Kết thúc nội dung bằng điều nhóm học được và những gì nên làm tiếp. Roadmap nên được trình bày như bước phát triển có điều kiện, không phải cam kết đã hoàn thành.", "BTL_QLDACNTT.docx, mục 5.5 và Phần III; README.md, mục 1–2.");
  }

  // 14. Close
  {
    const slide = presentation.slides.add();
    slide.background.fill = C.navy;
    addLine(slide, 0, 0, 12, H, C.red);
    addText(slide, "TỪ MỘT VÉ QR\nĐẾN MỘT LUỒNG VẬN HÀNH CÓ THỂ ĐO", { left: 92, top: 104, width: 720, height: 134 }, { fontSize: "32pt", bold: true, color: C.white });
    addText(slide, "Dự án đã kết nối mục tiêu quản lý dự án với bằng chứng trong code: phạm vi rõ, luồng giao dịch có kiểm soát, nghiệm thu có tiêu chí và roadmap có điểm bắt đầu.", { left: 96, top: 290, width: 650, height: 76 }, { fontSize: "18pt", color: C.cyan2 });
    addLine(slide, 96, 414, 180, 3, C.red);
    addText(slide, "CẢM ƠN ĐÃ LẮNG NGHE", { left: 96, top: 456, width: 400, height: 30 }, { fontSize: "15pt", bold: true, color: C.cyan });
    addText(slide, "Q&A", { left: 930, top: 480, width: 220, height: 70 }, { fontSize: "40pt", bold: true, color: C.white, alignment: "right" });
    addText(slide, "TrainTicketManagerment · 2026", { left: 96, top: 660, width: 360, height: 20 }, { fontSize: "10pt", color: C.mutedDark });
    notes(slide, "Dùng slide này để mời câu hỏi. Nếu cần dẫn lại nội dung, quay về slide kiến trúc, luồng điều phối hoặc nghiệm thu.", "Tổng hợp từ BTL_QLDACNTT.docx, README.md và QLDA_CNTT.");
  }

  const draft = await PresentationFile.exportPptx(presentation);
  await draft.save(CANDIDATE);
  const { finalizePresentation } = await import(pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href);
  const result = await finalizePresentation({
    requestedContentSlideCount: 13,
    layoutArgs: ["--expected-slide-size-emu", "12192000,6858000", "--validate-bullet-geometry"],
    candidatePath: CANDIDATE,
    finalPath: OUT,
    workspaceDir: path.resolve("."),
    pythonExecutable: RUNTIME_PYTHON,
    integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
    layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
    fontPolicy: { basis: "design", families: [FONT] },
    verifyArtifactToolImport: true,
    receiptPath: path.join(BUILD, "validation.json"),
  });
  console.log(JSON.stringify({ output: OUT, validation: result }, null, 2));
}

build().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

