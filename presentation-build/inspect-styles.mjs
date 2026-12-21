import { FileBlob, PresentationFile } from '@oai/artifact-tool';
const p = await PresentationFile.importPptx(await FileBlob.load(new URL('../Slide_Nhom6_DBCLPM_TCVN8702.pptx', import.meta.url).pathname));
for (const index of [0,1,3,8,23,24]) {
  const slide = p.slides.getItem(index);
  console.log('SLIDE', index+1);
  for (const shape of slide.shapes.items) {
    if (shape.text?.text) {
      console.log(shape.name, JSON.stringify(shape.text.text).slice(0,120), shape.text.style, shape.text.fontFamily, shape.text.fontSize, shape.text.color, shape.text.bold);
    }
  }
}
console.log('masters', p.masters?.items?.length, 'layouts', p.layouts?.items?.length);
