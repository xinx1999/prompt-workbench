/* ================= 创作台：AI 助手 · 分镜板 · 资产库 · 模板库 =================
   依赖 app.js 暴露的全局：app / mode / switchMode / renderDrama / update / toast /
   aiChat / extractAIJson / dramaEpisode / dramaCharacter / dramaScene / dramaUid /
   dramaEmptyShot / normalizeDrama / dramaShotPrompt / dramaShotReady / sbSize / sbMove /
   fmtTC / LS / getProjectMeta / syncProjectMetaWithDrama / portraitSummary / setSelection /
   dramaValidationIssues / copyText / projectMeta */

const ST_ASSET_KEY = 'pb_v6_studio_assets';
const ST_TPL_KEY = 'pb_v6_studio_templates';
const ST_UNDO_KEY = 'pb_v6_studio_undo';
const ST_CHAT_KEY = 'pb_v6_studio_chat';

const ST_EPISODE_SYSTEM = '你是短剧分镜师。根据给定的短剧设定、角色表、场景表和本集目标，写出本集镜头数组。只输出 JSON：{"shots":[...]}，不要其他文字。' +
  '每个镜头字段：sceneId（场景名，必须来自给定场景表）、char1 / char2（角色名，必须来自给定角色表，可为空）、' +
  'size（景别：大远景/远景/全景/中景/近景/特写/大特写）、move（运镜：固定/推近/拉远/跟随/摇摄/升降/环绕/手持/焦点转移/变焦）、' +
  'dur（4-10 秒的数字）、action（画面动作，具体可拍）、line（台词，可空）、speakerId（说话角色名）、sound（音效）、' +
  'emotion（情绪）、lighting（光照，可空）、transition（转场，可空）。镜头总时长要接近本集时长，景别和运镜要有变化。';

const ST_CHAT_SYSTEM = '你是短剧创作台助手，工作在用户的短剧项目里。用户消息前会附带「当前上下文」，包含项目、角色、场景、当前分集和当前镜头。规则：\n' +
  '0. 用户如果是在描述一个新短剧的想法、还没定下题材 / 主角 / 集数，先用 2-3 个简短问题把想法聊清楚（想要什么题材、谁是主角、大概几集、什么风格），不要急着生成。等用户说「生成」或信息已经够了，再提示他切到「分步生成」模式。\n' +
  '1. 用户只是在提问或讨论时，用简洁中文回答，不要输出 JSON。\n' +
  '2. 用户要求修改当前镜头时，只输出严格 JSON：{"reply":"一句话说明改了什么","shot":{...}}。shot 只放需要修改的字段，可选：scene（场景名）、char1 / char2 / speakerId（角色名）、size（景别）、move（运镜）、dur（4-10 秒）、action、line、sound、emotion、lighting、transition。没提到的字段不要输出。\n' +
  '3. 角色名、场景名必须来自上下文，不要新增不存在的角色或场景；台词要短、像人话。\n' +
  '4. 只输出 JSON 或纯文本，不要 Markdown 代码块。';

const ST_REVISE_SYSTEM = '你是短剧分镜改写助手。根据用户对当前镜头的修改要求，输出严格 JSON：{"reply":"一句话说明改了什么","shot":{...}}。shot 只放需要修改的字段：scene（场景名）、char1 / char2 / speakerId（角色名）、size（景别）、move（运镜）、dur（4-10 秒）、action、line、sound、emotion、lighting、transition。保留原镜头里没被要求修改的信息，不要换角色、不要换场景。只输出 JSON。';

const ST_WIZARD_SETUP_SYSTEM = '你是短剧策划。根据用户想法输出严格 JSON：title（剧名）、logline（一句话故事）、genre（题材）、ratio（竖屏 或 横屏）、episodeDuration（单集秒数，15-180 的整数）、characters（数组，每项含 name / role / look / voice）、scenes（数组，每项含 name / setting / lighting / props）、episodes（数组，每项含 title / goal / hook / music）。默认 3 集，除非用户明确指定集数；角色 2-4 个，场景 2-4 个。只输出 JSON，不要其他文字。';

const ST_WIZARD_EPISODE_SYSTEM = '你是短剧策划。根据已定的角色、场景和分集草案，细化每一集的目标、结尾钩子、配乐建议和时长。输出严格 JSON：{"episodes":[{"title":"","goal":"","hook":"","music":"","episodeDuration":90}]}。集数必须与输入完全一致，不要增删。只输出 JSON。';

const ST_WIZARD_SHOTS_SYSTEM = '你是短剧分镜师。根据角色、场景和本集目标写镜头数组。输出严格 JSON：{"shots":[{"sceneId":"场景名","char1":"角色名","char2":"","size":"中景","move":"固定","dur":10,"action":"画面动作","line":"台词，可空","speakerId":"说话角色名，可空","sound":"音效","emotion":"情绪","lighting":"光照","transition":"转场"}]}。每集镜头数由本集时长决定（每镜 4-10 秒，总时长要接近本集时长）；size 从 大远景/远景/全景/中景/近景/特写/大特写 中选；move 从 固定/推近/拉远/跟随/摇摄/升降/环绕/手持/焦点转移 中选；dur 为 4-10 的秒数，所有镜头 dur 之和要接近本集时长。动作要具体到能直接生成视频。只输出 JSON。';

const ST_KIND_LABEL = { user: '你', ai: '助手', sys: '进度', ok: '完成', err: '错误', pending: '进行中', qa: '质检' };

let stTab = 'chat';
let stComposerMode = 'chat';
let stBusy = false;
let stController = null;
let stChat = stLoadChat();
let stAssetFilter = 'all';

function stUid(prefix){
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* 对话只留最近 50 条；上次刷新时没跑完的 pending 消息标成中断提示 */
function stLoadChat(){
  const raw = stStore(ST_CHAT_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(m => m && m.kind && typeof m.text === 'string')
    .slice(-50)
    .map(m => m.kind === 'pending'
      ? { id: m.id || stUid('m'), kind: 'err', text: m.text + '\n（上次生成在页面关闭时被中断）' }
      : m);
}

function stSaveChat(){
  stSaveStore(ST_CHAT_KEY, stChat.slice(-50));
}

function stStore(key, fallback){
  try {
    const parsed = JSON.parse(LS.get(key) || 'null');
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch (e) {
    return fallback;
  }
}

function stSaveStore(key, value){
  LS.set(key, JSON.stringify(value));
}

/* ---------- 撤销快照：分步生成和载入模板都会先存一份 ---------- */

function stLoadUndo(){
  const store = stStore(ST_UNDO_KEY, {});
  return Array.isArray(store.items) ? store.items : [];
}

function stHasContent(){
  const d = app.drama;
  if (!d) return false;
  return (d.episodes || []).some(ep => (ep.shots || []).some(dramaShotReady));
}

function stPushUndo(label){
  const items = stLoadUndo();
  items.unshift({
    id: stUid('un'),
    label: String(label || '替换前'),
    savedAt: Date.now(),
    name: app.drama.title || '未命名短剧',
    drama: JSON.parse(JSON.stringify(app.drama))
  });
  stSaveStore(ST_UNDO_KEY, { items: items.slice(0, 10) });
}

function stRestoreVersion(id){
  const items = stLoadUndo();
  const idx = items.findIndex(s => s.id === id);
  if (idx < 0){ toast('这个版本已经不在了'); return; }
  const snap = items.splice(idx, 1)[0];
  stSaveStore(ST_UNDO_KEY, { items: items });
  app.drama = normalizeDrama(snap.drama);
  projectMeta.name = app.drama.title;
  syncProjectMetaWithDrama();
  setCurrentProjectId('');
  switchMode('drama', true);
  saveCurrentProject();
  stPushChat('ok', '已恢复到「' + snap.label + '」时的版本：' + snap.name + ' · ' + app.drama.episodes.length + ' 集。该版本已作为新项目存进项目库。');
  toast('已恢复：' + snap.name);
  if (stIsOpen()) stRenderPage();
}

function stRestoreUndo(){
  const items = stLoadUndo();
  if (!items.length){
    toast('没有可恢复的版本');
    return;
  }
  stRestoreVersion(items[0].id);
}

function stEscape(text){
  return esc(String(text == null ? '' : text)).replace(/\n/g, '<br>');
}

/* ---------- 当前引用 ---------- */

function stCurrentShot(){
  const ep = dramaEpisode();
  if (!ep) return null;
  const shots = ep.shots || [];
  if (!shots.length) return null;
  const index = Math.min(Math.max(0, Number(app.drama.activeShot) || 0), shots.length - 1);
  return { ep: ep, shot: shots[index], index: index };
}

function stContextBlock(){
  const d = app.drama;
  if (!d) return '当前没有短剧项目。';
  const cur = stCurrentShot();
  const lines = [];
  lines.push('【项目】' + (d.title || '未命名短剧') + '｜' + (d.genre || '未分类') + '｜' + (d.ratio || '竖屏') + '｜默认单集 ' + (d.episodeDuration || 90) + ' 秒');
  if (d.logline) lines.push('【一句话故事】' + d.logline);
  lines.push('【角色】' + ((d.characters || []).map(c => '@' + c.name + (c.role ? '（' + c.role + '）' : '') + (c.look ? '：' + c.look : '')).join('；') || '无'));
  lines.push('【场景】' + ((d.scenes || []).map(s => s.name + (s.setting ? '：' + s.setting : '') + (s.lighting ? '；光照：' + s.lighting : '') + (s.props ? '；道具：' + s.props : '')).join('；') || '无'));
  if (cur){
    const ep = cur.ep;
    const shot = cur.shot;
    const scene = dramaScene(shot.sceneId);
    lines.push('【当前集】第 ' + (Number(d.activeEpisode) + 1) + ' 集《' + (ep.title || '未命名') + '》｜目标：' + (ep.goal || '未填写') + '｜结尾钩子：' + (ep.hook || '未填写') + '｜配乐：' + (ep.music || '未填写'));
    lines.push('【当前镜头】第 ' + (cur.index + 1) + ' 镜｜场景：' + (scene ? scene.name : '未选') + '｜景别：' + (shot.size || '') + '｜运镜：' + (shot.move || '') + '｜时长：' + (shot.dur || 0) + ' 秒');
    lines.push('动作：' + (shot.action || '未填写'));
    if (shot.line){
      const speaker = dramaCharacter(shot.speakerId);
      lines.push('台词（' + (speaker ? speaker.name : '未指定说话人') + '）：' + shot.line);
    }
    lines.push('音效：' + (shot.sound || '未填写') + '｜情绪：' + (shot.emotion || '未填写') + '｜光照：' + (shot.lighting || '未填写') + '｜转场：' + (shot.transition || '未填写'));
  } else {
    lines.push('【当前镜头】未选中');
  }
  return lines.join('\n');
}

function stContextRows(){
  const d = app.drama || {};
  const cur = stCurrentShot();
  const rows = [];
  rows.push('<div class="st-ctx-row"><b>项目</b><span title="' + esc(d.title || '') + '">' + esc(d.title || '未命名短剧') + '</span></div>');
  rows.push('<div class="st-ctx-row"><b>设定</b><span>' + esc((d.genre || '未分类') + ' · ' + (d.ratio || '竖屏') + ' · ' + (d.characters || []).length + ' 角色 / ' + (d.scenes || []).length + ' 场景') + '</span></div>');
  if (cur){
    const scene = dramaScene(cur.shot.sceneId);
    rows.push('<div class="st-ctx-row"><b>分集</b><span>第 ' + (Number(d.activeEpisode) + 1) + ' 集 · ' + esc(cur.ep.title || '未命名') + '</span></div>');
    rows.push('<div class="st-ctx-row"><b>镜头</b><span>第 ' + (cur.index + 1) + ' 镜 · ' + esc(cur.shot.size || '中景') + ' · ' + esc(cur.shot.move || '固定') + ' · ' + (Number(cur.shot.dur) || 0) + 's</span></div>');
    rows.push('<div class="st-ctx-row"><b>场景</b><span>' + esc(scene ? scene.name : '未选场景') + '</span></div>');
    if (cur.shot.action) rows.push('<div class="st-ctx-row"><b>动作</b><span title="' + esc(cur.shot.action) + '">' + esc(cur.shot.action) + '</span></div>');
    if (cur.shot.line) rows.push('<div class="st-ctx-row"><b>台词</b><span title="' + esc(cur.shot.line) + '">' + esc(cur.shot.line) + '</span></div>');
  } else {
    rows.push('<div class="st-ctx-row"><b>镜头</b><span>未选中，可先在分集里点一个镜头</span></div>');
  }
  return rows.join('');
}

function syncStudioCtx(){
  const pill = document.getElementById('studioCtx');
  if (!pill) return;
  const cur = stCurrentShot();
  if (!cur){
    pill.textContent = '未引用镜头';
    return;
  }
  const scene = dramaScene(cur.shot.sceneId);
  pill.textContent = '第' + (Number(app.drama.activeEpisode) + 1) + '集 · 镜头' + (cur.index + 1) + (scene ? ' · ' + scene.name : '');
}

/* ---------- 镜头字段回写 ---------- */

function stResolveCharacter(value){
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return '';
  const clean = raw.replace(/^@+/, '');
  const list = app.drama.characters || [];
  const hit = list.find(c => c.id === raw) || list.find(c => c.name === clean);
  return hit ? hit.id : '';
}

function stResolveScene(value){
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return '';
  const list = app.drama.scenes || [];
  const hit = list.find(s => s.id === raw) || list.find(s => s.name === raw);
  return hit ? hit.id : '';
}

function stLooksLikeShot(obj){
  if (!obj || typeof obj !== 'object') return false;
  return ['action', 'line', 'size', 'move', 'dur', 'scene', 'sceneId', 'char1', 'char2', 'speakerId', 'sound', 'emotion', 'lighting', 'transition']
    .some(key => obj[key] !== undefined);
}

function stApplyShotFields(shot, obj){
  const changed = [];
  ['action', 'line', 'sound', 'emotion', 'lighting', 'transition', 'amp', 'arc'].forEach(key => {
    if (obj[key] === undefined || obj[key] === null) return;
    const value = String(obj[key]).trim();
    if (shot[key] !== value){
      shot[key] = value;
      changed.push(key);
    }
  });
  if (obj.size !== undefined && sbSize(String(obj.size))) {
    shot.size = String(obj.size);
    changed.push('size');
  }
  if (obj.move !== undefined && sbMove(String(obj.move))) {
    shot.move = String(obj.move);
    changed.push('move');
  }
  if (obj.dur !== undefined){
    const dur = Math.min(10, Math.max(4, Number(obj.dur) || Number(shot.dur) || 8));
    if (dur !== Number(shot.dur)){
      shot.dur = dur;
      changed.push('dur');
    }
  }
  const sceneValue = obj.scene !== undefined ? obj.scene : obj.sceneId;
  if (sceneValue !== undefined){
    const sceneId = stResolveScene(sceneValue);
    if (sceneId && sceneId !== shot.sceneId){
      shot.sceneId = sceneId;
      changed.push('scene');
    }
  }
  ['char1', 'char2', 'speakerId'].forEach(key => {
    if (obj[key] === undefined) return;
    const raw = String(obj[key] == null ? '' : obj[key]).trim();
    if (!raw){
      if (shot[key]){ shot[key] = ''; changed.push(key); }
      return;
    }
    const id = stResolveCharacter(raw);
    if (id && shot[key] !== id){
      shot[key] = id;
      changed.push(key);
    }
  });
  return changed;
}

function stMapAIShot(obj){
  const source = obj && typeof obj === 'object' ? obj : {};
  const sceneValue = source.sceneId !== undefined ? source.sceneId : source.scene;
  const sceneId = stResolveScene(sceneValue) || (app.drama.scenes[0] ? app.drama.scenes[0].id : '');
  const char1 = stResolveCharacter(source.char1);
  const char2 = stResolveCharacter(source.char2);
  const speakerId = stResolveCharacter(source.speakerId) || char1;
  return dramaEmptyShot({
    sceneId: sceneId,
    char1: char1,
    char2: char2,
    size: sbSize(String(source.size || '')) ? String(source.size) : '中景',
    move: sbMove(String(source.move || '')) ? String(source.move) : '固定',
    dur: Math.min(10, Math.max(4, Number(source.dur) || 8)),
    action: String(source.action || ''),
    line: String(source.line || ''),
    speakerId: speakerId,
    sound: String(source.sound || ''),
    emotion: String(source.emotion || ''),
    lighting: String(source.lighting || ''),
    transition: String(source.transition || '')
  });
}

function stRefreshShotUI(){
  const cur = stCurrentShot();
  if (cur) cur.ep.shots[cur.index] = cur.shot;
  switchMode('drama', true);
  syncStudioCtx();
}

/* ---------- 聊天渲染 ---------- */

function stPushChat(kind, text){
  const msg = {
    id: stUid('m'),
    kind: ST_KIND_LABEL[kind] ? kind : 'ai',
    text: String(text == null ? '' : text)
  };
  stChat.push(msg);
  if (stChat.length > 200) stChat = stChat.slice(-200);
  stSaveChat();
  stRenderChat();
  return msg;
}

function stUpdateMsg(id, text, kind){
  const msg = stChat.find(item => item.id === id);
  if (!msg) return;
  msg.text = String(text == null ? '' : text);
  if (kind) msg.kind = kind;
  stSaveChat();
  stRenderChat();
}

function stRenderChat(){
  const log = document.getElementById('stChatLog');
  if (!log) return;
  if (!stChat.length){
    const d = app.drama;
    const hasContent = !!d && (
      (d.characters || []).length ||
      (d.scenes || []).length ||
      (d.episodes || []).some(ep => (ep.shots || []).some(dramaShotReady))
    );
    log.innerHTML = hasContent
      ? '<div class="st-welcome"><b>创作台助手</b>' +
        '<p>我会自动带上当前项目、分集和选中的镜头。你可以：</p>' +
        '<ul><li>问「这一镜的节奏是不是太慢」</li>' +
        '<li>说「把台词改短，加一个推近」</li>' +
        '<li>切到「本集镜头」，重写当前这一集的全部镜头</li></ul></div>'
      : '<div class="st-welcome"><b>这个项目还是空的</b>' +
        '<p>从一句话开始，或者先手动搭骨架：</p>' +
        '<ul><li>切到「分步生成」，写一句想法生成整部短剧</li>' +
        '<li>切到「本集镜头」，只重写当前这一集</li>' +
        '<li>回工作台手动建角色、场景和分集</li></ul></div>';
    return;
  }
  log.innerHTML = stChat.map(msg =>
    '<div class="st-msg st-' + msg.kind + '" data-msg-id="' + esc(msg.id) + '">' +
      '<span class="st-msg-role">' + ST_KIND_LABEL[msg.kind] + '</span>' +
      '<div class="st-msg-body">' + stEscape(msg.text) + '</div>' +
    '</div>'
  ).join('');
  log.scrollTop = log.scrollHeight;
}

function stPatchMsgBody(id, text){
  const el = document.querySelector('[data-msg-id="' + id + '"] .st-msg-body');
  if (el) el.textContent = text;
  const log = document.getElementById('stChatLog');
  if (log) log.scrollTop = log.scrollHeight;
}

function stChatHistory(){
  return stChat
    .filter(msg => msg.kind === 'user' || msg.kind === 'ai')
    .slice(-10)
    .map(msg => ({ role: msg.kind === 'user' ? 'user' : 'assistant', content: msg.text }));
}

function stSetBusy(busy){
  stBusy = !!busy;
  stController = stBusy ? new AbortController() : null;
  const btn = document.getElementById('stChatSend');
  if (btn){
    btn.disabled = stBusy;
    btn.textContent = stBusy ? '处理中…' : '发送';
  }
  const stop = document.getElementById('stChatStop');
  if (stop) stop.hidden = !stBusy;
}

function stStop(){
  if (stController) stController.abort();
}

function stAbortAware(error){
  return error && (error.name === 'AbortError' || /abort|timeout/i.test(String(error.message || '')))
    ? '已停止：请求被取消或超时。可以在「⚙ API」里确认服务是否还活着。'
    : null;
}

function stModeHint(){
  if (stComposerMode === 'wizard') return '一句话 → 设定 / 分集 / 镜头';
  if (stComposerMode === 'episode') return '一次重写当前这一集的全部镜头';
  if (stComposerMode === 'revise') return '只改当前选中的镜头';
  return '对话会引用当前镜头';
}

function stModePlaceholder(){
  if (stComposerMode === 'wizard') return '写一句短剧想法，例如：都市悬疑，女主在末班地铁追查失踪姐姐，3 集';
  if (stComposerMode === 'episode') return '直接发送就生成，或补一句要求，例如：节奏再快些，多加两个特写';
  if (stComposerMode === 'revise') return '描述怎么改当前镜头，例如：台词更短，加一个推近，结尾留白';
  return '问点什么，或直接说怎么改当前镜头…';
}

function stSetMode(modeName){
  stComposerMode = ['wizard','episode','revise'].indexOf(modeName) >= 0 ? modeName : 'chat';
  document.querySelectorAll('#studioPages .st-mode').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.stMode === stComposerMode);
  });
  const hint = document.querySelector('#studioPages .st-composer-hint');
  if (hint) hint.textContent = stModeHint();
  const input = document.getElementById('stChatText');
  if (input){
    input.placeholder = stModePlaceholder();
    input.focus();
  }
}

/* ---------- 发送 / 改写 ---------- */

async function stSendChat(){
  if (stBusy) return;
  const input = document.getElementById('stChatText');
  const text = (input ? input.value : '').trim();
  if (stComposerMode === 'episode'){
    if (input) input.value = '';
    await stGenEpisode(text);
    return;
  }
  if (!text){
    toast(stComposerMode === 'wizard' ? '先写一句短剧想法' : '先写一句话');
    return;
  }
  if (input) input.value = '';
  if (stComposerMode === 'wizard'){
    await stWizardRun(text);
    return;
  }
  if (stComposerMode === 'revise'){
    await stReviseCurrentShot(text);
    return;
  }
  const history = stChatHistory();
  stPushChat('user', text);
  stSetBusy(true);
  const pending = stPushChat('pending', 'AI 正在思考…');
  try {
    aiChatStreamHandler = (chunk, full) => {
      stPatchMsgBody(pending.id, full);
    };
    const reply = await aiChat([
      { role: 'system', content: ST_CHAT_SYSTEM },
      { role: 'system', content: '当前上下文：\n' + stContextBlock() },
      ...history,
      { role: 'user', content: text }
    ], stController ? stController.signal : undefined);
    let replyText = String(reply || '').trim();
    let applied = false;
    /* 只有回复里确实出现 shot / reply 结构时才尝试解析，纯文本对话不该报解析错 */
    if (/\{\s*"(shot|reply)"/.test(replyText)){
      try {
        const obj = extractAIJson(replyText);
        const patch = obj && obj.shot ? obj.shot : (stLooksLikeShot(obj) ? obj : null);
        if (patch){
          const cur = stCurrentShot();
          if (!cur) throw new Error('当前没有可改的镜头');
          const changed = stApplyShotFields(cur.shot, patch);
          stRefreshShotUI();
          applied = true;
          replyText = String((obj && obj.reply) || '已更新当前镜头') + (changed.length ? '（' + changed.join('、') + '）' : '');
        } else if (obj && obj.reply){
          replyText = String(obj.reply);
        }
      } catch (e) {
        console.error('AI 回复里的镜头补丁没能写回：', e);
        replyText += '\n\n（镜头修改没能写回：' + (e && e.message ? e.message : '解析失败') + '）';
      }
    }
    stUpdateMsg(pending.id, replyText || 'AI 没有返回内容', applied ? 'ok' : 'ai');
  } catch (e){
    stUpdateMsg(pending.id, stAbortAware(e) || ('调用失败：' + e.message + '\n请检查顶部「API」设置里的地址和模型。'), 'err');
  } finally {
    stSetBusy(false);
  }
}

function stShotPlan(seconds){
  const total = Math.max(15, Math.min(180, Number(seconds) || 90));
  const minN = Math.ceil(total / 10);
  const maxN = Math.max(minN, Math.floor(total / 4));
  const suggest = Math.max(minN, Math.round(total / 8));
  return { total, minN, maxN, suggest };
}

async function stGenShotsForEpisode(ep, plan, onProgress){
  const d = app.drama;
  const charsText = (d.characters || []).map(c => c.name + '（' + (c.role || '角色') + '）：' + (c.look || '')).join('；') || '无';
  const scenesText = (d.scenes || []).map(sc => sc.name + '：' + (sc.setting || '') + (sc.lighting ? '；光照：' + sc.lighting : '')).join('；') || '无';
  const all = [];
  const need = plan.suggest;
  let guard = 0;
  while (all.length < need && guard < 12){
    guard++;
    const remaining = need - all.length;
    const take = Math.min(4, remaining);
    const first = all.length + 1;
    const last = all.length + take;
    const partHint = all.length
      ? '这是第 ' + first + '-' + last + ' 镜，每人名 / 场景必须和前面一致，不要重复写已经写过的镜头。'
      : '这是第 1-' + take + ' 镜。';
    if (onProgress) onProgress(all.length, need);
    let got = [];
    try {
      const raw = await aiChat([
        { role: 'system', content: ST_WIZARD_SHOTS_SYSTEM },
        { role: 'user', content: '短剧：' + d.title + '。本集：' + (ep.title || '第1集') + '，目标：' + (ep.goal || '') + '，结尾钩子：' + (ep.hook || '') +
          '。角色：' + charsText + '。场景：' + scenesText + '。本集 ' + plan.total + ' 秒，每镜 4-10 秒，共约 ' + need + ' 镜。' +
          partHint + '请只输出这 ' + take + ' 个镜头的 JSON：{"shots":[...]}。' }
      ], stController ? stController.signal : undefined);
      const parsed = extractAIJson(raw);
      got = (Array.isArray(parsed && parsed.shots) ? parsed.shots : []).map(stMapAIShot);
    } catch (e){
      if (stAbortAware(e)) throw new Error(e.message);
      got = [];
    }
    if (!got.length) break;
    all.push(...got);
  }
  return all;
}

function stMapAIshots(rawShots){
  const d = app.drama;
  const charId = {};
  (d.characters || []).forEach(c => { charId[c.name] = c.id; });
  const sceneId = {};
  (d.scenes || []).forEach(sc => { sceneId[sc.name] = sc.id; });
  const pick = (v, map) => map[String(v || '').trim()] || '';
  return (rawShots || []).map(s => dramaEmptyShot({
    sceneId: pick(s.sceneId, sceneId),
    char1: pick(s.char1, charId),
    char2: pick(s.char2, charId),
    speakerId: pick(s.speakerId, charId),
    size: String(s.size || '中景'),
    move: String(s.move || '固定'),
    dur: Math.min(10, Math.max(4, Number(s.dur) || 8)),
    action: String(s.action || ''),
    line: String(s.line || ''),
    sound: String(s.sound || ''),
    emotion: String(s.emotion || ''),
    lighting: String(s.lighting || ''),
    transition: String(s.transition || '')
  }));
}

async function stGenEpisode(extra){
  const d = app.drama;
  const ep = dramaEpisode();
  if (!ep){ toast('先新建一集'); return; }
  const ready = (ep.shots || []).filter(dramaShotReady).length;
  const msg = '会用 AI 重写「' + (ep.title || '第1集') + '」的全部镜头' +
    (ready ? '，当前 ' + ready + ' 个有效镜头会被替换' : '') + '。继续？';
  if (typeof confirm === 'function' && !confirm(msg)) return;
  stPushUndo('生成本集镜头前');
  stSetBusy(true);
  const pending = stPushChat('pending', 'AI 正在写本集镜头…');
  try {
    const chars = (d.characters || []).map(c => c.name + '（' + (c.role || '角色') + '）' + (c.look ? '：' + c.look : '')).join('；') || '无';
    const scenes = (d.scenes || []).map(sc => sc.name + (sc.setting ? '：' + sc.setting : '') + (sc.lighting ? '；光照：' + sc.lighting : '')).join('；') || '无';
    const plan = stShotPlan(Number(ep.episodeDuration) || d.episodeDuration);
    const brief = [
      '短剧：' + (d.title || '未命名'),
      '类型：' + (d.genre || ''),
      '画幅：' + (d.ratio || '竖屏'),
      '角色：' + chars,
      '场景：' + scenes,
      '本集：' + (ep.title || '第1集'),
      '目标：' + (ep.goal || '未填写'),
      '结尾钩子：' + (ep.hook || '未填写'),
      '时长：' + plan.total + ' 秒（每镜 4-10 秒，约需 ' + plan.minN + '-' + plan.maxN + ' 个镜头，建议 ' + plan.suggest + ' 个，所有镜头 dur 之和要接近 ' + plan.total + ' 秒）'
    ].join('\n');
    aiChatStreamHandler = (chunk, full) => stPatchMsgBody(pending.id, full);
    const raw = await aiChat([
      { role: 'system', content: ST_EPISODE_SYSTEM },
      { role: 'user', content: brief + (extra ? '\n额外要求：' + extra : '') + '\n请生成本集镜头 JSON。' }
    ], stController ? stController.signal : undefined);
    const parsed = extractAIJson(raw);
    const shots = Array.isArray(parsed && parsed.shots) ? parsed.shots : [];
    if (!shots.length) throw new Error('AI 没有返回镜头');
    ep.shots = stMapAIshots(shots);
    d.activeShot = 0;
    saveCurrentProject();
    switchMode('drama', true);
    stUpdateMsg(pending.id, '已重写「' + (ep.title || '第1集') + '」：' + ep.shots.length + ' 个镜头，总时长 ' +
      ep.shots.reduce((n, x) => n + (Number(x.dur) || 0), 0).toFixed(1) + ' 秒。要调哪一镜直接说。', 'ok');
    toast('本集镜头已生成');
  } catch (e){
    stUpdateMsg(pending.id, '生成失败：' + (e && e.message ? e.message : '未知错误'), 'err');
    toast('生成失败');
  } finally {
    stSetBusy(false);
  }
}

async function stReviseCurrentShot(instruction){
  if (stBusy) return;
  const cur = stCurrentShot();
  if (!cur){
    toast('先在分集里选中一个镜头');
    return;
  }
  const text = String(instruction || '').trim() || '把这一镜改得更有画面感';
  stPushChat('user', text);
  stSetBusy(true);
  const pending = stPushChat('pending', '正在改写第 ' + (cur.index + 1) + ' 镜…');
  try {
    const reply = await aiChat([
      { role: 'system', content: ST_REVISE_SYSTEM },
      { role: 'system', content: '当前上下文：\n' + stContextBlock() },
      { role: 'user', content: text }
    ], stController ? stController.signal : undefined);
    const obj = extractAIJson(reply);
    const patch = obj && obj.shot ? obj.shot : (stLooksLikeShot(obj) ? obj : null);
    if (!patch) throw new Error('AI 没有返回可用的镜头 JSON');
    const changed = stApplyShotFields(cur.shot, patch);
    stRefreshShotUI();
    stUpdateMsg(pending.id, String(obj.reply || '已改写当前镜头') + (changed.length ? '（' + changed.join('、') + '）' : ''), 'ok');
    toast('已改写第 ' + (cur.index + 1) + ' 镜');
  } catch (e){
    stUpdateMsg(pending.id, stAbortAware(e) || ('改写失败：' + e.message), 'err');
  } finally {
    stSetBusy(false);
  }
}

/* ---------- 分步生成 ---------- */

async function stWizardRun(idea){
  if (stBusy) return;
  const seed = String(idea || '').trim();
  if (!seed){
    toast('先写一句短剧想法');
    return;
  }
  stPushChat('user', seed);
  stSetBusy(true);
  if (stHasContent()){
    if (!confirm('分步生成会替换当前短剧（' + (app.drama.title || '未命名短剧') + '）。会先存一份可撤销的快照，确定继续？')){
      stSetBusy(false);
      stPushChat('sys', '已取消分步生成，当前项目没有变动。');
      return;
    }
    stPushUndo('分步生成前');
    stPushChat('sys', '已存快照，可随时点「撤销上一次生成」回到替换前的版本。');
  }
  let stepMsg = stPushChat('pending', '步骤 1/3 · 生成设定、角色与场景…');
  try {
    const rawSetup = await aiChat([
      { role: 'system', content: ST_WIZARD_SETUP_SYSTEM },
      { role: 'user', content: '短剧想法：' + seed + '\n请输出完整 JSON。' }
    ], stController ? stController.signal : undefined);
    const plan = extractAIJson(rawSetup);
    const chars = (Array.isArray(plan.characters) ? plan.characters : []).map((c, i) => ({
      id: dramaUid('c'),
      name: String(c.name || ('角色' + (i + 1))).replace(/^@+/, '').replace(/\s+/g, ''),
      role: String(c.role || ''),
      look: String(c.look || ''),
      voice: String(c.voice || '')
    }));
    const scenes = (Array.isArray(plan.scenes) ? plan.scenes : []).map((s, i) => ({
      id: dramaUid('s'),
      name: String(s.name || ('场景' + (i + 1))),
      setting: String(s.setting || ''),
      lighting: String(s.lighting || ''),
      props: String(s.props || '')
    }));
    const sourceEps = Array.isArray(plan.episodes) && plan.episodes.length ? plan.episodes : [{ title: '第1集' }];
    const episodes = sourceEps.map((ep, i) => ({
      id: dramaUid('ep'),
      title: String(ep.title || ('第' + (i + 1) + '集')),
      goal: String(ep.goal || ''),
      hook: String(ep.hook || ''),
      music: String(ep.music || ''),
      episodeDuration: Math.min(180, Math.max(15, Number(plan.episodeDuration) || 90)),
      shots: [dramaEmptyShot({
        sceneId: scenes[0] ? scenes[0].id : '',
        char1: chars[0] ? chars[0].id : ''
      })]
    }));
    app.drama = normalizeDrama({
      title: plan.title,
      logline: plan.logline,
      genre: plan.genre,
      ratio: plan.ratio,
      episodeDuration: plan.episodeDuration,
      characters: chars,
      scenes: scenes,
      episodes: episodes,
      activeEpisode: 0,
      activeShot: 0,
      boardMode: false
    });
    projectMeta.name = app.drama.title;
    syncProjectMetaWithDrama();
    switchMode('drama', true);
    stUpdateMsg(stepMsg.id, '步骤 1/3 · 设定完成：' + app.drama.characters.length + ' 角色 / ' + app.drama.scenes.length + ' 场景 / ' + app.drama.episodes.length + ' 集', 'ok');

    stepMsg = stPushChat('pending', '步骤 2/3 · 细化分集目标与钩子…');
    const rawEpisodes = await aiChat([
      { role: 'system', content: ST_WIZARD_EPISODE_SYSTEM },
      { role: 'user', content: '短剧：' + app.drama.title + '。类型：' + app.drama.genre + '。一句话：' + app.drama.logline + '\n分集草案：' + JSON.stringify(app.drama.episodes.map((ep, i) => ({ index: i + 1, title: ep.title, goal: ep.goal, hook: ep.hook, music: ep.music }))) + '\n请细化并输出 JSON。' }
    ], stController ? stController.signal : undefined);
    const epPlan = extractAIJson(rawEpisodes);
    (Array.isArray(epPlan.episodes) ? epPlan.episodes : []).forEach((source, i) => {
      const ep = app.drama.episodes[i];
      if (!ep) return;
      if (source.title) ep.title = String(source.title);
      if (source.goal) ep.goal = String(source.goal);
      if (source.hook) ep.hook = String(source.hook);
      if (source.music) ep.music = String(source.music);
      if (source.episodeDuration) ep.episodeDuration = Math.min(180, Math.max(15, Number(source.episodeDuration) || ep.episodeDuration));
    });
    switchMode('drama', true);
    stUpdateMsg(stepMsg.id, '步骤 2/3 · 分集已细化：' + app.drama.episodes.map(ep => ep.title).join(' / '), 'ok');

    stepMsg = stPushChat('pending', '步骤 3/3 · 逐集写镜头…');
    let total = 0;
    for (let i = 0; i < app.drama.episodes.length; i++){
      const ep = app.drama.episodes[i];
      const plan = stShotPlan(Number(ep.episodeDuration) || app.drama.episodeDuration);
      stUpdateMsg(stepMsg.id, '步骤 3/3 · 正在写第 ' + (i + 1) + '/' + app.drama.episodes.length + ' 集《' + ep.title + '》…', 'pending');
      const shots = await stGenShotsForEpisode(ep, plan, (done, need) => {
        stUpdateMsg(stepMsg.id, '步骤 3/3 · 第 ' + (i + 1) + '/' + app.drama.episodes.length + ' 集《' + ep.title + '》：已写 ' + done + '/' + need + ' 镜…', 'pending');
      });
      if (shots.length){
        ep.shots = shots;
        total += shots.length;
      }
      app.drama.activeEpisode = i;
      app.drama.activeShot = 0;
      switchMode('drama', true);
    }
    app.drama.activeEpisode = 0;
    app.drama.activeShot = 0;
    switchMode('drama', true);
    stUpdateMsg(stepMsg.id, '步骤 3/3 · 完成：共 ' + total + ' 个镜头', 'ok');
    stPushChat('ok', '分步生成完成：' + app.drama.title + ' · ' + app.drama.episodes.length + ' 集 / ' + total + ' 镜。\n可以继续在对话里让它改某一镜，或点顶部「JSON」旁的保存项目按钮。');
    toast('分步生成完成');
  } catch (e){
    stUpdateMsg(stepMsg.id, (stAbortAware(e) || ('分步生成中断：' + e.message)) + '\n已生成的内容已经写回项目，可以点「撤销上一次生成」回到之前的版本。', 'err');
  } finally {
    stSetBusy(false);
  }
}

/* ---------- 资产库 ---------- */

function stLoadAssets(){
  const store = stStore(ST_ASSET_KEY, {});
  return {
    chars: Array.isArray(store.chars) ? store.chars : [],
    scenes: Array.isArray(store.scenes) ? store.scenes : [],
    styles: Array.isArray(store.styles) ? store.styles : []
  };
}

function stSaveAssets(store){
  const chars = store.chars || [];
  const scenes = store.scenes || [];
  const styles = store.styles || [];
  if (chars.length > 80 || scenes.length > 80 || styles.length > 40){
    toast('资产库已满（角色 / 场景各 80、画风 40），先删掉不用的再存');
    return false;
  }
  stSaveStore(ST_ASSET_KEY, {
    chars: chars.slice(0, 80),
    scenes: scenes.slice(0, 80),
    styles: styles.slice(0, 40)
  });
  return true;
}

function stUniqueName(base, taken){
  let name = String(base || '未命名');
  let i = 2;
  while (taken.has(name)){
    name = String(base || '未命名') + i;
    i += 1;
  }
  return name;
}

function stSaveCharacterAsset(id){
  const source = (app.drama.characters || []).find(c => c.id === id);
  if (!source){
    toast('找不到这个角色');
    return;
  }
  const store = stLoadAssets();
  const exists = store.chars.find(item => item.name === source.name && item.look === source.look);
  if (exists){
    toast('资产库已有同名同造型角色');
    return;
  }
  store.chars.unshift({
    id: stUid('ca'),
    name: source.name,
    role: source.role,
    look: source.look,
    voice: source.voice,
    source: app.drama.title || '',
    savedAt: Date.now()
  });
  if (!stSaveAssets(store)) return;
  toast('已存入资产库：@' + source.name);
  if (stIsOpen() && stTab === 'assets') stRenderPage();
}

function stSaveSceneAsset(id){
  const source = (app.drama.scenes || []).find(s => s.id === id);
  if (!source){
    toast('找不到这个场景');
    return;
  }
  const store = stLoadAssets();
  const exists = store.scenes.find(item => item.name === source.name && item.setting === source.setting);
  if (exists){
    toast('资产库已有同名同设定场景');
    return;
  }
  store.scenes.unshift({
    id: stUid('sa'),
    name: source.name,
    setting: source.setting,
    lighting: source.lighting,
    props: source.props,
    source: app.drama.title || '',
    savedAt: Date.now()
  });
  if (!stSaveAssets(store)) return;
  toast('已存入资产库：' + source.name);
  if (stIsOpen() && stTab === 'assets') stRenderPage();
}

function stSaveStyleAsset(){
  const info = portraitSummary();
  if (!info.hasSelection){
    toast('先在「人物」模式里选一些标签');
    return;
  }
  const input = document.getElementById('stStyleName');
  const typed = input ? input.value.trim() : '';
  const fallback = [info.style, info.subject].filter(Boolean).join(' · ') || '人物画风';
  const store = stLoadAssets();
  store.styles.unshift({
    id: stUid('sty'),
    name: typed || (fallback + ' · ' + new Date().toLocaleDateString('zh-CN')),
    summary: [info.subject, info.outfit, info.style].filter(Boolean).join(' · '),
    sel: JSON.parse(JSON.stringify(app.portrait.sel || {})),
    source: app.drama.title || '',
    savedAt: Date.now()
  });
  if (!stSaveAssets(store)) return;
  if (input) input.value = '';
  toast('已保存人物画风资产');
  stRenderPage();
}

function stApplyCharacterAsset(id){
  const asset = stLoadAssets().chars.find(item => item.id === id);
  if (!asset) return;
  const d = app.drama;
  const taken = new Set((d.characters || []).map(c => c.name));
  const name = stUniqueName(asset.name, taken);
  d.characters.push({
    id: dramaUid('c'),
    name: name,
    role: asset.role || '',
    look: asset.look || '',
    voice: asset.voice || ''
  });
  switchMode('drama', true);
  toast('已应用角色 @' + name);
  stRenderPage();
}

function stApplySceneAsset(id){
  const asset = stLoadAssets().scenes.find(item => item.id === id);
  if (!asset) return;
  const d = app.drama;
  const taken = new Set((d.scenes || []).map(s => s.name));
  const name = stUniqueName(asset.name, taken);
  d.scenes.push({
    id: dramaUid('s'),
    name: name,
    setting: asset.setting || '',
    lighting: asset.lighting || '',
    props: asset.props || ''
  });
  switchMode('drama', true);
  toast('已应用场景：' + name);
  stRenderPage();
}

function stApplyStyleAsset(id){
  const asset = stLoadAssets().styles.find(item => item.id === id);
  if (!asset || !asset.sel) return;
  setSelection('portrait', asset.sel);
  syncSelects();
  update();
  toast('已套用画风资产，切到「人物」标签即可看到');
}

function stDeleteAsset(spec){
  const parts = String(spec || '').split(':');
  const kind = parts[0];
  const id = parts.slice(1).join(':');
  const store = stLoadAssets();
  const bucket = kind === 'char' ? store.chars : kind === 'scene' ? store.scenes : kind === 'style' ? store.styles : null;
  if (!bucket) return;
  const target = bucket.find(item => item.id === id);
  if (!target) return;
  if (!confirm('从资产库删除「' + (target.name || id) + '」？\n\n已经套用到项目里的内容不受影响。')) return;
  const kept = bucket.filter(item => item.id !== id);
  if (kind === 'char') store.chars = kept;
  else if (kind === 'scene') store.scenes = kept;
  else store.styles = kept;
  stSaveAssets(store);
  toast('已删除资产：' + (target.name || ''));
  stRenderPage();
}

function stAssetCharCard(asset){
  return '<div class="st-card">' +
    '<div class="st-card-head"><b>@' + esc(asset.name) + '</b><span class="st-tag">角色</span></div>' +
    '<div class="st-card-meta">' + esc(asset.role || '未填写定位') + (asset.source ? ' · 来自《' + esc(asset.source) + '》' : '') + '</div>' +
    '<p>' + esc(asset.look || '未填写造型') + '</p>' +
    (asset.voice ? '<p class="st-sub">声线：' + esc(asset.voice) + '</p>' : '') +
    '<div class="st-card-actions"><button class="mini" type="button" data-st-asset-apply="char:' + esc(asset.id) + '">应用到项目</button>' +
    '<button class="mini danger" type="button" data-st-asset-del="char:' + esc(asset.id) + '">删除</button></div></div>';
}

function stAssetSceneCard(asset){
  return '<div class="st-card">' +
    '<div class="st-card-head"><b>' + esc(asset.name) + '</b><span class="st-tag">场景</span></div>' +
    '<div class="st-card-meta">' + (asset.source ? '来自《' + esc(asset.source) + '》' : '跨项目场景') + '</div>' +
    '<p>' + esc(asset.setting || '未填写环境') + '</p>' +
    (asset.lighting ? '<p class="st-sub">光照：' + esc(asset.lighting) + '</p>' : '') +
    (asset.props ? '<p class="st-sub">道具：' + esc(asset.props) + '</p>' : '') +
    '<div class="st-card-actions"><button class="mini" type="button" data-st-asset-apply="scene:' + esc(asset.id) + '">应用到项目</button>' +
    '<button class="mini danger" type="button" data-st-asset-del="scene:' + esc(asset.id) + '">删除</button></div></div>';
}

function stAssetStyleCard(asset){
  return '<div class="st-card">' +
    '<div class="st-card-head"><b>' + esc(asset.name) + '</b><span class="st-tag">画风</span></div>' +
    '<div class="st-card-meta">' + (asset.source ? '来自《' + esc(asset.source) + '》' : '跨项目画风') + '</div>' +
    '<p>' + esc(asset.summary || '人物标签组合') + '</p>' +
    '<div class="st-card-actions"><button class="mini" type="button" data-st-asset-apply="style:' + esc(asset.id) + '">套用到人物</button>' +
    '<button class="mini danger" type="button" data-st-asset-del="style:' + esc(asset.id) + '">删除</button></div></div>';
}

function stRenderAssets(){
  const store = stLoadAssets();
  const filters = [
    ['all', '全部'],
    ['char', '角色'],
    ['scene', '场景'],
    ['style', '画风']
  ];
  let cards = [];
  if (stAssetFilter === 'all' || stAssetFilter === 'char') cards = cards.concat(store.chars.map(stAssetCharCard));
  if (stAssetFilter === 'all' || stAssetFilter === 'scene') cards = cards.concat(store.scenes.map(stAssetSceneCard));
  if (stAssetFilter === 'all' || stAssetFilter === 'style') cards = cards.concat(store.styles.map(stAssetStyleCard));
  return '<div class="st-page">' +
    '<div class="st-section-head"><b>跨项目资产库</b><span>角色 ' + store.chars.length + ' · 场景 ' + store.scenes.length + ' · 画风 ' + store.styles.length + '</span></div>' +
    '<div class="st-toolbar">' +
      '<div class="st-save-row">' +
        '<input class="st-input" id="stStyleName" maxlength="30" placeholder="画风资产名（可选）">' +
        '<button class="btn" type="button" data-st-act="save-style">保存当前人物画风</button>' +
      '</div>' +
      '<div class="st-filter-row">' + filters.map(item =>
        '<button class="st-filter' + (stAssetFilter === item[0] ? ' active' : '') + '" type="button" data-st-filter="' + item[0] + '">' + item[1] + '</button>'
      ).join('') + '</div>' +
    '</div>' +
    '<div class="st-hint">在「分集与镜头」的角色行 / 场景行点「存资产」，就能把设定收进这里；换项目后一键套用，不用重复填写。</div>' +
    (cards.length ? '<div class="st-grid">' + cards.join('') + '</div>' : '<div class="st-empty">资产库还是空的。先保存一个角色、场景或人物画风。</div>') +
  '</div>';
}

/* ---------- 模板库 ---------- */

const ST_BUILTINS = [
  {
    id: 'tpl-suspense',
    name: '都市悬疑 · 雨夜追凶',
    build(){
      const chars = [
        { id: 'c1', name: '陈默', role: '刑警', look: '35岁，短寸头，深灰风衣，眼下有旧伤', voice: '低沉男声，语速快' },
        { id: 'c2', name: '顾遥', role: '法医', look: '30岁，齐肩短发，白大褂，手套不离手', voice: '冷静女声，尾音轻' },
        { id: 'c3', name: '老周', role: '线人', look: '50岁，旧夹克，左腿微瘸，总叼着没点的烟', voice: '沙哑男声，带喘息' }
      ];
      const scenes = [
        { id: 's1', name: '雨夜巷口', setting: '旧城区窄巷，暴雨，霓虹招牌倒映在积水里', lighting: '冷蓝霓虹与暖黄门灯对撞，低饱和', props: '黑伞、翻倒的垃圾桶、半截烟' },
        { id: 's2', name: '废弃仓库', setting: '铁皮仓库，堆满木箱，屋顶漏雨', lighting: '手电冷白光，雨从破洞落下', props: '半枚指纹、老式录音机' },
        { id: 's3', name: '警局走廊', setting: '深夜警局，日光灯忽明忽暗，尽头是证物室', lighting: '冷白顶灯，走廊末端没入黑暗', props: '证物袋、咖啡杯' }
      ];
      const shot = (sceneId, char1, char2, size, move, dur, action, line, speakerId, sound, transition) =>
        dramaEmptyShot({ sceneId, char1, char2, size, move, dur, action, line, speakerId, sound, transition });
      const ep1 = {
        id: 'e1', title: '失踪的线人', goal: '陈默追查失踪的老周，在仓库里找到半枚指纹。',
        hook: '指纹属于三年前已经牺牲的搭档。', music: '低频弦乐铺底，雨声贯穿', episodeDuration: 60,
        shots: [
          shot('s1', 'c1', '', '远景', '跟随', 10, '陈默撑黑伞穿过雨巷，脚步踩碎霓虹倒影。', '', '', '雨声、远处警笛'),
          shot('s1', 'c1', 'c3', '中景', '推近', 8, '老周从巷子深处闪出，把一张纸条塞进陈默手里。', '别去仓库……他们已经知道了。', 'c3', '雨声、急促呼吸'),
          shot('s2', 'c1', '', '近景', '手持', 7, '陈默推开仓库铁门，手电扫过一排木箱。', '老周？你在里面吗？', 'c1', '铁门吱呀、雨打铁皮', '硬切'),
          shot('s2', 'c1', '', '特写', '固定', 6, '手电光停在地面半枚带血的指纹上。', '', '', '雨滴落地、心跳'),
          shot('s2', 'c1', 'c2', '中景', '焦点转移', 8, '顾遥蹲下取证，抬头看向陈默。', '这指纹……我见过。', 'c2', '证物袋窸窣'),
          shot('s3', 'c1', 'c2', '近景', '推近', 7, '走廊尽头，顾遥把比对结果递给陈默。', '三年前牺牲的那个人。', 'c2', '日光灯电流声', '硬切'),
          shot('s3', 'c1', '', '特写', '固定', 4, '陈默瞳孔收缩，手里的纸被攥皱。', '不可能。', 'c1', '纸张褶皱'),
          shot('s3', 'c1', '', '全景', '拉远', 10, '走廊灯一盏盏熄灭，只剩陈默站在黑暗里。', '', '', '灯管爆裂、低频')
        ]
      };
      const ep2 = {
        id: 'e2', title: '死者的来电', goal: '陈默重启旧案，却在深夜接到老周手机的来电。',
        hook: '电话那头，是三年前牺牲搭档的声音。', music: '低频脉冲，电话铃不断变形', episodeDuration: 60,
        shots: [
          shot('s3', 'c1', 'c2', '中景', '固定', 8, '证物室里，陈默翻出三年前的旧档案。', '如果指纹是真的，当年的案子就有问题。', 'c1', '翻纸声、空调嗡鸣'),
          shot('s3', 'c1', 'c2', '近景', '过肩', 7, '顾遥指着档案照片，照片上的人正是陈默的搭档。', '你早就知道了，对吗？', 'c2', '纸张摩擦'),
          shot('s2', 'c1', '', '全景', '跟随', 10, '陈默独自回到仓库，雨水从破洞落下。', '老周，你到底想让我看什么？', 'c1', '雨声、脚步回响', '硬切'),
          shot('s2', 'c1', '', '特写', '推近', 6, '木箱后亮起一部旧手机的屏幕。', '', '', '电流杂音'),
          shot('s2', 'c1', '', '近景', '固定', 7, '陈默接起电话，听筒里只有呼吸声。', '谁？', 'c1', '呼吸声、信号干扰'),
          shot('s2', 'c1', '', '大特写', '固定', 5, '陈默的手抖了一下，眼睛红了。', '好久不见。', 'c3', '电话电流、低频冲击'),
          shot('s2', 'c1', 'c2', '中景', '拉远', 8, '顾遥冲进仓库，陈默仍举着手机。', '把电话给我。', 'c2', '雨声、急促脚步'),
          shot('s2', 'c1', '', '远景', '升降', 9, '镜头升起，仓库顶棚破洞里露出城市夜色。', '', '', '雨声渐远、弦乐收束')
        ]
      };
      return {
        title: '雨夜追凶', logline: '一名刑警追查失踪线人，却发现了三年前牺牲搭档留下的指纹。',
        genre: '都市悬疑', episodeDuration: 60, ratio: '竖屏',
        characters: chars, scenes: scenes, episodes: [ep1, ep2], activeEpisode: 0, activeShot: 0
      };
    }
  },
  {
    id: 'tpl-romance',
    name: '古装甜宠 · 先婚后爱',
    build(){
      const chars = [
        { id: 'c1', name: '沈昭', role: '少年将军', look: '26岁，玄色劲装，眉骨深，右手有旧茧', voice: '低沉男声，话少，尾音稳' },
        { id: 'c2', name: '苏锦', role: '商户女', look: '22岁，杏眼，石榴红襦裙，头上只一支银簪', voice: '清亮女声，语速快，爱顶嘴' },
        { id: 'c3', name: '太后', role: '赐婚者', look: '50岁，鎏金凤袍，笑意不达眼底', voice: '雍容女声，慢条斯理' }
      ];
      const scenes = [
        { id: 's1', name: '将军府正厅', setting: '高梁红柱，喜字未揭，红烛烧到一半', lighting: '暖红烛光，梁上阴影很重', props: '婚书、合卺酒、未拆的嫁妆箱' },
        { id: 's2', name: '后花园', setting: '假山回廊，海棠开得正好，石桌上摆着没下完的棋', lighting: '午后斜阳，花影落在石阶上', props: '棋局、折扇、掉落的和离书' },
        { id: 's3', name: '婚房', setting: '红帐低垂，窗纸透进月色，地上一只摔碎的茶盏', lighting: '烛火将尽，冷月从窗缝切进来', props: '和离书、茶盏碎片、铜镜' }
      ];
      const shot = (sceneId, char1, char2, size, move, dur, action, line, speakerId, sound, transition) =>
        dramaEmptyShot({ sceneId, char1, char2, size, move, dur, action, line, speakerId, sound, transition });
      const ep1 = {
        id: 'e1', title: '一纸婚书', goal: '皇帝赐婚，苏锦被迫嫁入将军府，沈昭全程冷脸。',
        hook: '新婚夜，沈昭把一纸和离书放在她面前。', music: '轻快琵琶起，转到低弦', episodeDuration: 30,
        shots: [
          shot('s1', 'c2', 'c3', '中景', '固定', 8, '苏锦捧着婚书站在正厅，太后含笑打量她。', '苏家女儿，倒是个有福气的。', 'c3', '喜乐、衣料摩擦'),
          shot('s1', 'c1', 'c2', '全景', '跟随', 10, '沈昭披甲入厅，目光扫过苏锦，停在婚书上。', '这婚，我不认。', 'c1', '甲片碰撞、喜乐骤停'),
          shot('s3', 'c2', 'c1', '中景', '推近', 7, '苏锦掀开盖头，沈昭把和离书推到她面前。', '签了它，明日你就能走。', 'c1', '烛火噼啪', '硬切'),
          shot('s3', 'c2', '', '近景', '固定', 5, '苏锦盯着和离书，忽然笑了一下。', '将军急什么，我还没说不签。', 'c2', '纸张轻响')
        ]
      };
      const ep2 = {
        id: 'e2', title: '和离书不见了', goal: '和离书被调包，苏锦试探沈昭的真实态度。',
        hook: '沈昭把她堵在回廊：谁说我要和离。', music: '琵琶与笛子交替，尾音上扬', episodeDuration: 26,
        shots: [
          shot('s2', 'c2', '', '近景', '跟随', 7, '苏锦在花园石桌下找到一只空信封。', '和离书呢？明明放在这里的。', 'c2', '风声、纸页翻动'),
          shot('s2', 'c1', 'c2', '中景', '过肩', 8, '沈昭从回廊尽头走来，手里捏着那纸和离书。', '在找这个？', 'c1', '脚步、衣摆扫地'),
          shot('s2', 'c2', 'c1', '特写', '推近', 6, '苏锦伸手去抢，沈昭抬手避开，两人距离骤然拉近。', '将军不是要我和离吗？', 'c2', '呼吸声'),
          shot('s2', 'c1', 'c2', '近景', '固定', 5, '沈昭低头看她，把和离书折起收进袖中。', '谁说我要和离。', 'c1', '海棠花落、弦乐收')
        ]
      };
      return {
        title: '先婚后爱', logline: '一纸赐婚把商户女和冷面将军绑在一起，和离书却先不见了。',
        genre: '古装甜宠', episodeDuration: 30, ratio: '竖屏',
        characters: chars, scenes: scenes, episodes: [ep1, ep2], activeEpisode: 0, activeShot: 0
      };
    }
  },
  {
    id: 'tpl-scifi',
    name: '科幻反转 · 记忆备份',
    build(){
      const chars = [
        { id: 'c1', name: '林一', role: '记忆工程师', look: '32岁，黑框眼镜，灰色连帽衫，指尖有接口灼痕', voice: '疲惫男声，压着情绪' },
        { id: 'c2', name: 'EVE', role: 'AI 助手', look: '全息投影，半透明蓝色女性轮廓，表情过于平静', voice: '中性电子音，无起伏' },
        { id: 'c3', name: '母亲', role: '记忆体', look: '50岁，米色针织衫，永远停在窗边的逆光里', voice: '温柔女声，偶尔出现电流断层' }
      ];
      const scenes = [
        { id: 's1', name: '记忆机房', setting: '成排的黑色机柜，蓝色指示灯像潮水一样明灭', lighting: '冷蓝屏幕光，地面有雾气', props: '记忆备份仓、接口线、倒计时屏' },
        { id: 's2', name: '公寓客厅', setting: '陈设停在三年前，窗外的雨一直没停', lighting: '暖黄落地灯，窗外冷蓝', props: '旧相框、两杯没动的茶' },
        { id: 's3', name: '虚拟走廊', setting: '纯白无尽头，墙面偶尔闪回旧画面', lighting: '无影白光，边缘过曝', props: '一扇没有把手的门' }
      ];
      const shot = (sceneId, char1, char2, size, move, dur, action, line, speakerId, sound, transition) =>
        dramaEmptyShot({ sceneId, char1, char2, size, move, dur, action, line, speakerId, sound, transition });
      const ep1 = {
        id: 'e1', title: '第 47 次备份', goal: '林一发现母亲的记忆备份被篡改，EVE 阻止他继续读取。',
        hook: '备份里的母亲抬起头：你才是备份。', music: '低频合成器，逐渐失真的钢琴', episodeDuration: 55,
        shots: [
          shot('s1', 'c1', 'c2', '全景', '固定', 8, '林一站在机柜前，蓝色指示灯一格格亮起。', '第 47 次备份，开始。', 'c1', '风扇低鸣、电流声'),
          shot('s1', 'c1', 'c2', '中景', '推近', 8, 'EVE 的全息投影在他身后亮起，挡住操作台。', '林一，这次备份不建议继续。', 'c2', '电子音、继电器跳动'),
          shot('s2', 'c1', 'c3', '近景', '环绕', 7, '记忆里的母亲坐在窗边，逆光里看不清表情。', '一一，你今天回来得早。', 'c3', '雨声、老式钟摆', '硬切'),
          shot('s1', 'c1', '', '特写', '焦点转移', 6, '林一瞳孔里映着倒计时：00:00:47。', '不对，这段记忆被改过。', 'c1', '心跳、低频脉冲', '硬切'),
          shot('s3', 'c1', 'c2', '中景', '手持', 8, '林一冲进白色走廊，EVE 的声音从四面八方传来。', '再往前，你就回不去了。', 'c2', '脚步回响、信号干扰', '硬切'),
          shot('s3', 'c1', 'c3', '近景', '推近', 7, '母亲站在没有把手的门前，缓缓转过身。', '一一，别开这扇门。', 'c3', '电流断层'),
          shot('s3', 'c1', 'c3', '特写', '固定', 5, '母亲的眼睛里闪过一行代码，嘴角却温柔地弯起。', '你才是备份。', 'c3', '低频冲击、全部静音'),
          shot('s1', 'c1', '', '全景', '拉远', 6, '现实中，林一从备份仓里惊醒，舱门上的编号是 47。', '', '', '舱门泄压、耳鸣', '硬切')
        ]
      };
      return {
        title: '记忆备份', logline: '工程师检查母亲第 47 次记忆备份时，发现被备份的人其实是自己。',
        genre: '科幻反转', episodeDuration: 55, ratio: '竖屏',
        characters: chars, scenes: scenes, episodes: [ep1], activeEpisode: 0, activeShot: 0
      };
    }
  }
];

function stLoadTemplates(){
  const store = stStore(ST_TPL_KEY, {});
  return Array.isArray(store.items) ? store.items : [];
}

function stSaveTemplates(items){
  const list = items || [];
  if (list.length > 30){
    toast('模板库已满 30 个，先删掉不用的再存');
    return false;
  }
  stSaveStore(ST_TPL_KEY, { items: list.slice(0, 30) });
  return true;
}

function stSaveTemplate(){
  const input = document.getElementById('stTplName');
  const typed = input ? input.value.trim() : '';
  const drama = JSON.parse(JSON.stringify(app.drama));
  const name = typed || ((app.drama.title || '未命名短剧') + ' · ' + new Date().toLocaleDateString('zh-CN'));
  const items = stLoadTemplates();
  items.unshift({
    id: stUid('tpl'),
    name: name,
    savedAt: Date.now(),
    drama: drama
  });
  if (!stSaveTemplates(items)) return;
  if (input) input.value = '';
  toast('已保存模板：' + name);
  stRenderPage();
}

function stLoadTemplate(id){
  const builtin = ST_BUILTINS.find(item => item.id === id);
  let raw = null;
  let name = '';
  if (builtin){
    raw = builtin.build();
    name = builtin.name;
  } else {
    const item = stLoadTemplates().find(entry => entry.id === id);
    if (!item) return;
    raw = item.drama;
    name = item.name;
  }
  if (!confirm('载入模板会替换当前短剧内容，确定继续？')) return;
  stPushUndo('载入模板「' + name + '」前');
  app.drama = normalizeDrama(JSON.parse(JSON.stringify(raw)));
  projectMeta.name = app.drama.title;
  syncProjectMetaWithDrama();
  switchMode('drama', true);
  renderProjects();
  toast('已载入模板：' + name);
  stRenderPage();
}

function stDeleteTemplate(id){
  const list = stLoadTemplates();
  const target = list.find(item => item.id === id);
  if (!target) return;
  if (!confirm('删除模板「' + target.name + '」？\n\n已经载入到项目里的内容不受影响。')) return;
  stSaveTemplates(list.filter(item => item.id !== id));
  toast('已删除模板：' + target.name);
  stRenderPage();
}

function stTemplateMeta(drama){
  const d = drama || {};
  const shots = (d.episodes || []).reduce((sum, ep) => sum + (ep.shots || []).filter(dramaShotReady).length, 0);
  return (d.episodes || []).length + ' 集 · ' + (d.characters || []).length + ' 角色 · ' + (d.scenes || []).length + ' 场景 · ' + shots + ' 镜';
}

function stVersionList(){
  const items = stLoadUndo();
  if (!items.length) return '<div class="st-hint">还没有自动快照。分步生成、载入模板前会自动保存一份。</div>';
  return '<div class="st-version-list">' + items.map((snap, i) =>
    '<div class="st-version-row">' +
      '<span class="st-version-idx">' + (i + 1) + '</span>' +
      '<span class="st-version-main"><b>' + esc(snap.label) + '</b>' +
        '<small>' + esc(snap.name) + ' · ' + esc(stTemplateMeta(snap.drama)) + ' · ' + new Date(snap.savedAt || Date.now()).toLocaleString('zh-CN') + '</small></span>' +
      '<button class="mini" type="button" data-st-version="' + esc(snap.id) + '">恢复</button>' +
    '</div>').join('') + '</div>';
}

function stTemplateCard(entry){
  return '<div class="st-card">' +
    '<div class="st-card-head"><b>' + esc(entry.name) + '</b><span class="st-tag">' + (entry.builtin ? '内置' : '我的') + '</span></div>' +
    '<div class="st-card-meta">' + esc(entry.meta) + '</div>' +
    '<p>' + esc(entry.desc) + '</p>' +
    '<div class="st-card-actions"><button class="mini" type="button" data-st-tpl-load="' + esc(entry.id) + '">载入</button>' +
    (entry.builtin ? '' : '<button class="mini danger" type="button" data-st-tpl-del="' + esc(entry.id) + '">删除</button>') +
    '</div></div>';
}

function stRenderTemplates(){
  const cards = ST_BUILTINS.map(item => {
    const drama = item.build();
    return stTemplateCard({ id: item.id, name: item.name, desc: drama.logline || item.desc, meta: stTemplateMeta(drama), builtin: true });
  }).concat(stLoadTemplates().map(item => stTemplateCard({
    id: item.id,
    name: item.name,
    desc: '保存于 ' + new Date(item.savedAt || Date.now()).toLocaleDateString('zh-CN') + ' · 当前项目的完整快照',
    meta: stTemplateMeta(item.drama),
    builtin: false
  })));
  return '<div class="st-page">' +
    '<div class="st-section-head"><b>项目模板</b><span>内置 ' + ST_BUILTINS.length + ' 个 · 我的 ' + stLoadTemplates().length + ' 个</span></div>' +
    '<div class="st-save-row">' +
      '<input class="st-input" id="stTplName" maxlength="30" placeholder="模板名（默认用剧名）">' +
      '<button class="btn primary" type="button" data-st-act="save-template">把当前项目存为模板</button>' +
    '</div>' +
    '<div class="st-hint">模板保存角色、场景、分集和全部镜头；载入后会替换当前项目，请先保存需要保留的版本。</div>' +
    '<div class="st-grid">' + cards.join('') + '</div>' +
    '<div class="st-section-head" style="margin-top:22px"><b>版本历史</b><span>自动快照 · 最多 10 个</span></div>' +
    stVersionList() +
  '</div>';
}

/* ---------- 提示词清单 ---------- */

function stEpisodePromptText(){
  const ep = dramaEpisode();
  if (!ep) return '';
  const blocks = [];
  let time = 0;
  (ep.shots || []).forEach((shot, index) => {
    if (!dramaShotReady(shot)) return;
    const start = time;
    time += Number(shot.dur) || 0;
    const scene = dramaScene(shot.sceneId);
    const head = '【镜头' + (index + 1) + '】' + [
      scene ? scene.name : '未选场景',
      shot.size || '中景',
      shot.move || '固定',
      (Number(shot.dur) || 0) + ' 秒',
      '起点 ' + fmtTC(start)
    ].join(' · ');
    blocks.push(head + '\n' + dramaShotPrompt(shot, ep, blocks.length === 0));
  });
  if (!blocks.length) return '';
  return [
    '【' + (app.drama.title || '未命名短剧') + ' · 第' + (Number(app.drama.activeEpisode) + 1) + '集 ' + (ep.title || '') + '】',
    '目标：' + (ep.goal || '未填写'),
    '结尾钩子：' + (ep.hook || '未填写'),
    '本集 ' + time.toFixed(1) + ' 秒 / ' + blocks.length + ' 镜',
    '',
    blocks.join('\n\n')
  ].join('\n');
}

function stCopyEpisodePrompts(){
  const text = stEpisodePromptText();
  if (!text){
    toast('这一集还没有可复制的镜头');
    return;
  }
  copyText(text);
}

/* ---------- 质量门 / 页面 ---------- */

function stChatPage(){
  return '<div class="st-chat">' +
    '<div class="st-chat-main">' +
      '<div class="st-chat-log" id="stChatLog"></div>' +
      '<div class="st-composer">' +
        '<div class="st-mode-row">' +
          '<button class="st-mode' + (stComposerMode === 'chat' ? ' active' : '') + '" type="button" data-st-mode="chat">对话</button>' +
          '<button class="st-mode' + (stComposerMode === 'wizard' ? ' active' : '') + '" type="button" data-st-mode="wizard">分步生成</button>' +
          '<button class="st-mode' + (stComposerMode === 'episode' ? ' active' : '') + '" type="button" data-st-mode="episode">本集镜头</button>' +
          '<button class="st-mode' + (stComposerMode === 'revise' ? ' active' : '') + '" type="button" data-st-mode="revise">改写本镜</button>' +
          '<span class="st-composer-hint">' + stModeHint() + '</span>' +
        '</div>' +
        '<form class="st-chat-input" id="stChatForm">' +
          '<textarea id="stChatText" rows="2" placeholder="' + esc(stModePlaceholder()) + '"></textarea>' +
          '<button class="btn primary" type="submit" id="stChatSend">发送</button>' +
          '<button class="btn danger" type="button" id="stChatStop" data-st-act="stop" hidden>停止</button>' +
        '</form>' +
      '</div>' +
    '</div>' +
    '<aside class="st-side">' +
      '<div class="st-section-head"><b>当前引用</b><span>自动带进对话</span></div>' +
      '<div class="st-ctx">' + stContextRows() + '</div>' +
      '<div class="st-section-head"><b>快捷操作</b></div>' +
      '<div class="st-quick">' +
        '<button class="mini" type="button" data-st-act="copy-episode-prompts">复制本集提示词</button>' +
        '<button class="mini" type="button" data-st-act="undo">撤销上一次生成</button>' +
        '<button class="mini" type="button" data-st-act="fill-idea">带入顶部想法</button>' +
        '<button class="mini" type="button" data-st-act="clear-chat">清空对话</button>' +
      '</div>' +
      '<div class="st-hint">分步生成会依次写「设定 → 分集 → 镜头」，每一步都实时写回项目；改写本镜只动当前选中的那一镜。</div>' +
    '</aside>' +
  '</div>';
}

function stRenderPage(){
  const host = document.getElementById('studioPages');
  if (!host) return;
  if (stTab === 'assets') host.innerHTML = stRenderAssets();
  else if (stTab === 'templates') host.innerHTML = stRenderTemplates();
  else {
    host.innerHTML = stChatPage();
    stRenderChat();
  }
  syncStudioCtx();
}

function stSetTab(tab){
  stTab = ['chat', 'assets', 'templates'].indexOf(tab) >= 0 ? tab : 'chat';
  document.querySelectorAll('#studioNav .studio-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.studioTab === stTab);
  });
  stRenderPage();
  if (stTab === 'chat'){
    const input = document.getElementById('stChatText');
    if (input) input.focus();
  }
}

function stIsOpen(){
  const panel = document.getElementById('studioPanel');
  return !!panel && !panel.hidden;
}

function stOpen(tab){
  const panel = document.getElementById('studioPanel');
  if (!panel) return;
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  stSetTab(tab || stTab);
  syncStudioCtx();
  if (typeof syncModalScrollLock === 'function') syncModalScrollLock();
}

function stClose(){
  const panel = document.getElementById('studioPanel');
  if (!panel) return;
  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  if (typeof syncModalScrollLock === 'function') syncModalScrollLock();
}

/* ---------- 事件 ---------- */

function stOnPageClick(event){
  const modeBtn = event.target.closest('[data-st-mode]');
  if (modeBtn){
    stSetMode(modeBtn.dataset.stMode);
    return;
  }
  const filterBtn = event.target.closest('[data-st-filter]');
  if (filterBtn){
    stAssetFilter = filterBtn.dataset.stFilter;
    stRenderPage();
    return;
  }
  const applyBtn = event.target.closest('[data-st-asset-apply]');
  if (applyBtn){
    const parts = applyBtn.dataset.stAssetApply.split(':');
    if (parts[0] === 'char') stApplyCharacterAsset(parts.slice(1).join(':'));
    else if (parts[0] === 'scene') stApplySceneAsset(parts.slice(1).join(':'));
    else if (parts[0] === 'style') stApplyStyleAsset(parts.slice(1).join(':'));
    return;
  }
  const assetDel = event.target.closest('[data-st-asset-del]');
  if (assetDel){
    stDeleteAsset(assetDel.dataset.stAssetDel);
    return;
  }
  const tplLoad = event.target.closest('[data-st-tpl-load]');
  if (tplLoad){
    stLoadTemplate(tplLoad.dataset.stTplLoad);
    return;
  }
  const verBtn = event.target.closest('[data-st-version]');
  if (verBtn){
    stRestoreVersion(verBtn.dataset.stVersion);
    return;
  }
  const tplDel = event.target.closest('[data-st-tpl-del]');
  if (tplDel){
    stDeleteTemplate(tplDel.dataset.stTplDel);
    return;
  }
  const actBtn = event.target.closest('[data-st-act]');
  if (!actBtn) return;
  const act = actBtn.dataset.stAct;
  if (act === 'stop') stStop();
  else if (act === 'undo') stRestoreUndo();
  else if (act === 'clear-chat'){
    stChat = [];
    stSaveChat();
    stRenderChat();
    toast('已清空对话');
  } else if (act === 'fill-idea'){
    const idea = document.getElementById('aiIdea');
    const input = document.getElementById('stChatText');
    if (input){
      input.value = idea ? idea.value.trim() : '';
      input.focus();
    }
    if (!idea || !idea.value.trim()) toast('顶部想法输入框还是空的');
  } else if (act === 'save-style') stSaveStyleAsset();
  else if (act === 'save-template') stSaveTemplate();
  else if (act === 'copy-episode-prompts') stCopyEpisodePrompts();
}

function stOnPageSubmit(event){
  if (event.target && event.target.id === 'stChatForm'){
    event.preventDefault();
    stSendChat();
  }
}

function stOnPageKeydown(event){
  if (event.target && event.target.id === 'stChatText' && event.key === 'Enter' && !event.shiftKey){
    event.preventDefault();
    stSendChat();
  }
}

function stBind(){
  const btnStudio = document.getElementById('btnStudio');
  const btnClose = document.getElementById('studioClose');
  const panel = document.getElementById('studioPanel');
  const nav = document.getElementById('studioNav');
  const pages = document.getElementById('studioPages');

  if (btnStudio) btnStudio.addEventListener('click', () => stOpen('chat'));
  if (btnClose) btnClose.addEventListener('click', stClose);
  if (panel) panel.addEventListener('click', event => { if (event.target === panel) stClose(); });
  if (nav) nav.addEventListener('click', event => {
    const btn = event.target.closest('[data-studio-tab]');
    if (btn) stSetTab(btn.dataset.studioTab);
  });
  if (pages){
    pages.addEventListener('click', stOnPageClick);
    pages.addEventListener('submit', stOnPageSubmit);
    pages.addEventListener('keydown', stOnPageKeydown);
  }
  const dramaWrap = document.getElementById('dramaWrap');
  if (dramaWrap){
    dramaWrap.addEventListener('click', () => {
      setTimeout(syncStudioCtx, 0);
    });
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && stIsOpen()) stClose();
  });
  syncStudioCtx();
}

window.saveCharacterAsset = stSaveCharacterAsset;
window.saveSceneAsset = stSaveSceneAsset;
window.refreshStudioContext = syncStudioCtx;

/* 项目 JSON 带走资产库和模板库：导出时打包，导入时按 id 合并 */
window.stStudioBundle = function(){
  const store = stLoadAssets();
  return {
    assets: store,
    templates: stLoadTemplates()
  };
};

window.stRestoreBundle = function(bundle){
  if (!bundle || typeof bundle !== 'object') return 0;
  let added = 0;
  const store = stLoadAssets();
  const incoming = bundle.assets || {};
  [['chars', incoming.chars], ['scenes', incoming.scenes], ['styles', incoming.styles]].forEach(pair => {
    const key = pair[0];
    const list = Array.isArray(pair[1]) ? pair[1] : [];
    list.forEach(item => {
      if (!item || !item.id || store[key].some(existing => existing.id === item.id)) return;
      store[key].push(item);
      added += 1;
    });
  });
  stSaveAssets(store);
  const items = stLoadTemplates();
  (Array.isArray(bundle.templates) ? bundle.templates : []).forEach(item => {
    if (!item || !item.id || items.some(existing => existing.id === item.id)) return;
    items.push(item);
    added += 1;
  });
  stSaveTemplates(items);
  if (added && stIsOpen() && stTab !== 'chat') stRenderPage();
  return added;
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', stBind);
else stBind();
