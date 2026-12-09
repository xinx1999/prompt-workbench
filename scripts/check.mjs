import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const failures = [];
const passes = [];

function pass(message) {
  passes.push(message);
}

function fail(message) {
  failures.push(message);
}

function exists(relativePath) {
  const fullPath = path.join(root, relativePath);
  if (fs.existsSync(fullPath)) {
    pass(`${relativePath} exists`);
    return true;
  }
  fail(`${relativePath} missing`);
  return false;
}

for (const file of [
  'index.html',
  'README.md',
  'css/style.css',
  'js/data.js',
  'js/app.js',
  'js/studio.js',
  'js/reference-data.js',
  'js/case-data.js',
  'scripts/serve.mjs'
]) {
  exists(file);
}

if (fs.existsSync(path.join(root, 'js/mechanisms.js'))) {
  pass('js/mechanisms.js exists');
} else {
  pass('js/mechanisms.js not present (optional)');
}

const indexPath = path.join(root, 'index.html');
let html = '';
if (fs.existsSync(indexPath)) {
  html = fs.readFileSync(indexPath, 'utf8');
  if (/<style(?:\s|>)/i.test(html)) fail('index.html contains inline <style>');
  else pass('index.html has no inline <style>');

  if (/<script(?:\s|>)(?![^>]*\bsrc\s*=)[^>]*>/i.test(html)) fail('index.html contains inline <script>');
  else pass('index.html has no inline <script>');

  if (/\sstyle\s*=/i.test(html)) fail('index.html contains inline style attribute');
  else pass('index.html has no inline style attribute');

  if (/data-mode="drama"/.test(html) && /id="dramaWrap"/.test(html)) pass('index.html has drama mode mount');
  else fail('index.html is missing drama mode mount');

  if (/class="seg-btn active"[^>]*data-mode="drama"/.test(html)) pass('drama is the default mode');
  else fail('drama is not the default mode');

  if (/<nav class="segmented" id="tabs"/.test(html) && !/class="tabs"/.test(html)) pass('mode tabs use the segmented control');
  else fail('mode tabs are not using the segmented control');

  if (/id="btnOpenReference"[^>]*class="btn"|class="btn"[^>]*id="btnOpenReference"/.test(html)) pass('reference button no longer shares the mode-tab class');
  else fail('reference button still shares the mode-tab class');

  if (!/data-mode="storyboard"/.test(html) && !/id="sbWrap"/.test(html)) pass('standalone storyboard UI removed');
  else fail('standalone storyboard UI is still present');

  if (!/class="project-bar"/.test(html) && !/id="projectName"/.test(html)) pass('project settings card removed');
  else fail('project settings card is still present');

  if (/class="workbench"/.test(html) && /id="rail"/.test(html) && /class="workspace"/.test(html) && /class="panel"/.test(html)) {
    pass('workbench layout has rail + workspace + inspector columns');
  } else {
    fail('workbench layout is missing rail / workspace / inspector columns');
  }

  if (/class="ai-bar"/.test(html) && /id="btnAIExpand"/.test(html) && /id="aiMore"/.test(html)) pass('AI assistant is a compact expandable bar');
  else fail('AI assistant is not a compact expandable bar');

  if (/id="helpPanel"/.test(html) && /id="btnHelp"/.test(html) && /id="helpClose"/.test(html)) pass('help drawer is present');
  else fail('help drawer is missing');

  if (/id="studioPanel"/.test(html) && /id="btnStudio"/.test(html) && /id="studioPages"/.test(html) && /data-studio-tab="templates"/.test(html) && !/data-studio-tab="comfy"/.test(html)) pass('创作台 workspace shell is present with its three tabs');
  else fail('创作台 workspace shell is missing');

  if (/id="btnAIWizard"/.test(html) && /id="btnAIRevise"/.test(html)) pass('AI bar exposes the stepwise and per-shot rewrite entries');
  else fail('AI bar is missing the stepwise / rewrite entries');

  const localRefs = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)]
    .map((match) => match[1])
    .filter((ref) => !/^(?:https?:|data:|#|mailto:)/i.test(ref));

  for (const ref of localRefs) {
    const cleanRef = ref.split(/[?#]/)[0];
    if (!cleanRef) continue;
    if (fs.existsSync(path.join(root, cleanRef))) pass(`local reference exists: ${ref}`);
    else fail(`local reference missing: ${ref}`);
  }
}

const appPath = path.join(root, 'js/app.js');
if (fs.existsSync(appPath)) {
  const appSource = fs.readFileSync(appPath, 'utf8');
  if (/MODE_KEYS\.push\('drama'\)/.test(appSource) && /function\s+dramaExportText\s*\(/.test(appSource)) {
    pass('js/app.js has drama mode and full-drama export');
  } else {
    fail('js/app.js is missing drama mode or full-drama export');
  }
  if (!/data-d-act="refine-shot"/.test(appSource) && !/storyboard/i.test(appSource)) {
    pass('standalone storyboard logic removed');
  } else {
    fail('standalone storyboard logic is still wired');
  }

  if (/AI_PROXY_PREFIX\s*=\s*['"]\/__ai\/['"]/.test(appSource) && /function\s+aiFetch\s*\(/.test(appSource) && /function\s+detectAIProxy\s*\(/.test(appSource)) {
    pass('js/app.js routes AI calls through the local proxy when present');
  } else {
    fail('js/app.js is missing the local AI proxy transport');
  }

  if (/function\s+aiTransportError\s*\(/.test(appSource) && /function\s+aiHttpError\s*\(/.test(appSource) && !/确认服务已启动、地址末尾带/.test(appSource)) {
    pass('js/app.js translates fetch failures into actionable hints');
  } else {
    fail('js/app.js still surfaces raw fetch failures without guidance');
  }

  if (/function\s+decorateSelect\s*\(/.test(appSource) && /function\s+decorateNumber\s*\(/.test(appSource) && /function\s+syncSelUI\s*\(/.test(appSource)) {
    pass('js/app.js skins native selects and number inputs without replacing their value paths');
  } else {
    fail('js/app.js is missing the custom control skin wiring');
  }

  if (/function\s+railSections\s*\(/.test(appSource) && /function\s+renderRail\s*\(/.test(appSource) && /data-rail=/.test(appSource)) {
    pass('js/app.js renders the left step rail');
  } else {
    fail('js/app.js is missing the left step rail');
  }

  if (/function\s+dramaShotEditorHTML\s*\(/.test(appSource) && /function\s+syncShotConditionalFields\s*\(/.test(appSource) && /function\s+updateShotBrowser\s*\(/.test(appSource) && /function\s+selectShot\s*\(/.test(appSource)) {
    pass('js/app.js has master-detail shot editing with conditional fields');
  } else {
    fail('js/app.js is missing master-detail shot editing');
  }

  if (/function\s+openHelp\s*\(/.test(appSource) && /function\s+jumpToIssue\s*\(/.test(appSource) && /data-issue-target/.test(appSource)) {
    pass('js/app.js wires the help drawer and validation jump targets');
  } else {
    fail('js/app.js is missing the help drawer or validation jump targets');
  }

  if (/function\s+boardHTML\s*\(/.test(appSource) && /data-d-act="toggle-board"/.test(appSource) && /boardHTML\(ep, shotIndex, shotEditor\)/.test(appSource)) {
    pass('js/app.js renders the scene-grouped shot board with the editor inside it');
  } else {
    fail('js/app.js shot board is missing or drops the shot editor');
  }

  if (/addEventListener\('dragstart'/.test(appSource) && /addEventListener\('drop'/.test(appSource) && /sbDragId/.test(appSource)) {
    pass('js/app.js supports drag reorder on the shot board');
  } else {
    fail('js/app.js is missing shot board drag reorder');
  }

  if (/data-d-act="save-char-asset"/.test(appSource) && /data-d-act="save-scene-asset"/.test(appSource)) {
    pass('js/app.js offers save-to-asset hooks on character and scene rows');
  } else {
    fail('js/app.js is missing the save-to-asset hooks');
  }

  if (/querySelectorAll\('#dramaWrap \.sb-card'\)/.test(appSource) && /sb-group-head span/.test(appSource)) {
    pass('js/app.js recomputes board timecodes and group totals from data');
  } else {
    fail('js/app.js does not refresh board readouts after edits');
  }

  if (/角色表没有的 @名字/.test(appSource) && /没写音效/.test(appSource) && /既没有本镜光照/.test(appSource) && /景别跨了两档以上/.test(appSource) && /换景没写转场/.test(appSource) && /引用了不存在的角色或场景/.test(appSource)) {
    pass('js/app.js adds the deterministic cross-reference, sound, lighting, shot-size, transition and cross-episode gates');
  } else {
    fail('js/app.js is missing the extended deterministic quality gates');
  }

  if (/function\s+wipeLocalData\s*\(/.test(appSource) && /id="btnWipeData"/.test(html) && /localStorage\.clear\(\)/.test(appSource)) {
    pass('js/app.js offers a confirmed full local-data wipe');
  } else {
    fail('js/app.js is missing the local-data wipe affordance');
  }

  if (/addEventListener\('keydown'/.test(appSource) && /ArrowLeft|ArrowRight/.test(appSource) && /data-sb-card/.test(appSource) && /sb-card\[data-sb-card\]/.test(appSource)) {
    pass('js/app.js supports keyboard navigation on the shot board');
  } else {
    fail('js/app.js is missing shot board keyboard navigation');
  }

  if (/act === 'add-shot-scene'/.test(appSource) && /data-d-act="add-shot-scene"/.test(appSource)) {
    pass('js/app.js supports adding a shot inside a board scene group');
  } else {
    fail('js/app.js is missing the per-scene add-shot action on the board');
  }

  if (/AI_CHAT_TIMEOUT_MS/.test(appSource) && /async function\s+aiChat\s*\(messages, signal\)/.test(appSource) && /signal:\s*signal\s*\|\|\s*aiAbort\(AI_CHAT_TIMEOUT_MS\)/.test(appSource)) {
    pass('js/app.js bounds AI chat calls with a timeout and accepts an abort signal');
  } else {
    fail('js/app.js is missing the AI chat timeout / abort wiring');
  }
}

const pkgPath = path.join(root, 'package.json');

const studioPath = path.join(root, 'js/studio.js');
if (fs.existsSync(studioPath)) {
  const studioSource = fs.readFileSync(studioPath, 'utf8');
  const studioChecks = [
    ['创作台 exposes the three tabs', /function\s+stSetTab\s*\(/.test(studioSource) && /'chat', 'assets', 'templates'/.test(studioSource)],
    ['assistant answers with current shot context', /function\s+stContextBlock\s*\(/.test(studioSource) && /function\s+stSendChat\s*\(/.test(studioSource)],
    ['assistant applies shot rewrites instead of pasting text', /function\s+stApplyShotFields\s*\(/.test(studioSource) && /function\s+stLooksLikeShot\s*\(/.test(studioSource)],
    ['stepwise wizard writes setting -> episodes -> shots', /ST_WIZARD_SETUP_SYSTEM/.test(studioSource) && /ST_WIZARD_EPISODE_SYSTEM/.test(studioSource) && /ST_WIZARD_SHOTS_SYSTEM/.test(studioSource) && /步骤 3\/3/.test(studioSource)],
    ['cross-project asset library persists', /ST_ASSET_KEY/.test(studioSource) && /function\s+stSaveCharacterAsset\s*\(/.test(studioSource) && /function\s+stApplySceneAsset\s*\(/.test(studioSource)],
    ['project templates ship builtins and user saves', /ST_BUILTINS/.test(studioSource) && /function\s+stSaveTemplate\s*\(/.test(studioSource) && /function\s+stLoadTemplate\s*\(/.test(studioSource)],
    ['prompt list copies per-episode H3 prompts without node plumbing', /function\s+stEpisodePromptText\s*\(/.test(studioSource) && /function\s+stCopyEpisodePrompts\s*\(/.test(studioSource) && !/ComfyUI|nodeValues|CLIPTextEncode/.test(studioSource)],
    ['studio exposes asset hooks for app.js', /window\.saveCharacterAsset\s*=/.test(studioSource) && /window\.saveSceneAsset\s*=/.test(studioSource)],
    ['assistant can be stopped mid-run', /let\s+stController/.test(studioSource) && /function\s+stStop\s*\(/.test(studioSource) && /stAbortAware\s*\(/.test(studioSource) && /data-st-act="stop"/.test(studioSource)],
    ['wizard overwrites can be undone', /ST_UNDO_KEY/.test(studioSource) && /function\s+stPushUndo\s*\(/.test(studioSource) && /function\s+stRestoreUndo\s*\(/.test(studioSource) && /data-st-act="undo"/.test(studioSource)],
    ['project JSON carries the studio bundle', /stStudioBundle\s*=\s*function/.test(studioSource) && /stRestoreBundle\s*=\s*function/.test(studioSource)]
  ];
  for (const [message, ok] of studioChecks) {
    if (ok) pass(message);
    else fail(message);
  }
}

if (fs.existsSync(pkgPath)) {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  if (pkg.scripts && /serve\.mjs/.test(pkg.scripts.start || '')) pass('package.json exposes npm start');
  else fail('package.json is missing the npm start script');
}

if (html) {
  if (/id="aiRuntimeHint"/.test(html)) pass('AI settings panel shows the runtime connection hint');
  else fail('AI settings panel is missing the runtime connection hint');

  if (!/<datalist/i.test(html) && /id="aiModelBox"/.test(html)) pass('model picker uses the dark combobox (no native datalist)');
  else fail('model picker still relies on a native datalist popup');
}

const servePath = path.join(root, 'scripts/serve.mjs');
if (fs.existsSync(servePath)) {
  const serveSource = fs.readFileSync(servePath, 'utf8');
  if (/\/__ai\/ping/.test(serveSource) || /PROXY_PREFIX = '\/__ai\/'/.test(serveSource)) pass('scripts/serve.mjs exposes the AI proxy');
  else fail('scripts/serve.mjs is missing the AI proxy');
  if (/Access-Control-Allow-Origin/.test(serveSource)) pass('scripts/serve.mjs sets CORS headers');
  else fail('scripts/serve.mjs does not set CORS headers');
}

const strayScreenshots = fs.readdirSync(root).filter((name) => /^outputs-.*\.png$/i.test(name));
if (strayScreenshots.length) fail(`stray screenshots: ${strayScreenshots.join(', ')}`);
else pass('no stray outputs-*.png in project root');

const jsDir = path.join(root, 'js');
if (fs.existsSync(jsDir)) {
  for (const name of fs.readdirSync(jsDir).filter((name) => name.endsWith('.js'))) {
    const fullPath = path.join(jsDir, name);
    try {
      new vm.Script(fs.readFileSync(fullPath, 'utf8'), { filename: fullPath });
      pass(`js/${name} syntax OK`);
    } catch (error) {
      fail(`js/${name} syntax error: ${error.message}`);
    }
  }
}

const dataDir = path.join(root, 'data');
if (fs.existsSync(dataDir) && fs.statSync(dataDir).isDirectory()) {
  const images = fs.readdirSync(dataDir).filter((name) => /\.(jpe?g|png|webp)$/i.test(name));
  if (images.length > 0) pass(`data/ contains ${images.length} image(s)`);
  else fail('data/ contains no jpg/jpeg/png/webp images');
} else {
  fail('data/ missing');
}

const cssSource = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
const cssClasses = new Set([...cssSource.matchAll(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g)].map((m) => m[1]));
/* 动态拼接的类名前缀片段（'<i class="ic ic-' + name）与纯 JS 钩子类不要求 CSS 规则 */
const cssHookAllowList = new Set([
  'arc-field', 'combo-opt', 'js-shot-total', 'studio-panel', 'tcount'
]);
const usedClasses = new Set();
for (const file of [indexPath, ...fs.readdirSync(jsDir).filter((n) => n.endsWith('.js')).map((n) => path.join(jsDir, n))]) {
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(/class=["']([^"']+)["']/g)) {
    for (const cls of m[1].split(/\s+/)) {
      if (/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(cls) && !/[-_]$/.test(cls)) usedClasses.add(cls);
    }
  }
}
const cssMisses = [...usedClasses].filter((cls) => !cssClasses.has(cls) && !cssHookAllowList.has(cls));
if (cssMisses.length === 0) pass(`every used CSS class is defined in css/style.css (${usedClasses.size} classes)`);
else fail(`CSS classes used but not defined in css/style.css: ${cssMisses.join(', ')}`);

for (const message of passes) console.log(`PASS  ${message}`);
for (const message of failures) console.error(`FAIL  ${message}`);

if (failures.length > 0) {
  console.error(`\nCheck failed: ${failures.length} error(s).`);
  process.exit(1);
}

console.log(`\nCheck passed: ${passes.length} check(s).`);
