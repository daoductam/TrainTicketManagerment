import { FileBlob, PresentationFile } from '@oai/artifact-tool';
const input = new URL('../presentation-output/TrainTicketManagerment_BTL_QLDA_15slides.pptx', import.meta.url).pathname;
const p = await PresentationFile.importPptx(await FileBlob.load(input));
const slides = await p.inspect({
  select: '$.slides[*]',
  include: ['index', 'elements.kind', 'elements.text', 'notes'],
});
const records = slides.records ?? [];
const notes = records.map((r) => r.notes?.text ?? '');
const charts = records.reduce((n, r) => n + (r.elements ?? []).filter((e) => e.kind === 'chart').length, 0);
const tables = records.reduce((n, r) => n + (r.elements ?? []).filter((e) => e.kind === 'table').length, 0);
console.log(JSON.stringify({
  slideCount: records.length,
  charts,
  tables,
  notesPresent: notes.filter((n) => n.trim()).length,
  noteWordCounts: notes.map((n) => n.trim().split(/\s+/u).filter(Boolean).length),
  firstSlideText: (records[0]?.elements ?? []).filter((e) => e.text).map((e) => e.text).slice(0, 8),
  tenthSlideText: (records[9]?.elements ?? []).filter((e) => e.text).map((e) => e.text).slice(0, 8),
}, null, 2));
