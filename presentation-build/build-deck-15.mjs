import fs from 'node:fs/promises';
import path from 'node:path';
import { Presentation, PresentationFile } from '@oai/artifact-tool';

const W = 1280;
const H = 720;
const FONT = 'Montserrat';
const BUILD = path.resolve('.codex-presentation-build-15');
const CANDIDATE = path.join(BUILD, 'candidate.pptx');

const C = {
  navy: '#002569',
  navyDark: '#001C5C',
  ink: '#14264F',
  blue: '#1F5FD0',
  blue2: '#5B8DEF',
  teal: '#12A99D',
  tealPale: '#DDF4F1',
  pale: '#DCE8FA',
  paper: '#F3F7FD',
  white: '#FFFFFF',
  muted: '#5A6B8C',
  line: '#C9D8EF',
  red: '#E03C3C',
  redPale: '#FCE7E7',
  orange: '#F2A64A',
  green: '#1C9C70',
  gray: '#E9EFF8',
};

const noLine = { style: 'solid', fill: 'none', width: 0 };
const line = (fill, width = 1) => ({ style: 'solid', fill, width });

function addShape(slide, geometry, position, fill = 'none', border = noLine, name) {
  return slide.shapes.add({ geometry, position, fill, line: border, ...(name ? { name } : {}) });
}
function addRect(slide, x, y, w, h, fill, border = noLine, name) {
  return addShape(slide, 'rect', { left: x, top: y, width: w, height: h }, fill, border, name);
}
function addRound(slide, x, y, w, h, fill, border = noLine, name) {
  return slide.shapes.add({ geometry: 'roundRect', position: { left: x, top: y, width: w, height: h }, fill, line: border, borderRadius: 'rounded-lg', ...(name ? { name } : {}) });
}
function addCircle(slide, x, y, d, fill, border = noLine, name) {
  return addShape(slide, 'ellipse', { left: x, top: y, width: d, height: d }, fill, border, name);
}
function addText(slide, text, position, style = {}, name) {
  const s = slide.shapes.add({ geometry: 'textbox', position, fill: 'none', line: noLine, ...(name ? { name } : {}) });
  s.text = text;
  s.text.style = {
    typeface: FONT,
    fontSize: '14pt',
    color: C.ink,
    alignment: 'left',
    ...style,
  };
  return s;
}
function addPill(slide, text, x, y, w, fill, color = C.white, border = noLine) {
  addRound(slide, x, y, w, 28, fill, border);
  addText(slide, text, { left: x + 6, top: y + 4, width: w - 12, height: 20 }, { fontSize: '10pt', bold: true, color, alignment: 'center' });
}
function addBullet(slide, text, x, y, w, color = C.blue, textColor = C.ink, size = '13pt', h = 32) {
  addCircle(slide, x, y + 8, 8, color);
  addText(slide, text, { left: x + 16, top: y, width: w - 16, height: h }, { fontSize: size, color: textColor });
}
function addArrow(slide, x, y, w, color = C.blue) {
  addText(slide, '→', { left: x, top: y - 4, width: w, height: 32 }, { fontSize: '24pt', bold: true, color, alignment: 'center' });
}
function addTopDots(slide) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) addCircle(slide, 1167 + c * 10, 28 + r * 10, 4, C.pale);
}
function addHeader(slide, chapter, title, subtitle, page, dark = false) {
  const fg = dark ? C.white : C.navy;
  const sub = dark ? '#C8D7F2' : C.muted;
  if (!dark) {
    addCircle(slide, 48, 32, 22, C.navy);
    addCircle(slide, 55, 39, 8, C.blue2);
    addTopDots(slide);
  }
  addText(slide, chapter.toUpperCase(), { left: 88, top: 37, width: 300, height: 20 }, { fontSize: '10pt', bold: true, color: dark ? C.pale : C.blue }, 'Kicker');
  addText(slide, title, { left: 88, top: 62, width: 1040, height: 48 }, { fontSize: dark ? '27pt' : '25pt', bold: true, color: fg }, 'Title');
  if (subtitle) addText(slide, subtitle, { left: 88, top: 112, width: 1040, height: 30 }, { fontSize: '12.5pt', color: sub }, 'Subtitle');
  addText(slide, `${String(page).padStart(2, '0')} / 15`, { left: 1120, top: 675, width: 72, height: 20 }, { fontSize: '9pt', bold: true, color: dark ? C.pale : C.navy, alignment: 'right' }, 'Page');
}
function addFooter(slide, source, dark = false) {
  addRect(slide, 88, 653, 1104, 1, dark ? '#2D4C91' : C.line);
  addText(slide, source, { left: 88, top: 660, width: 980, height: 18 }, { fontSize: '8pt', color: dark ? '#C8D7F2' : C.muted }, 'Source');
}
function addPanelTitle(slide, text, x, y, w, color = C.navy) {
  addText(slide, text, { left: x, top: y, width: w, height: 22 }, { fontSize: '10pt', bold: true, color });
}
function lightSlide(presentation) {
  const slide = presentation.slides.add();
  slide.background.fill = C.paper;
  return slide;
}
function darkSlide(presentation) {
  const slide = presentation.slides.add();
  slide.background.fill = C.navyDark;
  addCircle(slide, 1010, 112, 240, '#082D78');
  addCircle(slide, 1044, 146, 180, '#1F5FD0');
  addCircle(slide, 1090, 192, 88, '#5B8DEF');
  return slide;
}
function note(slide, text) { slide.speakerNotes.text = text; }
function card(slide, x, y, w, h, heading, body, accent = C.blue, bodySize = '12pt') {
  addRound(slide, x, y, w, h, C.white, line(C.line, 1));
  addCircle(slide, x + 18, y + 18, 24, accent);
  addText(slide, heading, { left: x + 54, top: y + 16, width: w - 70, height: 24 }, { fontSize: '11pt', bold: true, color: C.navy });
  addText(slide, body, { left: x + 18, top: y + 54, width: w - 36, height: h - 68 }, { fontSize: bodySize, color: C.ink });
}
function metricCard(slide, x, y, w, h, value, label, fill = C.navy, valueColor = C.white, labelColor = C.white) {
  addRound(slide, x, y, w, h, fill);
  addText(slide, value, { left: x + 16, top: y + 16, width: w - 32, height: 38 }, { fontSize: '23pt', bold: true, color: valueColor });
  addText(slide, label, { left: x + 16, top: y + 60, width: w - 32, height: h - 68 }, { fontSize: '10pt', color: labelColor });
}
function station(slide, x, y, label, active = false) {
  addCircle(slide, x - 9, y - 9, 18, active ? C.red : C.white, line(active ? C.red : C.blue, 2));
  addText(slide, label, { left: x - 36, top: y + 16, width: 72, height: 26 }, { fontSize: '9pt', alignment: 'center', color: C.ink });
}
function styleChart(chart, yMax, numberFormatCode = '0') {
  chart.chartLine = { style: 'solid', fill: 'none', width: 0 };
  chart.plotAreaFill = C.white;
  chart.xAxis = { textStyle: { typeface: FONT, fontSize: '9pt', color: C.muted }, line: { style: 'solid', fill: C.line, width: 1 } };
  chart.yAxis = { min: 0, max: yMax, numberFormatCode, textStyle: { typeface: FONT, fontSize: '9pt', color: C.muted }, majorGridlines: { style: 'solid', fill: C.gray, width: 1 }, line: { style: 'solid', fill: C.line, width: 1 } };
}
async function build() {
  await fs.mkdir(BUILD, { recursive: true });
  const p = Presentation.create({ slideSize: { width: W, height: H } });

  // Slide 1: hybrid cover + Chapter 1 topic
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 1 · Khởi tạo dự án', 'Vé QR giúp giảm thao tác thủ công tại ga', 'Xây dựng hệ thống bán vé điện tử sử dụng mã QR cho tuyến đường sắt đô thị Nhổn – Ga Hà Nội', 1);
    addText(s, 'Giai đoạn 1: đoạn Nhổn – Cầu Giấy', { left: 88, top: 158, width: 620, height: 28 }, { fontSize: '18pt', bold: true, color: C.navy });
    addText(s, '05/10/2026 – 11/12/2026 · 50 ngày theo kế hoạch', { left: 88, top: 192, width: 520, height: 24 }, { fontSize: '11pt', color: C.muted });
    addPanelTitle(s, 'Nhu cầu khởi tạo', 88, 244, 290, C.blue);
    addBullet(s, 'Giảm xếp hàng và thao tác bán vé tại quầy', 88, 278, 450, C.blue, C.ink, '12pt', 28);
    addBullet(s, 'Liên kết thanh toán, vé và lượt sử dụng', 88, 316, 450, C.blue, C.ink, '12pt', 28);
    addBullet(s, 'Tạo dữ liệu có thể truy vết và đối soát', 88, 354, 450, C.blue, C.ink, '12pt', 28);
    addRound(s, 650, 220, 542, 330, C.white, line(C.line, 1));
    addPanelTitle(s, 'Sơ đồ mua vé và kiểm soát', 684, 246, 420, C.navy);
    const flow = [
      ['01', 'Chọn ga'], ['02', 'Tính giá'], ['03', 'Thanh toán'], ['04', 'Phát hành QR'], ['05', 'Quét cổng'],
    ];
    flow.forEach(([n, label], i) => {
      const x = 680 + i * 96;
      addRound(s, x, 314, 76, 92, i === 4 ? C.navy : C.pale, line(i === 4 ? C.navy : C.blue, 1));
      addCircle(s, x + 21, 330, 34, i === 4 ? C.red : C.blue);
      addText(s, n, { left: x + 21, top: 337, width: 34, height: 18 }, { fontSize: '9pt', bold: true, color: C.white, alignment: 'center' });
      addText(s, label, { left: x + 7, top: 376, width: 62, height: 28 }, { fontSize: '9pt', bold: true, color: i === 4 ? C.white : C.navy, alignment: 'center' });
      if (i < flow.length - 1) addArrow(s, x + 77, 342, 20, C.teal);
    });
    addText(s, 'Luồng phần mềm trong code: Order → Booking → QR token → Gate scan', { left: 684, top: 452, width: 460, height: 26 }, { fontSize: '11pt', bold: true, color: C.teal });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 1.2; README.md và mã nguồn orders/tickets service');
    note(s, 'Slide mở đầu bằng bài toán: giảm thao tác thủ công nhưng vẫn giữ được khả năng truy vết giao dịch. Sơ đồ mô tả luồng mua vé mà code hiện thực hóa qua Order, Booking, QR token và Gate scan; đây là phạm vi phần mềm, không phải ảnh vận hành tại ga. Căn cứ: BTL_QLDACNTT mục 1.2 và README.md của repository.');
  }

  // Slide 2: charter and scope
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 1 · Khởi tạo dự án', 'Phạm vi được chốt cho giai đoạn đầu', 'Tập trung một đoạn tuyến và một luồng vé lượt để kiểm chứng khả năng triển khai', 2);
    addRound(s, 88, 188, 450, 404, C.navy, line(C.navy, 1));
    addPanelTitle(s, 'Tôn chỉ dự án', 120, 216, 320, C.pale);
    addText(s, 'Bán vé lượt tại kiosk, tính giá, thanh toán, phát hành QR, xác thực vé và quản trị dữ liệu.', { left: 120, top: 256, width: 360, height: 102 }, { fontSize: '17pt', bold: true, color: C.white });
    addPill(s, '50 NGÀY', 120, 410, 108, C.red);
    addPill(s, 'NHỔN – CẦU GIẤY', 240, 410, 184, C.blue2, C.navy);
    addText(s, '05/10/2026 → 11/12/2026', { left: 120, top: 462, width: 340, height: 24 }, { fontSize: '13pt', color: C.pale });
    addText(s, 'Đoạn tuyến giai đoạn 1', { left: 600, top: 196, width: 420, height: 22 }, { fontSize: '11pt', bold: true, color: C.blue });
    addRect(s, 625, 300, 500, 4, C.blue);
    const stations = ['Nhổn', 'Minh Khai', 'Phú Diễn', 'Cầu Diễn', 'Lê Đức Thọ', 'ĐHQG HN', 'Chùa Hà', 'Cầu Giấy'];
    stations.forEach((name, i) => station(s, 625 + i * 71, 302, name, i === 0 || i === 7));
    addPanelTitle(s, 'Trong phạm vi', 600, 400, 320, C.teal);
    addBullet(s, 'Kiosk bán vé lượt, ga, hành trình và bảng giá', 600, 432, 540, C.teal, C.ink, '12pt', 28);
    addBullet(s, 'Thanh toán, phát hành và xác thực mã QR', 600, 470, 540, C.teal, C.ink, '12pt', 28);
    addBullet(s, 'Giao dịch, báo cáo, phân quyền và nhật ký', 600, 508, 540, C.teal, C.ink, '12pt', 28);
    addText(s, 'Ngoài phạm vi: ứng dụng di động, theo dõi tàu, AI camera và mở rộng toàn mạng lưới', { left: 600, top: 556, width: 540, height: 32 }, { fontSize: '10pt', color: C.muted });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 1.5; TTQ-10; dữ liệu ga trong TTQ-18');
    note(s, 'Nhóm chủ động giới hạn giai đoạn đầu ở đoạn Nhổn – Cầu Giấy để giảm độ rộng tích hợp. Những nội dung như ứng dụng di động, AI camera và mở rộng toàn mạng lưới được ghi rõ ngoài phạm vi, không xem là kết quả của giai đoạn này. Căn cứ: BTL_QLDACNTT mục 1.5 và TTQ-10.');
  }

  // Slide 3: WBS, roles, critical path
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 2 · Lập kế hoạch thực hiện', 'WBS nối vai trò với đường găng của dự án', 'Phân rã công việc giúp nhóm biết ai chủ trì, bàn giao gì và việc nào không được trễ', 3);
    addPanelTitle(s, 'Chuỗi công việc đường găng', 88, 184, 440, C.blue);
    addText(s, 'TTQ-24 → TTQ-25 → TTQ-26 → TTQ-27', { left: 88, top: 214, width: 460, height: 26 }, { fontSize: '17pt', bold: true, color: C.navy });
    const critical = [
      ['TTQ-24', 'Tính giá vé'], ['TTQ-25', 'Thanh toán'], ['TTQ-26', 'Tạo mã QR'], ['TTQ-27', 'Kiểm tra QR'],
    ];
    critical.forEach(([code, label], i) => {
      const x = 88 + i * 132;
      addRound(s, x, 278, 112, 96, i === 3 ? C.red : C.pale, line(i === 3 ? C.red : C.blue, 1));
      addText(s, code, { left: x + 10, top: 296, width: 92, height: 20 }, { fontSize: '11pt', bold: true, color: i === 3 ? C.white : C.navy, alignment: 'center' });
      addText(s, label, { left: x + 8, top: 326, width: 96, height: 32 }, { fontSize: '10pt', bold: true, color: i === 3 ? C.white : C.ink, alignment: 'center' });
      if (i < 3) addArrow(s, x + 113, 306, 20, C.teal);
    });
    addText(s, 'Một khâu trễ sẽ đẩy thời điểm tích hợp và kiểm thử phía sau', { left: 88, top: 402, width: 500, height: 24 }, { fontSize: '11pt', bold: true, color: C.red });
    addRound(s, 660, 184, 532, 386, C.white, line(C.line, 1));
    addPanelTitle(s, 'WBS và phân công chính', 692, 214, 430, C.navy);
    const roles = [
      ['Phạm Thế Anh', 'Quản lý dự án, điều phối, kiểm soát'],
      ['Đào Đức Tâm', 'BA, SRS, quy tắc vé, UAT'],
      ['Vũ Tuấn An', 'Kiosk, quản trị, thiết kế giao diện'],
      ['Nguyễn Văn Phú', 'Backend, thanh toán, QR, phân quyền'],
      ['Nguyễn Hồng Diễn', 'Kế hoạch kiểm thử, lỗi, chạy thử'],
    ];
    roles.forEach(([name, role], i) => {
      const y = 254 + i * 55;
      addCircle(s, 692, y + 2, 28, i === 0 ? C.red : C.blue);
      addText(s, String(i + 1), { left: 692, top: y + 7, width: 28, height: 16 }, { fontSize: '9pt', bold: true, color: C.white, alignment: 'center' });
      addText(s, name, { left: 734, top: y, width: 180, height: 22 }, { fontSize: '11pt', bold: true, color: C.navy });
      addText(s, role, { left: 914, top: y, width: 244, height: 26 }, { fontSize: '10pt', color: C.muted });
    });
    addText(s, 'Kế hoạch tổng thể: 1 + 6 + 9 + 11 + 9 + 7 + 7 = 50 ngày', { left: 692, top: 548, width: 470, height: 22 }, { fontSize: '11pt', bold: true, color: C.teal });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 2.1–2.3; TTQ-11 và TTQ-12');
    note(s, 'WBS được dùng để gắn từng gói việc với người chủ trì và sản phẩm bàn giao. Đường găng TTQ-24 đến TTQ-27 là chuỗi phụ thuộc: tính giá là đầu vào thanh toán, thanh toán là điều kiện phát hành QR, rồi mới kiểm tra được tại cổng. Căn cứ: BTL_QLDACNTT mục 2.1–2.3 và mục 3.1.1.');
  }

  // Slide 4: budget stacked chart
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 2 · Lập kế hoạch thực hiện', 'Ngân sách ưu tiên hạ tầng và nhân công', 'Cơ cấu dự toán cho thấy phần triển khai chiếm tỷ trọng lớn nhất', 4);
    addRound(s, 88, 184, 710, 414, C.white, line(C.line, 1));
    addPanelTitle(s, 'Cơ cấu ngân sách dự toán · đơn vị: triệu đồng', 116, 212, 600, C.navy);
    const budget = s.charts.add('bar', {
      title: 'Tổng ngân sách dự toán',
      titlePlacement: 'aboveChart',
      titleTextStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy },
      position: { left: 126, top: 250, width: 630, height: 210 },
      categories: ['Tổng ngân sách'],
      series: [
        { name: 'Nhân công', values: [187.88], fill: C.blue },
        { name: 'Phần cứng & hạ tầng', values: [207.5], fill: C.navy },
        { name: 'Phần mềm & công cụ', values: [30], fill: C.teal },
        { name: 'Đào tạo & vận hành', values: [58], fill: C.orange },
        { name: 'Dự phòng', values: [48.338], fill: C.red },
      ],
      hasLegend: false,
      barOptions: { direction: 'column', grouping: 'stacked', gapWidth: 70 },
      dataLabels: { showValue: false },
    });
    styleChart(budget, 600, '0');
    addText(s, 'Tổng: 531,718 triệu đồng', { left: 284, top: 482, width: 330, height: 30 }, { fontSize: '17pt', bold: true, color: C.navy, alignment: 'center' });
    addRound(s, 832, 184, 360, 414, C.white, line(C.line, 1));
    addPanelTitle(s, 'Tỷ trọng từng khoản', 862, 212, 280, C.navy);
    const budgetLegend = [
      ['Nhân công', '187,880,000 · 35,33%', C.blue],
      ['Phần cứng và hạ tầng', '207,500,000 · 39,02%', C.navy],
      ['Phần mềm và công cụ', '30,000,000 · 5,64%', C.teal],
      ['Đào tạo và vận hành', '58,000,000 · 10,91%', C.orange],
      ['Dự phòng', '48,338,000 · 9,09%', C.red],
    ];
    budgetLegend.forEach(([label, value, color], i) => {
      const y = 256 + i * 58;
      addRound(s, 862, y, 300, 44, C.paper, line(C.line, 1));
      addRect(s, 878, y + 13, 12, 18, color);
      addText(s, label, { left: 902, top: y + 7, width: 240, height: 17 }, { fontSize: '10pt', bold: true, color: C.navy });
      addText(s, value, { left: 902, top: y + 25, width: 240, height: 16 }, { fontSize: '9pt', color: C.muted });
    });
    addText(s, 'Dự phòng = 10% × 483.380.000 đồng', { left: 862, top: 558, width: 300, height: 22 }, { fontSize: '10pt', bold: true, color: C.red });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 2.4.6–2.4.7; Bảng 1.9 và Bảng 1.10');
    note(s, 'Biểu đồ dùng đơn vị triệu đồng để nhìn nhanh cơ cấu, còn danh sách bên phải giữ nguyên số tiền và tỷ trọng trong báo cáo. Dự phòng được tách thành một khoản riêng, bằng 10% chi phí thực hiện trước dự phòng. Căn cứ: BTL_QLDACNTT mục 2.4.6–2.4.7, Bảng 1.9 và Bảng 1.10.');
  }

  // Slide 5: execution cadence
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 3 · Thực thi dự án', 'Nhịp điều hành biến vướng mắc thành hành động', 'Giao việc theo WBS, cập nhật cuối ngày và họp tuần tạo vòng phản hồi liên tục', 5);
    addRound(s, 88, 190, 720, 380, C.white, line(C.line, 1));
    addPanelTitle(s, 'Vòng thực thi hằng tuần', 120, 218, 500, C.navy);
    const cadence = [
      ['Giao việc', 'Mã TTQ, người chủ trì, hạn và đầu ra'],
      ['Cập nhật', 'Mức hoàn thành, vướng mắc, đầu vào thiếu'],
      ['Đối chiếu', 'Gantt, đường găng, chi phí và rủi ro'],
      ['Xử lý', 'Hỗ trợ, làm song song hoặc trình thay đổi'],
    ];
    cadence.forEach(([head, body], i) => {
      const x = 120 + i * 156;
      addCircle(s, x + 48, 278, 56, i === 3 ? C.red : C.blue);
      addText(s, String(i + 1), { left: x + 48, top: 293, width: 56, height: 24 }, { fontSize: '16pt', bold: true, color: C.white, alignment: 'center' });
      addText(s, head, { left: x, top: 350, width: 152, height: 22 }, { fontSize: '11pt', bold: true, color: C.navy, alignment: 'center' });
      addText(s, body, { left: x, top: 380, width: 152, height: 60 }, { fontSize: '10pt', color: C.muted, alignment: 'center' });
      if (i < 3) addArrow(s, x + 128, 294, 30, C.teal);
    });
    addRound(s, 842, 190, 350, 380, C.navy, line(C.navy, 1));
    addPanelTitle(s, 'Khi có vướng mắc', 874, 218, 270, C.pale);
    addBullet(s, 'Thiếu yêu cầu: BA tổng hợp và xác nhận', 874, 266, 290, C.pale, C.white, '11pt', 34);
    addBullet(s, 'Thiếu môi trường: backend kiểm tra kết nối', 874, 316, 290, C.pale, C.white, '11pt', 34);
    addBullet(s, 'Ảnh hưởng đường găng: báo ngay quản lý dự án', 874, 366, 290, C.red, C.white, '11pt', 42);
    addText(s, 'Mốc cảnh báo: trễ từ một ngày làm việc', { left: 874, top: 452, width: 280, height: 24 }, { fontSize: '12pt', bold: true, color: C.pale });
    addText(s, 'Không dùng áp lực tiến độ để bỏ qua kiểm thử', { left: 874, top: 492, width: 280, height: 36 }, { fontSize: '10pt', color: '#C8D7F2' });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 3.1.1–3.1.2; TTQ-11 và TTQ-12');
    note(s, 'Điểm áp dụng quản lý dự án ở đây là nhịp điều hành, không chỉ là phân công ban đầu. Mỗi ngày nhóm cập nhật trạng thái; mỗi tuần quản lý đối chiếu Gantt, đường găng, chi phí và giao hành động xử lý. Căn cứ: BTL_QLDACNTT mục 3.1.1–3.1.2.');
  }

  // Slide 6: M5 quality conditions
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 3 · Thực thi dự án', 'M5 yêu cầu không còn lỗi Critical hoặc High mở', 'Đây là điều kiện chuyển mốc trong kế hoạch, cần đối chiếu với TL502 và TL503 tại ngày chốt', 6);
    addRound(s, 88, 188, 1104, 110, C.navy, line(C.navy, 1));
    addText(s, 'ĐIỀU KIỆN M5 · KẾ HOẠCH CHẤT LƯỢNG', { left: 120, top: 214, width: 460, height: 22 }, { fontSize: '11pt', bold: true, color: C.pale });
    addText(s, 'M5 là cổng kiểm soát trước khi chuyển sang chạy thử và nghiệm thu', { left: 120, top: 248, width: 720, height: 24 }, { fontSize: '16pt', bold: true, color: C.white });
    addPill(s, '30/11', 1028, 224, 102, C.red);
    const m5 = [
      ['100%', 'Ca cốt lõi đạt'],
      ['≥ 95%', 'Ca chức năng đạt'],
      ['0', 'Critical/High đang mở'],
    ];
    m5.forEach(([value, label], i) => {
      metricCard(s, 88 + i * 372, 334, 340, 134, value, label, i === 2 ? C.red : C.white, i === 2 ? C.white : C.navy, i === 2 ? C.white : C.muted);
    });
    addRound(s, 88, 500, 1104, 78, C.redPale, line(C.red, 1));
    addText(s, 'Cần kiểm tra trạng thái lỗi tại đúng ngày chốt M5; không suy diễn từ bảng nghiệm thu cuối', { left: 120, top: 526, width: 1040, height: 24 }, { fontSize: '13pt', bold: true, color: C.red });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 3.2.4 và 4.5.3; Bảng 5.1 dùng cho đối chiếu riêng');
    note(s, 'Ba điều kiện trên là ngưỡng chất lượng của M5 trong kế hoạch: 100% ca cốt lõi, ít nhất 95% ca chức năng và không còn lỗi Critical hoặc High mở. Báo cáo cũng yêu cầu xem trạng thái lỗi tại đúng ngày chốt M5, vì kết quả nghiệm thu cuối có thể phát sinh khác thời điểm đó. Căn cứ: BTL_QLDACNTT mục 3.2.4, 4.5.3 và Bảng 5.1.');
  }

  // Slide 7: coordination and procurement
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 3 · Thực thi dự án', 'Đầu mối rõ giúp giảm chờ đợi liên chức năng', 'Phối hợp nhóm, trao đổi đúng phiên bản và mua sắm theo nhu cầu kiểm chứng', 7);
    addRound(s, 88, 188, 530, 398, C.white, line(C.line, 1));
    addPanelTitle(s, 'Phối hợp và trao đổi thông tin', 120, 216, 440, C.navy);
    const comms = [
      ['Cuối ngày', 'Cập nhật trạng thái và vướng mắc theo mã TTQ'],
      ['Họp tuần', 'Đối chiếu Gantt, chi phí, rủi ro, thay đổi'],
      ['Khi khẩn', 'Báo ngay lỗi ảnh hưởng tiền, QR hoặc đường găng'],
      ['Khi bàn giao', 'Ghi phiên bản, hành động yêu cầu và hạn phản hồi'],
    ];
    comms.forEach(([h, b], i) => {
      const y = 260 + i * 72;
      addCircle(s, 120, y + 2, 24, i === 2 ? C.red : C.blue);
      addText(s, String(i + 1), { left: 120, top: y + 7, width: 24, height: 15 }, { fontSize: '8pt', bold: true, color: C.white, alignment: 'center' });
      addText(s, h, { left: 160, top: y, width: 110, height: 22 }, { fontSize: '11pt', bold: true, color: C.navy });
      addText(s, b, { left: 278, top: y, width: 300, height: 36 }, { fontSize: '10pt', color: C.muted });
    });
    addRound(s, 660, 188, 532, 398, C.navy, line(C.navy, 1));
    addPanelTitle(s, 'Mua sắm phục vụ kiểm chứng', 692, 216, 420, C.pale);
    addBullet(s, 'Ưu tiên mượn, thuê theo thời gian hoặc mô phỏng', 692, 264, 430, C.pale, C.white, '11pt', 30);
    addBullet(s, 'Thiết bị QR, môi trường thử và máy chủ tải', 692, 310, 430, C.pale, C.white, '11pt', 30);
    addBullet(s, 'Kiểm tra tương thích, chất lượng nhận hàng và chứng từ', 692, 356, 430, C.pale, C.white, '11pt', 34);
    addBullet(s, 'Khoản ngoài dự toán phải trình phê duyệt', 692, 408, 430, C.red, C.white, '11pt', 30);
    addText(s, 'Mục tiêu mua sắm: đủ bằng chứng kiểm thử, không mở rộng phạm vi', { left: 692, top: 500, width: 430, height: 38 }, { fontSize: '11pt', bold: true, color: C.pale });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 3.5 và 3.7; Bảng 3.5');
    note(s, 'Nhóm dùng một phiên bản tài liệu đã xác nhận, báo đúng đầu mối và quy định hạn phản hồi để giảm hiểu nhầm. Mua sắm tập trung vào thiết bị QR, môi trường thử và máy chủ tải; mỗi hạng mục phải có kiểm tra chất lượng và chứng từ. Căn cứ: BTL_QLDACNTT mục 3.5 và 3.7.');
  }

  // Slide 8: change control process
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 4 · Giám sát và kiểm soát', 'Mọi thay đổi đi qua một vòng phê duyệt', 'Thay đổi chỉ được đóng khi tài liệu, phần mềm và kiểm thử liên quan đã đồng bộ', 8);
    addText(s, 'QUY TRÌNH KIỂM SOÁT THAY ĐỔI TÍCH HỢP', { left: 88, top: 184, width: 560, height: 22 }, { fontSize: '11pt', bold: true, color: C.blue });
    const steps = [
      ['01', 'Ghi nhận', 'Nội dung, lý do, tài liệu'],
      ['02', 'Đánh giá', 'Phạm vi, tiến độ, chi phí, chất lượng'],
      ['03', 'Phê duyệt', 'Đúng thẩm quyền và mức ảnh hưởng'],
      ['04', 'Cập nhật', 'SRS, WBS, Gantt, ngân sách, test'],
      ['05', 'Kiểm tra', 'Regression, bằng chứng, đóng phiếu'],
    ];
    steps.forEach(([n, h, b], i) => {
      const x = 88 + i * 218;
      addRound(s, x, 258, 182, 168, i === 2 ? C.navy : C.white, line(i === 2 ? C.navy : C.line, 1));
      addCircle(s, x + 18, 278, 32, i === 2 ? C.red : C.blue);
      addText(s, n, { left: x + 18, top: 286, width: 32, height: 16 }, { fontSize: '9pt', bold: true, color: C.white, alignment: 'center' });
      addText(s, h, { left: x + 18, top: 326, width: 146, height: 22 }, { fontSize: '12pt', bold: true, color: i === 2 ? C.white : C.navy });
      addText(s, b, { left: x + 18, top: 360, width: 146, height: 44 }, { fontSize: '10pt', color: i === 2 ? C.pale : C.muted });
      if (i < steps.length - 1) addArrow(s, x + 181, 314, 36, C.teal);
    });
    addRound(s, 88, 474, 1104, 92, C.tealPale, line(C.teal, 1));
    addText(s, 'Nguyên tắc kiểm soát', { left: 120, top: 496, width: 190, height: 22 }, { fontSize: '11pt', bold: true, color: C.teal });
    addText(s, 'Không xem việc đã đọc tin nhắn là phê duyệt; thay đổi lớn phải trình cấp có thẩm quyền', { left: 334, top: 496, width: 780, height: 24 }, { fontSize: '13pt', bold: true, color: C.navy });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 3.1.3 và 4.2; quy trình phiếu thay đổi');
    note(s, 'Quy trình này bảo đảm thay đổi không làm lệch riêng một tài liệu hoặc một mốc. Sau khi đánh giá ảnh hưởng và được duyệt, nhóm cập nhật đồng bộ SRS, WBS, Gantt, ngân sách và ca kiểm thử; phiếu chỉ đóng khi có kiểm tra lại. Căn cứ: BTL_QLDACNTT mục 3.1.3 và 4.2.');
  }

  // Slide 9: cost variance
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 4 · Giám sát và kiểm soát', 'Dự phòng đã hấp thụ chi phí phát sinh', 'Chi phí vượt ngân sách thực hiện nhưng vẫn nằm trong tổng ngân sách đã duyệt', 9);
    metricCard(s, 88, 190, 250, 130, '+12,500,000', 'Chi phí phát sinh so với BAC', C.red);
    metricCard(s, 366, 190, 250, 130, '0,97', 'CPI = EV / AC', C.navy);
    metricCard(s, 644, 190, 250, 130, '35,838,000', 'Còn dư so với tổng ngân sách', C.teal);
    metricCard(s, 922, 190, 270, 130, '6,74%', 'Dưới tổng ngân sách dự toán', C.blue);
    addRound(s, 88, 364, 1104, 202, C.white, line(C.line, 1));
    addPanelTitle(s, 'Diễn giải sử dụng dự phòng', 120, 394, 420, C.navy);
    addText(s, 'Dự phòng được duyệt để thuê thêm thiết bị thử QR và nâng cấp máy chủ kiểm thử tải.', { left: 120, top: 432, width: 470, height: 60 }, { fontSize: '16pt', bold: true, color: C.navy });
    addArrow(s, 610, 432, 60, C.teal);
    addText(s, '48,338,000', { left: 700, top: 408, width: 180, height: 30 }, { fontSize: '18pt', bold: true, color: C.muted });
    addText(s, 'Dự phòng ban đầu', { left: 700, top: 442, width: 180, height: 20 }, { fontSize: '10pt', color: C.muted });
    addText(s, '12,500,000', { left: 900, top: 408, width: 180, height: 30 }, { fontSize: '18pt', bold: true, color: C.red });
    addText(s, 'Đã sử dụng', { left: 900, top: 442, width: 180, height: 20 }, { fontSize: '10pt', color: C.muted });
    addText(s, 'EV = BAC trong phép tính CV; nếu còn việc theo dõi sau nghiệm thu, cần ghi chú riêng', { left: 120, top: 526, width: 940, height: 22 }, { fontSize: '10pt', color: C.muted });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 4.6.3 và 4.7.2; Bảng 4.5 và Bảng 5.2');
    note(s, 'Chi phí phát sinh 12.500.000 đồng đúng bằng khoản dự phòng đã được duyệt, nên không vượt tổng ngân sách. CPI 0,97 phản ánh chi phí thực tế cao hơn BAC; báo cáo dùng EV bằng BAC và ghi rõ giả định này. Căn cứ: BTL_QLDACNTT mục 4.6.3, Bảng 4.5 và Bảng 5.2.');
  }

  // Slide 10: milestone table
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 4 · Giám sát và kiểm soát', 'Chưa thể kết luận tiến độ khi thiếu ngày thực tế', 'Bảng 4.6 có ngày kế hoạch nhưng các ô ngày thực tế còn trống', 10);
    addRound(s, 88, 182, 1104, 414, C.white, line(C.line, 1));
    addText(s, 'BẢNG ĐỐI CHIẾU MỐC · NGÀY THỰC TẾ ĐỂ TRỐNG THEO BÁO CÁO', { left: 120, top: 210, width: 760, height: 22 }, { fontSize: '11pt', bold: true, color: C.red });
    const table = s.tables.add({
      rows: 6,
      columns: 4,
      left: 120,
      top: 250,
      width: 1040,
      height: 270,
      columnWidths: [280, 220, 220, 320],
      values: [
        ['Mốc', 'Ngày kế hoạch', 'Ngày thực tế', 'Tình trạng dữ liệu'],
        ['Tích hợp', '18/11', '', 'Chưa ghi nhận'],
        ['Kiểm thử hệ thống (M5)', '30/11', '', 'Chưa ghi nhận'],
        ['Chạy thử (M6)', '04/12', '', 'Chưa ghi nhận'],
        ['Nghiệm thu (M7)', '09/12', '', 'Chưa ghi nhận'],
        ['Hoàn thiện lưu trữ', '11/12/2026', '', 'Chưa ghi nhận'],
      ],
    });
    table.styleOptions = { headerRow: true, bandedRows: true };
    table.borders.assign({ style: 'solid', fill: C.line, width: 1 });
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const cell = table.getCell(r, c);
        cell.text.style = { typeface: FONT, fontSize: r === 0 ? '10pt' : '10pt', color: r === 0 ? C.white : C.ink, bold: r === 0, alignment: c === 1 || c === 2 ? 'center' : 'left' };
        if (r === 0) cell.fill = C.navy;
        else if (c === 3) { cell.fill = C.redPale; cell.text.color = C.red; cell.text.bold = true; }
      }
    }
    addText(s, 'Kết luận kiểm soát: cần bổ sung ngày thực tế trước khi tuyên bố đúng tiến độ', { left: 120, top: 548, width: 980, height: 24 }, { fontSize: '12pt', bold: true, color: C.red });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 4.6.3–4.6.4; Bảng 4.6');
    note(s, 'Bảng này giữ nguyên khoảng trống ngày thực tế của Bảng 4.6 và chỉ thêm cột trạng thái để người nghe thấy rõ dữ liệu còn thiếu. Vì chưa có ngày thực tế, nhóm không đủ căn cứ để kết luận dự án đúng tiến độ, dù báo cáo có nêu các mốc kế hoạch. Căn cứ: BTL_QLDACNTT mục 4.6.3–4.6.4 và Bảng 4.6.');
  }

  // Slide 11: acceptance chart
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 5 · Kết thúc dự án', 'Nghiệm thu đạt chỉ tiêu, còn một lỗi High', 'Kết quả cuối phân biệt rõ chức năng, thanh toán Sandbox, QR và trạng thái lỗi', 11);
    addRound(s, 88, 184, 680, 416, C.white, line(C.line, 1));
    addPanelTitle(s, 'Kết quả định lượng · tỷ lệ (%)', 116, 212, 500, C.navy);
    const accept = s.charts.add('bar', {
      title: 'Kết quả nghiệm thu cuối',
      titlePlacement: 'aboveChart',
      titleTextStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy },
      position: { left: 120, top: 248, width: 610, height: 250 },
      categories: ['Chức năng', 'Thanh toán Sandbox', 'QR'],
      series: [{ name: 'Kết quả (%)', values: [96, 98.5, 100], fill: C.blue }],
      hasLegend: false,
      barOptions: { direction: 'column', grouping: 'clustered', gapWidth: 100 },
      dataLabels: { showValue: true, position: 'outEnd', textStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy } },
    });
    styleChart(accept, 110, '0');
    addText(s, 'Thanh toán được đo trên giao dịch thử nghiệm Sandbox', { left: 120, top: 530, width: 610, height: 24 }, { fontSize: '10pt', bold: true, color: C.teal });
    addRound(s, 808, 184, 384, 416, C.navy, line(C.navy, 1));
    addPanelTitle(s, 'Đối chiếu nghiệm thu cuối', 840, 212, 310, C.pale);
    addBullet(s, '96% ca chức năng đạt; 100% ca cốt lõi đạt', 840, 264, 310, C.pale, C.white, '11pt', 36);
    addBullet(s, 'Thanh toán Sandbox đạt 98,5% giao dịch thử', 840, 316, 310, C.pale, C.white, '11pt', 36);
    addBullet(s, 'QR xác thực chính xác 100% tại cổng', 840, 368, 310, C.teal, C.white, '11pt', 34);
    addRound(s, 840, 434, 310, 112, C.red, line(C.red, 1));
    addText(s, '0 Critical · 1 High', { left: 864, top: 456, width: 260, height: 28 }, { fontSize: '17pt', bold: true, color: C.white });
    addText(s, 'High có phương án xử lý; cần theo dõi riêng', { left: 864, top: 500, width: 260, height: 28 }, { fontSize: '10pt', color: C.white });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 5.1; Bảng 5.1 · Thanh toán đo trên Sandbox');
    note(s, 'Đây là kết quả nghiệm thu cuối trong Bảng 5.1, không phải điều kiện M5. Chức năng đạt 96%, thanh toán đạt 98,5% trên giao dịch Sandbox, QR đạt 100%; nghiệm thu ghi nhận 0 lỗi Critical và 1 lỗi High có phương án xử lý. Căn cứ: BTL_QLDACNTT mục 5.1 và Bảng 5.1.');
  }

  // Slide 12: timing and load charts
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 5 · Kết thúc dự án', 'Kết quả đo đáp ứng ngưỡng thời gian và tải', 'Hai phép đo trong Bảng 5.1 cho thấy giao dịch nhanh hơn ngưỡng và đạt tải mục tiêu', 12);
    addRound(s, 88, 184, 530, 392, C.white, line(C.line, 1));
    addPanelTitle(s, 'Thời gian xử lý · giây', 120, 212, 360, C.navy);
    const timing = s.charts.add('bar', {
      title: 'Từ chọn ga đến sinh mã QR',
      titlePlacement: 'aboveChart',
      titleTextStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy },
      position: { left: 118, top: 248, width: 470, height: 220 },
      categories: ['Kết quả', 'Ngưỡng'],
      series: [{ name: 'Giây', values: [3.8, 5], fill: C.teal }],
      hasLegend: false,
      barOptions: { direction: 'column', grouping: 'clustered', gapWidth: 100 },
      dataLabels: { showValue: true, position: 'outEnd', textStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy } },
    });
    styleChart(timing, 6, '0.0');
    addText(s, 'Trung bình 3,8 giây ≤ 5 giây', { left: 120, top: 500, width: 430, height: 26 }, { fontSize: '14pt', bold: true, color: C.teal });
    addRound(s, 662, 184, 530, 392, C.white, line(C.line, 1));
    addPanelTitle(s, 'Tải đồng thời · giao dịch', 694, 212, 360, C.navy);
    const load = s.charts.add('bar', {
      title: 'Kiểm thử tải',
      titlePlacement: 'aboveChart',
      titleTextStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy },
      position: { left: 692, top: 248, width: 470, height: 220 },
      categories: ['Kết quả', 'Mục tiêu'],
      series: [{ name: 'Giao dịch', values: [50, 50], fill: C.blue }],
      hasLegend: false,
      barOptions: { direction: 'column', grouping: 'clustered', gapWidth: 100 },
      dataLabels: { showValue: true, position: 'outEnd', textStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy } },
    });
    styleChart(load, 60, '0');
    addText(s, '50 giao dịch đồng thời · phản hồi ổn định', { left: 694, top: 500, width: 460, height: 26 }, { fontSize: '14pt', bold: true, color: C.blue });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 5.1; Bảng 5.1 · điều kiện đo kết hợp mô phỏng và thiết bị đọc QR');
    note(s, 'Kết quả nghiệm thu ghi nhận thời gian trung bình 3,8 giây so với ngưỡng 5 giây, và 50 giao dịch đồng thời phản hồi ổn định. Báo cáo nêu điều kiện đánh giá kết hợp giao diện kiosk mô phỏng, cổng thanh toán Sandbox và thiết bị đọc QR tại hiện trường; không mở rộng diễn giải ngoài điều kiện đó. Căn cứ: BTL_QLDACNTT mục 5.1 và Bảng 5.1.');
  }

  // Slide 13: settlement chart
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 5 · Kết thúc dự án', 'Quyết toán thấp hơn tổng ngân sách dự toán', 'Chi phí thực tế thấp hơn tổng dự toán dù đã sử dụng một phần dự phòng', 13);
    addRound(s, 88, 184, 720, 414, C.white, line(C.line, 1));
    addPanelTitle(s, 'So sánh quyết toán · đơn vị: triệu đồng', 120, 212, 520, C.navy);
    const settlement = s.charts.add('bar', {
      title: 'Dự toán và thực tế',
      titlePlacement: 'aboveChart',
      titleTextStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy },
      position: { left: 126, top: 248, width: 640, height: 250 },
      categories: ['Tổng dự toán', 'Chi phí thực tế'],
      series: [{ name: 'Triệu đồng', values: [531.718, 495.88], fill: C.blue }],
      hasLegend: false,
      barOptions: { direction: 'column', grouping: 'clustered', gapWidth: 120 },
      dataLabels: { showValue: true, position: 'outEnd', textStyle: { typeface: FONT, fontSize: '10pt', bold: true, color: C.navy } },
    });
    styleChart(settlement, 600, '0.0');
    addText(s, 'Chênh lệch: 35,838 triệu đồng', { left: 150, top: 528, width: 580, height: 25 }, { fontSize: '14pt', bold: true, color: C.teal, alignment: 'center' });
    addRound(s, 842, 184, 350, 414, C.navy, line(C.navy, 1));
    addPanelTitle(s, 'Kết quả quyết toán', 874, 214, 280, C.pale);
    addText(s, '495,880,000 đồng', { left: 874, top: 270, width: 280, height: 42 }, { fontSize: '23pt', bold: true, color: C.white });
    addText(s, 'Chi phí thực tế', { left: 874, top: 318, width: 260, height: 20 }, { fontSize: '11pt', color: C.pale });
    addText(s, '↓ 6,74%', { left: 874, top: 376, width: 240, height: 38 }, { fontSize: '22pt', bold: true, color: C.tealPale });
    addText(s, 'Thấp hơn tổng ngân sách', { left: 874, top: 422, width: 260, height: 20 }, { fontSize: '11pt', color: C.pale });
    addText(s, 'Dự phòng đã sử dụng: 12,500 triệu đồng', { left: 874, top: 504, width: 260, height: 40 }, { fontSize: '11pt', bold: true, color: C.white });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 5.2 và 4.6.3; Bảng 4.5 và Bảng 5.2');
    note(s, 'Tổng dự toán là 531.718.000 đồng, chi phí thực tế là 495.880.000 đồng, thấp hơn 35.838.000 đồng tương đương 6,74% tổng ngân sách. Khoản 12.500.000 đồng đã dùng từ dự phòng cho thiết bị thử QR và máy chủ tải, nên cần tách khỏi phần chênh lệch còn dư. Căn cứ: BTL_QLDACNTT mục 5.2, Bảng 4.5 và Bảng 5.2.');
  }

  // Slide 14: handoff and archive
  {
    const s = lightSlide(p);
    addHeader(s, 'Chương 5 · Kết thúc dự án', 'Bàn giao gồm tài liệu, tập huấn và lưu trữ', 'Kết thúc dự án được nhìn như một gói chuyển giao có người nhận và hồ sơ đi kèm', 14);
    addRound(s, 88, 190, 1104, 120, C.navy, line(C.navy, 1));
    addPanelTitle(s, 'Bốn nhóm người nhận', 120, 216, 300, C.pale);
    const recipients = ['Hành khách', 'Nhân viên ga', 'Kế toán', 'Kỹ thuật'];
    recipients.forEach((r, i) => addPill(s, r, 430 + i * 165, 232, 140, i === 3 ? C.red : C.blue2, C.navy));
    const handoff = [
      ['Hướng dẫn sử dụng', 'Kiosk, vé, đối soát và quản trị'],
      ['Tập huấn thực hành', 'Thanh toán thành công nhưng chưa có QR; lỗi đầu đọc; mất mạng'],
      ['Bộ hồ sơ bàn giao', 'Mã nguồn, SRS, thiết kế, API, kiểm thử, đào tạo, nghiệm thu'],
      ['Lưu trữ và phiên bản', 'Google Drive/GitHub, tên file thống nhất, bảo vệ khóa tích hợp'],
    ];
    handoff.forEach(([head, body], i) => {
      const x = 88 + (i % 2) * 552;
      const y = 348 + Math.floor(i / 2) * 112;
      card(s, x, y, 510, 94, head, body, i === 1 ? C.red : C.blue, '10.5pt');
    });
    addText(s, 'Đầu ra đóng dự án: TL502, TL503, TL602, TL603, TL702, TL703 và TL704', { left: 88, top: 576, width: 1040, height: 22 }, { fontSize: '11pt', bold: true, color: C.teal });
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 5.3; danh mục sản phẩm bàn giao và lưu trữ');
    note(s, 'Bàn giao không chỉ là gửi mã nguồn, mà gồm hướng dẫn cho từng nhóm người nhận và tập huấn các tình huống lỗi nghiệp vụ. Hồ sơ được gắn phiên bản, lưu tập trung và liệt kê từ báo cáo kiểm thử đến biên bản nghiệm thu, bàn giao và tổng kết. Căn cứ: BTL_QLDACNTT mục 5.3.');
  }

  // Slide 15: conclusion
  {
    const s = darkSlide(p);
    addHeader(s, 'Kết luận', 'Đã áp dụng quản lý, cần củng cố bằng chứng', 'Nhóm đã chuyển kiến thức quản lý dự án thành kế hoạch, cơ chế điều hành và căn cứ nghiệm thu', 15, true);
    addRound(s, 88, 206, 500, 352, C.white, line(C.white, 1));
    addText(s, 'KẾT QUẢ VẬN DỤNG', { left: 120, top: 238, width: 380, height: 22 }, { fontSize: '11pt', bold: true, color: C.blue });
    addBullet(s, 'WBS, CPM và ngân sách chuyển mục tiêu thành kế hoạch', 120, 282, 420, C.blue, C.ink, '12pt', 34);
    addBullet(s, 'Giao việc, họp và sổ vấn đề tạo nhịp điều hành', 120, 334, 420, C.blue, C.ink, '12pt', 34);
    addBullet(s, 'Nghiệm thu cho thấy chức năng, QR và tải đạt chỉ tiêu', 120, 386, 420, C.teal, C.ink, '12pt', 42);
    addBullet(s, 'Chi phí thực tế không vượt tổng ngân sách', 120, 446, 420, C.teal, C.ink, '12pt', 34);
    addRound(s, 640, 206, 500, 352, '#0B347F', line('#2D4C91', 1));
    addText(s, 'HƯỚNG PHÁT TRIỂN', { left: 672, top: 238, width: 380, height: 22 }, { fontSize: '11pt', bold: true, color: C.pale });
    addBullet(s, 'Tích hợp thanh toán thật và chuẩn hóa điều kiện đo', 672, 282, 420, C.pale, C.white, '12pt', 42);
    addBullet(s, 'Mở rộng mạng lưới và bổ sung ứng dụng di động', 672, 340, 420, C.pale, C.white, '12pt', 42);
    addBullet(s, 'Tăng bảo mật, chống sao chép và quản lý khóa QR', 672, 398, 420, C.red, C.white, '12pt', 42);
    addBullet(s, 'Bổ sung ngày thực tế và bằng chứng M5 còn thiếu', 672, 456, 420, C.red, C.white, '12pt', 42);
    addFooter(s, 'Nguồn: BTL_QLDACNTT, mục 5.3 và Kết luận; đối chiếu với code repository', true);
    note(s, 'Kết luận cần tách hai phần: nhóm đã áp dụng được WBS, đường găng, ngân sách, giao việc, kiểm soát thay đổi và nghiệm thu định lượng; nhưng ngày thực tế của Bảng 4.6 và trạng thái lỗi tại M5 vẫn cần bằng chứng gốc để xác nhận. Hướng phát triển là thanh toán thật, mở rộng mạng, tăng bảo mật QR và hoàn thiện bộ hồ sơ chứng minh. Căn cứ: BTL_QLDACNTT mục 4.5, 4.6, 5.1 và 5.3.');
  }

  const blob = await PresentationFile.exportPptx(p);
  await blob.save(CANDIDATE);
  console.log(`Wrote ${CANDIDATE} with ${p.slides.items.length} slides`);
}

build().catch((err) => { console.error(err); process.exitCode = 1; });
