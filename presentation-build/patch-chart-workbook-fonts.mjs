import fs from 'node:fs/promises';
import JSZip from 'jszip';

const input = process.argv[2];
const output = process.argv[3];
if (!input || !output) throw new Error('Usage: patch-chart-workbook-fonts.mjs INPUT OUTPUT');

const pptx = await JSZip.loadAsync(await fs.readFile(input));
const embedded = Object.keys(pptx.files).filter((name) => /^ppt\/slides\/charts\/embeddings\/package\d*\.xlsx$/.test(name));
if (!embedded.length) throw new Error('No embedded chart workbooks found');

for (const name of embedded) {
  const workbook = await JSZip.loadAsync(await pptx.file(name).async('nodebuffer'));
  const stylesFile = workbook.file('xl/styles.xml');
  if (!stylesFile) throw new Error(`Missing styles.xml in ${name}`);
  const styles = await stylesFile.async('string');
  const patched = styles.replace('<x:font />', '<x:font><x:name val="Montserrat" /></x:font>');
  if (patched === styles) throw new Error(`Expected default font marker in ${name}`);
  workbook.file('xl/styles.xml', patched);
  pptx.file(name, await workbook.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

await fs.writeFile(output, await pptx.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log(`Patched ${embedded.length} chart workbooks in ${output}`);
