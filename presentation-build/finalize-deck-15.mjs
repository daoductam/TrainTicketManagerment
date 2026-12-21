import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SKILL_DIR = '/Users/daoductam/.codex/plugins/cache/openai-primary-runtime/presentations/26.1218.11356/skills/presentations';
const RUNTIME_PYTHON = '/Users/daoductam/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3.12';
const workspaceDir = path.resolve('.');
const candidatePath = path.join(workspaceDir, '.codex-presentation-build-15', 'candidate-fontfixed.pptx');
const finalPath = path.join(workspaceDir, 'presentation-output', 'TrainTicketManagerment_BTL_QLDA_15slides.pptx');
const receiptPath = path.join(workspaceDir, '.codex-presentation-build-15', 'validation.json');
await fs.mkdir(path.dirname(finalPath), { recursive: true });

const { finalizePresentation } = await import(pathToFileURL(path.join(SKILL_DIR, 'container_tools/artifact_tool_utils.mjs')).href);

const requirements = {
  explicitTotalSlideCount: 15,
  sourceTemplatePath: path.join(workspaceDir, 'Slide_Nhom6_DBCLPM_TCVN8702.pptx'),
  requiredNativeTableOwnerSlides: [10],
  requiredNativeChartOwnerSlides: [4, 11, 12, 13],
  layoutArgs: ['--cover-role', 'explicit_hybrid', '--validate-bullet-geometry'],
  fontPolicy: {
    basis: 'reference',
    families: ['Montserrat'],
    referencePath: path.join(workspaceDir, 'Slide_Nhom6_DBCLPM_TCVN8702.pptx'),
    referenceSha256: 'd51f1230ce635e5ed71844dff31ab0b040e8a8a7efe85a5f1942c0e754725960',
  },
};

const result = await finalizePresentation({
  ...requirements,
  workspaceDir,
  candidatePath,
  finalPath,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, 'container_tools/inspect_presentation_package_integrity.py'),
  layoutValidatorPath: path.join(SKILL_DIR, 'container_tools/inspect_presentation_layout_geometry.py'),
  layoutArgs: [
    '--expected-slide-size-emu', '12192000,6858000',
    ...(requirements.layoutArgs ?? []),
    ...requirements.requiredNativeTableOwnerSlides.flatMap((number) => ['--require-native-table-slide', String(number)]),
  ],
  requiredNativeTableOwnerSlides: requirements.requiredNativeTableOwnerSlides,
  fontPolicy: requirements.fontPolicy,
  verifyArtifactToolImport: true,
  receiptPath,
});
console.log(JSON.stringify(result, null, 2));
