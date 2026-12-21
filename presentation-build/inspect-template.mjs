import { FileBlob, PresentationFile } from '@oai/artifact-tool';

const input = new URL('../Slide_Nhom6_DBCLPM_TCVN8702.pptx', import.meta.url).pathname;
const p = await PresentationFile.importPptx(await FileBlob.load(input));
console.log('slideSize', p.slideSize);
const data = await p.inspect({
  select: '$.slides[*]',
  include: ['id','index','layout','elements.id','elements.name','elements.kind','elements.text','elements.position','elements.isPlaceholder','notes'],
});
console.log('keys', Object.keys(data));
console.log('records', data.records?.length);
console.log(JSON.stringify(data.records?.slice(0, 3), null, 2));
