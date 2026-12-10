/* 标签库式统一分类（画质 / 摄影 / 光影 / 构图 / 人设 / 服饰 / 动作表情 / 场景 / 艺术流派 / 媒介与效果） */
const LIB_BLOCKS = {
  quality:   { title:'画质',        desc:'分辨率 · 清晰度 · 细节 · 高分辨率',        icon:'💎' },
  photo:     { title:'摄影',        desc:'景别 · 机位 · 镜头 · 运镜',              icon:'📷' },
  light:     { title:'光影',        desc:'灯光 · 光源 · 光位 · 色调 · 时间',        icon:'💡' },
  compose:   { title:'构图',        desc:'视角 · 构图法 · 画面布局',               icon:'🖼' },
  character: { title:'人设',        desc:'主体 · 性别 · 年龄 · 五官 · 发型 · 身材',  icon:'👤' },
  outfit:    { title:'服饰',        desc:'服装 · 妆容',                          icon:'👕' },
  action:    { title:'动作 / 表情', desc:'姿势 · 表情 · 情绪 · 运动',              icon:'🎭' },
  scene:     { title:'场景',        desc:'地点 · 时间 · 天气 · 环境',              icon:'🏙' },
  style:     { title:'艺术流派',    desc:'画面风格 · 氛围 · 视觉风格',              icon:'🎨' },
  effect:    { title:'媒介与效果',  desc:'视觉效果 · 动态效果 · 视频质感',          icon:'✨' }
};


/* ================= 标签库 → 词库（三大模式共用） ================= */
/* 把 TAG_LIB 展平成 group[]：四大类 → block，25 个子类 → 下拉组，1514 条 → 选项 */
function flattenLibDict(dict, prefix){
  const out = [];
  Object.keys(dict).forEach(k => {
    const key = prefix ? prefix + ' / ' + k : k;
    const v = dict[k];
    if (typeof v === 'string') out.push([key, v]);
    else if (v && typeof v === 'object') out.push.apply(out, flattenLibDict(v, key));
  });
  return out;
}

const LIB_CATS = [
  { key:'basic',  title:'常规标签', desc:'画质 · 负面标签 · 摄影 · 光影 · 构图', icon:'📋' },
  { key:'art',    title:'艺术题材', desc:'表现形式 · 绘画技法 · 技术风格 · 艺术家风格 · 艺术流派 · 媒介与效果 · 载体与应用', icon:'🎨' },
  { key:'people', title:'人物类',   desc:'职业 · 年龄 · 皮肤 · 脸型 · 鼻子 · 服饰 · 动作 · 道具（按二级细分）', icon:'👤' },
  { key:'scene',  title:'场景',     desc:'自然 · 室外 · 城市 · 建筑 · 室内装饰 · 背景 · 自然景观 · 人造景观', icon:'🏙' }
];

/* 子类 → 稳定的英文 id（预设/快速起步用英文值定位，不依赖 index） */
const LIB_SUB_IDS = {
  '画质':'quality','负面标签':'negative','摄影':'photography','光影':'lighting','构图':'composition',
  '表现形式':'medium','绘画技法':'painting','技术风格':'techstyle','艺术家风格':'artiststyle',
  '艺术流派':'genre','媒介与效果':'effect','载体与应用':'carrier',
  '人设':'character','服饰':'outfit','情景':'scenario','动作/表情':'action','道具':'prop',
  '自然':'nature','室外':'outdoor','城市':'city','建筑':'architecture',
  '室内装饰':'interior','背景':'background','自然景观':'landmark','人造景观':'humanmade'
};

/* 人物类：按二级细分（职业 / 年龄 / 胸部 / 鼻子 … 各自成为独立下拉） */
const PERSON_SPLIT = {
  '人设': {
    '职业':'job', '性别/年龄':'age', '皮肤':'skin', '脸型':'face', '鼻子':'nose',
    '嘴巴':'mouth', '胸部':'bust', '体型':'body', '眉毛':'eyebrow', '头发':'hair',
    '眼睛':'eye', '瞳孔':'pupil'
  },
  '服饰': { '服装':'clothes', '制服COS':'uniform', '传统服饰':'traditional' },
  '情景': null,
  '动作/表情': {
    '单人姿态':'pose', '多人互动':'interact', '手部':'hand',
    '腿部':'leg', '眼神':'gaze', '表情':'expression'
  },
  '道具': { '翅膀':'wing', '尾巴':'tail', '耳朵':'ear', '角':'horn' }
};

const LIB_GROUPS = [];
LIB_CATS.forEach(cat => {
  Object.keys(TAG_LIB[cat.title]).forEach(sub => {
    const subData = TAG_LIB[cat.title][sub];
    const split = (cat.key === 'people') ? PERSON_SPLIT[sub] : null;
    if (split){
      Object.keys(split).forEach(second => {
        LIB_GROUPS.push({
          id: 'lib_' + split[second],
          block: cat.key,
          label: second,
          opts: flattenLibDict(subData[second], '')
        });
      });
    } else {
      LIB_GROUPS.push({
        id: 'lib_' + (LIB_SUB_IDS[sub] || sub),
        block: cat.key,
        label: sub,
        opts: flattenLibDict(subData, '')
      });
    }
  });
});
const LIB_BLOCK_ORDER = LIB_CATS.map(c => c.key);
const LIB_BLOCKS_FULL = {};
LIB_CATS.forEach(c => { LIB_BLOCKS_FULL[c.key] = { title:c.title, desc:c.desc, icon:c.icon }; });
const LIB_TOTAL = LIB_GROUPS.reduce((a, g) => a + g.opts.length, 0);

/* 场景出图：从标签库筛出与场景画面相关的分组（画质 / 光影 / 摄影 / 构图 / 风格 + 场景类） */
const SCENE_GROUP_IDS = [
  'lib_quality','lib_negative','lib_photography','lib_lighting','lib_composition',
  'lib_medium','lib_genre','lib_effect',
  'lib_scenario','lib_nature','lib_outdoor','lib_city','lib_architecture',
  'lib_interior','lib_background','lib_landmark','lib_humanmade'
];
const SCENE_GROUPS = LIB_GROUPS.filter(g => SCENE_GROUP_IDS.indexOf(g.id) >= 0);
const SCENE_BLOCK_ORDER = ['basic','art','scene'];

/* ================= 模式定义 ================= */
const MODES = {
  portrait: {
    key: 'portrait',
    name: '人物',
    sub: '标签库 · ' + LIB_TOTAL + ' 条',
    icon: '👤',
    badge: 'person',
    source: '词库来源：标签库提示词小助手 V2.0.6 · 四大类 ' + LIB_TOTAL + ' 条 · 人物类已按职业 / 年龄 / 五官等二级细分',
    extraTitle: '',
    extraDesc: '',
    blocks: LIB_BLOCKS_FULL,
    blockOrder: LIB_BLOCK_ORDER,
    tagOrder: LIB_GROUPS.map(g => g.id),
    groups: LIB_GROUPS,
    extras: [],
    toggles: [],
    defaults: {},
    quick: [
      { name: '写实人像', set: { lib_quality:'masterpiece', lib_photography:'depth of field', lib_lighting:'Studio lighting' } },
      { name: '电影感人像', set: { lib_quality:'best quality', lib_genre:'Cyberpunk', lib_effect:'Cinematic' } },
      { name: '霓虹夜景', set: { lib_quality:'Highly detailed', lib_city:'street', lib_lighting:'cinematic_lighting' } }
    ],
    compose: composePortrait
  },

  video: {
    key: 'video',
    name: '视频',
    sub: '结构表单 · H3 / 专业 / 简单 / 详细',
    icon: '🎬',
    badge: 'camera',
    source: '视频模式用于精修短剧里的单个镜头：可从当前镜头导入字段，也可把结果写回镜头。',
    extraTitle: '视频提示词结构',
    extraDesc: '按一段视频真正需要的信息填写；顶部「AI 填表」可一句话生成，下方「继续聊」可逐项微调。',
    blocks: {},
    blockOrder: [],
    tagOrder: [],
    groups: [],
    extras: [
      { id: 'v_subject', type: 'textarea', label: '主体（已经选好人物就写清楚）', value: '', placeholder: '例如：穿风衣的女人 / 便携净水器 / @角色', wide: true },
      { id: 'v_action', type: 'textarea', label: '动作与变化', value: '', placeholder: '例如：从画面左侧快步走向路口，停在霓虹灯下回头', wide: true },
      { id: 'v_setting', type: 'textarea', label: '场景与道具', value: '', placeholder: '例如：雨夜街头，湿漉漉的路面，远处车灯', wide: true },
      { id: 'v_lighting', type: 'textarea', label: '光影与质感', value: '', placeholder: '例如：冷蓝环境光，暖色霓虹反光，浅景深', wide: true },
      { id: 'v_camera', type: 'textarea', label: '镜头与运镜', value: '', placeholder: '例如：中景推近到手部特写，镜头跟随，最后停在脸部', wide: true },
      { id: 'v_duration', type: 'number', label: '时长（秒）· 与短剧每镜一致', value: 8, min: 4, max: 10 },
      { id: 'v_sound', type: 'textarea', label: '声音设计', value: '', placeholder: '例如：雨声、脚步踩水、远处车流，无对白', wide: true },
      { id: 'v_negative', type: 'textarea', label: '要避免的内容', value: '', placeholder: '例如：不要切镜、不要变形手、不要文字水印', wide: true },
      { id: 'format', type: 'select', label: '输出格式', value: 'professional', options: [['H3 字段', 'h3'], ['专业', 'professional'], ['简单', 'simple'], ['详细', 'detailed']] }
    ],
    toggles: [],
    defaults: {},
    quick: [],
    chat: [],
    compose: composeVideo
  },

  scene: {
    key: 'scene',
    name: '场景',
    sub: '场景标签 · ' + SCENE_GROUPS.length + ' 组',
    icon: '🏙',
    badge: 'scene',
    source: '场景出图：从场景标签库挑环境 / 光影 / 风格，配合场景内容，产出可直接喂 H3-Image 超清生图的纯视觉提示词。',
    extraTitle: '场景出图结构',
    extraDesc: '填场景内容，或从下方标签库挑环境与风格；顶部「AI 搭配」可一句话生成。产出纯视觉提示词，不含运镜与声音。',
    blocks: LIB_BLOCKS_FULL,
    blockOrder: SCENE_BLOCK_ORDER,
    tagOrder: SCENE_GROUPS.map(g => g.id),
    groups: SCENE_GROUPS,
    extras: [
      { id: 's_name', type: 'text', label: '场景名称', value: '', placeholder: '例如：雨夜旧城巷口' },
      { id: 's_setting', type: 'textarea', label: '环境与地点', value: '', placeholder: '例如：湿漉漉的石板路，两侧老楼，远处昏黄路灯', wide: true },
      { id: 's_lighting', type: 'textarea', label: '光影与时间', value: '', placeholder: '例如：冷蓝环境光，暖黄路灯点缀，深夜', wide: true },
      { id: 's_props', type: 'textarea', label: '道具与细节', value: '', placeholder: '例如：积水的反射、晾衣绳、生锈铁门', wide: true },
      { id: 's_composition', type: 'textarea', label: '构图与视角', value: '', placeholder: '例如：广角全景，低机位，环境占主体', wide: true },
      { id: 's_format', type: 'select', label: '输出格式', value: 'image', options: [['H3-Image 字段', 'image'], ['专业', 'professional'], ['简单', 'simple'], ['详细', 'detailed']] }
    ],
    toggles: [],
    defaults: {},
    quick: [
      { name: '雨夜街巷', set: { lib_quality:'masterpiece', lib_lighting:'cinematic_lighting', lib_city:'street' } },
      { name: '黄昏老屋', set: { lib_quality:'best quality', lib_lighting:'natural light', lib_interior:'living room' } },
      { name: '旷野日出', set: { lib_quality:'Highly detailed', lib_lighting:'sunrise', lib_nature:'landscape' } }
    ],
    compose: composeScene
  }
};

const MODE_KEYS = ['portrait', 'scene', 'video'];
const LS_KEY = 'pb_v6_state';
const LS_PROJECTS = 'pb_v6_projects';
const LS_PROJECT_META = 'pb_v6_project_meta';
const LS_CURRENT_PROJECT = 'pb_v6_current_project';
const LS_AI_CONFIG = 'pb_v6_ai_config';
let mode = 'drama';
let activeRailId = '';
let h3Mode = 't2va';
let outTab = 'episode';
/* 当前编辑区对应的项目库记录 id：有值就原地更新，没有就新建一条 */
let currentProjectId = '';
function setCurrentProjectId(id){
  currentProjectId = id || '';
  LS.set(LS_CURRENT_PROJECT, currentProjectId);
}
function restoreCurrentProjectId(){
  const saved = LS.get(LS_CURRENT_PROJECT) || '';
  if (!saved) return;
  const exists = loadProjects().some(p => p.id === saved);
  currentProjectId = exists ? saved : '';
  if (!exists) LS.set(LS_CURRENT_PROJECT, '');
}
const projectMeta = { name:'未命名短剧', model:'MiniMax H3', duration:10, ratio:'竖屏', character:'' };
const app = {
  portrait: { sel: {}, extras: {}, toggles: {} },
  scene:   { sel: {}, extras: {}, toggles: {} },
  video:    { sel: {}, extras: {}, toggles: {} }
};

const $ = s => document.querySelector(s);
let storageFailedNotified = false;
const LS = {
  get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v){
    try {
      localStorage.setItem(k, v);
      return true;
    } catch (e) {
      console.error('localStorage 写入失败：' + k, e);
      if (!storageFailedNotified){
        storageFailedNotified = true;
        if (typeof toast === 'function') toast('浏览器存储已满，这次改动没有保存。请先导出 JSON 备份或删掉旧项目。');
      }
      return false;
    }
  }
};

/* ================= 工具 ================= */
function clearEditedOutput(){
  ['#tags', '#zh'].forEach(sel => {
    const el = $(sel);
    if (el) el.removeAttribute('data-edited');
  });
}

function esc(s){
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function cleanOptionText(value){
  return String(value || '').split(' / ').filter(Boolean).pop() || '';
}
function groupOf(m, id){ return MODES[m].groups.find(g => g.id === id); }
function idxOf(m, id, en){ const g = groupOf(m, id); return g ? g.opts.findIndex(o => o[1] === en) : -1; }
/* 选值统一为 index 数组；兼容旧的单值 / 空串 */
function selArr(v){
  if (Array.isArray(v)) return v.filter(x => typeof x === 'number' && x >= 0);
  if (typeof v === 'number' && v >= 0) return [v];
  return [];
}
function hasSel(v){ return selArr(v).length > 0; }
function countOf(m){
  const gs = MODES[m].groups;
  return { sel: gs.filter(g => hasSel(app[m].sel[g.id])).length, total: gs.length };
}

/* ================= 提示词合成 ================= */
function libPicked(m){
  const G = MODES[m].groups, s = app[m], out = [];
  G.forEach(g => {
    selArr(s.sel[g.id]).forEach(i => { if (g.opts[i]) out.push({ g, o: g.opts[i] }); });
  });
  return out;
}

/* 三个模式共用：英文按标签库顺序拼接，中文按四大类分组描述 */
function composeLibCommon(m){
  if (countOf(m).sel === 0) return { tags:'', zh:'' };
  const picked = libPicked(m);
  const tags = picked.map(p => p.o[1]).filter(Boolean).join(', ');
  const byBlock = {};
  picked.forEach(p => {
    const t = (LIB_CATS.find(c => c.key === p.g.block) || {}).title || '其他';
    (byBlock[t] = byBlock[t] || []).push(p.o[0]);
  });
  const zh = LIB_CATS.map(c => byBlock[c.title] ? c.title + '：' + byBlock[c.title].join('，') : '')
                     .filter(Boolean).join('。');
  return { tags, zh: zh ? zh + '。' : '', picked };
}

function composePortrait(){
  const r = composeLibCommon('portrait');
  if (!r.tags) return r;
  return { tags: r.tags.replace(/\s+/g, ' ').trim().toLowerCase(), zh: r.zh };
}

function videoDuration(){
  const n = Number(app.video.extras.v_duration);
  return Number.isFinite(n) ? Math.min(10, Math.max(4, n)) : 8;
}

function videoParts(){
  const ex = app.video.extras;
  return {
    subject: (ex.v_subject || '').trim(),
    action: (ex.v_action || '').trim(),
    setting: (ex.v_setting || '').trim(),
    lighting: (ex.v_lighting || '').trim(),
    camera: (ex.v_camera || '').trim(),
    sound: (ex.v_sound || '').trim(),
    negative: (ex.v_negative || '').trim()
  };
}

function videoFieldCount(){
  return Object.values(videoParts()).filter(Boolean).length;
}

function composeVideo(){
  const ex = app.video.extras;
  const fmt = ex.format || 'professional';
  const parts = videoParts();
  if (!Object.values(parts).some(Boolean)) return { tags:'', zh:'' };

  const subject = parts.subject || '';
  const frame = [
    projectMeta.ratio + '构图',
    videoDuration() + ' 秒短片',
    parts.camera ? '镜头：' + parts.camera : ''
  ].filter(Boolean).join('；');
  const visual = [
    subject ? '主体：' + subject : '',
    parts.action ? '动作：' + parts.action : '',
    parts.setting ? '场景：' + parts.setting : '',
    parts.lighting ? '光影：' + parts.lighting : '',
    parts.negative ? '避免：' + parts.negative : ''
  ].filter(Boolean).join('。');
  const sentence = list => list.filter(Boolean).map(x => String(x).replace(/[。；;]+$/, '')).join('。') + '。';
  const formatName = ({ h3:'H3 字段', professional:'专业', simple:'简单', detailed:'详细' })[fmt] || '专业';
  const summary = [
    parts.subject ? '主体：' + parts.subject : '',
    parts.action ? '动作：' + parts.action : '',
    parts.setting ? '场景：' + parts.setting : '',
    parts.lighting ? '光影：' + parts.lighting : '',
    parts.camera ? '镜头：' + parts.camera : '',
    parts.sound ? '声音：' + parts.sound : '',
    parts.negative ? '避免：' + parts.negative : '',
    '输出：' + formatName + ' · ' + projectMeta.ratio + ' · ' + videoDuration() + ' 秒'
  ].filter(Boolean).join('\n');

  let prompt;
  if (fmt === 'h3'){
    prompt = [
      'integrated_multimodal_description: ' + sentence([frame, visual]),
      'overall_soundscape: ' + (parts.sound || '环境声与动作声跟随主体动作，保持连续。'),
      'non_diegetic_music: 无。'
    ].join('\n\n');
  } else if (fmt === 'simple') {
    prompt = sentence([subject, parts.action, parts.setting, parts.lighting, parts.camera, parts.sound]);
  } else {
    prompt = sentence([frame, visual, parts.sound ? '声音：' + parts.sound : '']);
    prompt += fmt === 'detailed'
      ? '专业电影制作，高质量，详细渲染，画面与声音保持连续。'
      : '专业电影质量，高细节，4K 分辨率。';
  }

  return { tags: prompt, zh: summary, structured: fmt === 'h3', prompt, summary };
}

/* 场景出图：纯视觉提示词，供 H3-Image 超清生图；不含运镜 / 声音 / 时长 */
function sceneParts(){
  const ex = app.scene.extras;
  return {
    name: (ex.s_name || '').trim(),
    setting: (ex.s_setting || '').trim(),
    lighting: (ex.s_lighting || '').trim(),
    props: (ex.s_props || '').trim(),
    composition: (ex.s_composition || '').trim()
  };
}

function sceneFieldCount(){
  return Object.values(sceneParts()).filter(Boolean).length;
}

function composeScene(){
  const ex = app.scene.extras;
  const fmt = ex.s_format || 'image';
  const lib = composeLibCommon('scene');
  const parts = sceneParts();
  const hasContent = sceneFieldCount() > 0;
  const hasTags = !!lib.tags;
  if (!hasContent && !hasTags) return { tags:'', zh:'' };

  /* 拼接：清理每段尾部标点，过滤空段，非空才加句号，避免出现多余标点 */
  const join = arr => {
    const segs = arr.map(x => String(x || '').replace(/[。；;,，\s]+$/, '')).filter(Boolean);
    return segs.length ? segs.join('，') + '。' : '';
  };
  const visual = join([
    parts.name ? '场景：' + parts.name : '',
    parts.setting ? '环境：' + parts.setting : '',
    parts.props ? '细节：' + parts.props : '',
    parts.composition ? '构图：' + parts.composition : ''
  ]);
  const lighting = parts.lighting ? '光影：' + parts.lighting : '';

  /* 英文提示词：标签库风格词在前，结构化场景内容在后，纯视觉、无声音字段 */
  let prompt;
  if (fmt === 'image'){
    prompt = 'integrated_multimodal_description: ' + join([lib.tags || '', visual, lighting]).replace(/。$/, '');
  } else if (fmt === 'simple') {
    prompt = join([lib.tags || '', parts.name, parts.setting, parts.lighting, parts.composition]);
  } else {
    prompt = join([lib.tags || '', visual, lighting]);
    prompt += fmt === 'detailed'
      ? '专业电影质感，高细节，高分辨率，画面写实。'
      : '高细节，高分辨率，画面写实。';
  }

  /* 中文摘要：标签分组 + 场景结构字段 */
  const zhParts = [];
  if (lib.zh) zhParts.push(lib.zh.replace(/。$/, ''));
  if (hasContent){
    zhParts.push(join([
      parts.name ? '场景：' + parts.name : '',
      parts.setting ? '环境：' + parts.setting : '',
      parts.lighting ? '光影：' + parts.lighting : '',
      parts.props ? '细节：' + parts.props : '',
      parts.composition ? '构图：' + parts.composition : ''
    ]).replace(/。$/, ''));
  }
  const summary = zhParts.filter(Boolean).join('。') + '。';
  const formatName = ({ image:'H3-Image 字段', professional:'专业', simple:'简单', detailed:'详细' })[fmt] || 'H3-Image 字段';

  return { tags: prompt, zh: summary, structured: fmt === 'image', prompt, summary, format: formatName };
}

/* ================= 渲染 ================= */
/* 数据里的 emoji 只用于取图标名，避免字体和 emoji 渲染差异 */
const ICON_BY_EMOJI = {
  '💎':'diamond', '📷':'camera', '💡':'bulb', '🖼':'image', '👤':'user',
  '👕':'shirt', '🎭':'mask', '🏙':'library', '🎨':'palette', '✨':'sparkles',
  '📋':'clipboard', '🎬':'film'
};
function iconHTML(icon){
  const name = ICON_BY_EMOJI[icon || ''] || icon;
  return /^[a-z][a-z0-9-]*$/.test(name) ? '<i class="ic ic-' + name + '"></i>' : '';
}
function badgeHTML(kind, icon){
  return '<span class="badge ' + kind + '">' + iconHTML(icon) + '</span>';
}

function renderTabs(){
  document.querySelectorAll('#tabs [data-mode]').forEach(btn => {
    const m = btn.dataset.mode;
    const active = m === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
    const c = btn.querySelector('.tcount');
    if (!c) return;
    if (m === 'video') c.textContent = '结构表单';
    else if (m === 'drama') c.textContent = '多集';
    else c.textContent = MODES[m].groups.reduce((a, g) => a + g.opts.length, 0) + ' 条';
  });
}

function railSections(){
  if (mode === 'drama'){
    const d = app.drama, ep = dramaEpisode();
    const valid = ep ? ep.shots.filter(dramaShotReady).length : 0;
    return [
      { id:'drama-setup', label:'项目设定', icon:'clipboard', count:d.episodes.length + ' 集' },
      { id:'drama-characters', label:'角色表', icon:'user', count:String(d.characters.length) },
      { id:'drama-scenes', label:'场景表', icon:'library', count:String(d.scenes.length) },
      { id:'drama-shots', label:'分集与镜头', icon:'film', count:valid + ' 镜' }
    ];
  }
  if (mode === 'video'){
    return [{ id:'extras-card', label:'视频结构', icon:'clapper', count:videoFieldCount() + '/7' }];
  }
  if (mode === 'scene'){
    return [{ id:'extras-card', label:'场景结构', icon:'library', count:sceneFieldCount() + '/5' }];
  }
  return MODES[mode].blockOrder.map(bk => {
    const groups = MODES[mode].groups.filter(g => g.block === bk);
    const selected = groups.filter(g => hasSel(app[mode].sel[g.id])).length;
    return { id:'block-' + bk, label:MODES[mode].blocks[bk].title, icon:MODES[mode].blocks[bk].icon, count:selected + '/' + groups.length };
  });
}

function renderRail(){
  const host = $('#rail');
  if (!host) return;
  const sections = railSections();
  const active = sections.some(s => s.id === activeRailId) ? activeRailId : (sections[0] ? sections[0].id : '');
  host.innerHTML = '<div class="rail-title">创作步骤</div>' + sections.map(s =>
    '<button class="rail-btn' + (s.id === active ? ' active' : '') + '" type="button" data-rail="' + esc(s.id) + '"' +
      (s.id === active ? ' aria-current="step"' : '') + '>' +
      iconHTML(s.icon) + '<span>' + esc(s.label) + '</span><em>' + esc(s.count) + '</em></button>'
  ).join('');
}

function setRailActive(id){
  activeRailId = id;
  document.querySelectorAll('#rail .rail-btn').forEach(item => {
    const on = item.dataset.rail === id;
    item.classList.toggle('active', on);
    if (on) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
}

function currentDramaShot(){
  const d = app.drama;
  const ep = d.episodes && d.episodes[d.activeEpisode || 0];
  if (!ep) return null;
  const shot = ep.shots && ep.shots[d.activeShot || 0];
  if (!shot || !dramaShotReady(shot)) return null;
  return { ep, shot };
}

function renderVideoChat(){
  const log = document.getElementById('vtLog');
  if (!log) return;
  const chat = app.video.chat || [];
  if (!chat.length){
    log.innerHTML = '<div class="vt-empty">生成后可以继续说，例如「镜头再推近一点，光调成冷蓝」。</div>';
    return;
  }
  log.innerHTML = chat.map(m => '<div class="vt-msg vt-' + esc(m.kind) + '">' + esc(m.text) + '</div>').join('');
  log.scrollTop = log.scrollHeight;
}

function importShotToVideo(){
  const cur = currentDramaShot();
  if (!cur){ toast('先在短剧里选一个有效镜头'); return; }
  const shot = cur.shot;
  const scene = dramaScene(shot.sceneId);
  const chars = dramaShotCharacters(shot).map(c => '@' + c.name).join('、');
  const ex = app.video.extras;
  const put = (k, v) => { if (v && String(v).trim()) ex[k] = String(v).trim(); };
  put('v_subject', chars);
  put('v_action', shot.action);
  put('v_setting', [scene && scene.name, scene && scene.setting].filter(Boolean).join('，'));
  put('v_lighting', shot.lighting || (scene && scene.lighting));
  put('v_camera', [shot.size, shot.move].filter(Boolean).join('，'));
  put('v_sound', shot.sound);
  put('v_duration', shot.dur);
  renderExtras(); update();
  toast('已从当前镜头导入字段');
}

function writeVideoToShot(){
  const cur = currentDramaShot();
  if (!cur){ toast('先在短剧里选一个有效镜头'); return; }
  const ex = app.video.extras;
  if (typeof confirm === 'function' &&
      !confirm('会把视频表单的动作 / 光影 / 音效 / 景别写回短剧当前镜头，覆盖原有内容。继续？')) return;
  const shot = cur.shot;
  if (String(ex.v_action || '').trim()) shot.action = String(ex.v_action).trim();
  if (String(ex.v_lighting || '').trim()) shot.lighting = String(ex.v_lighting).trim();
  if (String(ex.v_sound || '').trim()) shot.sound = String(ex.v_sound).trim();
  const cam = String(ex.v_camera || '');
  const size = Object.keys(H3_SIZE_EN || {}).find(k => cam.indexOf(k) >= 0);
  if (size) shot.size = size;
  shot.dur = videoDuration();
  saveCurrentProject();
  renderDrama(); update();
  toast('已写回当前镜头');
}

function scenePickOptions(){
  const scenes = app.drama.scenes || [];
  return '<option value="">— 选择场景 —</option>' + scenes.map(s =>
    '<option value="' + esc(s.id) + '">' + esc(s.name || '未命名场景') + '</option>').join('');
}

function importSceneToContent(){
  const sel = $('#scenePick');
  if (!sel || !sel.value){ toast('先选一个短剧场景'); return; }
  const scene = dramaScene(sel.value);
  if (!scene){ toast('没找到该场景'); return; }
  const ex = app.scene.extras;
  ex.s_name = scene.name;
  ex.s_setting = scene.setting;
  ex.s_lighting = scene.lighting;
  ex.s_props = scene.props;
  renderExtras(); update();
  toast('已导入场景：' + scene.name);
}

async function sendVideoChat(){
  const input = document.getElementById('vtText');
  const text = (input ? input.value : '').trim();
  if (!text){ toast('先写一句要改什么'); return; }
  const ex = app.video.extras;
  const keys = { subject:'v_subject', action:'v_action', setting:'v_setting', lighting:'v_lighting',
                 camera:'v_camera', sound:'v_sound', negative:'v_negative', duration:'v_duration' };
  const current = {};
  Object.keys(keys).forEach(k => { current[k] = String(ex[keys[k]] || ''); });
  if (!app.video.chat) app.video.chat = [];
  app.video.chat.push({ kind:'user', text });
  if (input) input.value = '';
  renderVideoChat();
  try {
    const system = '你是视频提示词编辑助手。用户会给出当前字段和一句修改要求，只输出需要修改的字段 JSON，没提到的字段绝对不要输出。' +
      '字段名只能是 subject / action / setting / lighting / camera / sound / negative。值用中文，具体可拍。只输出 JSON，不要其他文字。';
    const raw = await aiChat([
      { role:'system', content: system },
      { role:'user', content: '当前字段：\n' + JSON.stringify(current) + '\n修改要求：' + text }
    ]);
    const obj = extractAIJson(raw);
    let n = 0;
    Object.keys(keys).forEach(k => {
      if (obj && obj[k] !== undefined && obj[k] !== null){
        if (k === 'duration'){
          const d = Number(obj[k]);
          if (Number.isFinite(d) && d >= 4 && d <= 10){ ex.v_duration = d; n++; }
        } else {
          const v = String(obj[k]).trim();
          if (v){ ex[keys[k]] = v; n++; }
        }
      }
    });
    if (!n) throw new Error('AI 没有给出可更新的字段');
    app.video.chat.push({ kind:'ai', text:'已更新 ' + n + ' 个字段' });
    renderExtras(); update(); renderVideoChat();
    toast('已更新 ' + n + ' 个字段');
  } catch (e){
    app.video.chat.push({ kind:'err', text:'修改失败：' + (e && e.message ? e.message : '未知错误') });
    renderVideoChat();
  }
}

function renderExtras(){
  const M = MODES[mode], s = app[mode];
  const host = $('#extras');
  host.innerHTML = '';
  const hasFields = (M.extras && M.extras.length) || (M.toggles && M.toggles.length);
  if (!hasFields) return;

  const card = document.createElement('section');
  card.className = 'card';
  card.id = 'extras-card';
  const head = document.createElement('div');
  head.className = 'card-head';
  head.innerHTML = badgeHTML(M.badge, M.icon) +
    '<div><h2>' + (M.extraTitle || '参数') + '</h2><div class="desc">' + (M.extraDesc || '') + '</div></div>';
  card.appendChild(head);

  const grid = document.createElement('div');
  grid.className = 'extras-grid';
  (M.extras || []).forEach(f => {
    const wrap = document.createElement('label');
    wrap.className = 'extra-field' + (f.wide ? ' wide' : '');
    let input = '';
    if (f.type === 'select') {
      input = '<select data-x="' + f.id + '">' + f.options.map(o =>
        '<option value="' + o[1] + '"' + (s.extras[f.id] === o[1] ? ' selected' : '') + '>' + o[0] + '</option>').join('') + '</select>';
    } else if (f.type === 'textarea') {
      input = '<textarea data-x="' + f.id + '" rows="2" placeholder="' + esc(f.placeholder || '') + '">' + esc(s.extras[f.id] || '') + '</textarea>';
    } else {
      input = '<input type="' + f.type + '" data-x="' + f.id + '" value="' + esc(s.extras[f.id] ?? '') + '"' +
        (f.min !== undefined ? ' min="' + f.min + '"' : '') + (f.max !== undefined ? ' max="' + f.max + '"' : '') +
        (f.step !== undefined ? ' step="' + f.step + '"' : '') +
        ' placeholder="' + esc(f.placeholder || '') + '">';
    }
    wrap.innerHTML = '<span class="flabel">' + f.label + '</span>' + input;
    grid.appendChild(wrap);
  });
  card.appendChild(grid);

  (M.toggles || []).forEach(t => {
    const lab = document.createElement('label');
    lab.className = 'toggle';
    lab.innerHTML = '<input type="checkbox" data-t="' + t.id + '"' + (s.toggles[t.id] ? ' checked' : '') + '><span>' + t.label + '</span>';
    card.appendChild(lab);
  });

  host.appendChild(card);

  skinControls(card);
  card.querySelectorAll('[data-x]').forEach(el => {
    const h = e => { s.extras[e.target.dataset.x] = e.target.value; update(); };
    el.addEventListener('input', h);
    el.addEventListener('change', h);
  });
  card.querySelectorAll('[data-t]').forEach(el => {
    el.addEventListener('change', e => { s.toggles[e.target.dataset.t] = e.target.checked; update(); });
  });

  if (mode === 'video'){
    const tools = document.createElement('section');
    tools.className = 'card video-tools';
    tools.innerHTML =
      '<div class="vt-head"><b>与短剧镜头联动</b><span class="vt-hint">' +
      (currentDramaShot() ? '当前已选中镜头' : '先在短剧里选一个镜头') + '</span></div>' +
      '<div class="vt-bridge">' +
        '<button class="mini" type="button" data-video-act="import-shot">从当前镜头导入</button>' +
        '<button class="mini" type="button" data-video-act="write-shot">写回当前镜头</button>' +
      '</div>' +
      '<div class="vt-chat-head"><b>继续聊</b><span>只改提到的字段，不动其他</span></div>' +
      '<div class="vt-log" id="vtLog"></div>' +
      '<div class="vt-input">' +
        '<textarea id="vtText" rows="2" placeholder="例如：镜头再推近一点，光调成冷蓝"></textarea>' +
        '<button class="btn primary" type="button" id="vtSend">发送</button>' +
      '</div>';
    host.appendChild(tools);
    renderVideoChat();
    tools.querySelector('[data-video-act="import-shot"]').addEventListener('click', importShotToVideo);
    tools.querySelector('[data-video-act="write-shot"]').addEventListener('click', writeVideoToShot);
    tools.querySelector('#vtSend').addEventListener('click', sendVideoChat);
    tools.querySelector('#vtText').addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); sendVideoChat(); }
    });
  }

  if (mode === 'scene'){
    const tools = document.createElement('section');
    tools.className = 'card video-tools';
    tools.innerHTML =
      '<div class="vt-head"><b>从短剧场景导入</b><span class="vt-hint">' +
      (app.drama.scenes.length ? '选一个场景，自动填入场景结构' : '先在短剧里建一个场景') + '</span></div>' +
      '<div class="vt-bridge">' +
        '<select id="scenePick">' + scenePickOptions() + '</select>' +
        '<button class="mini" type="button" id="sceneImportBtn">导入场景</button>' +
      '</div>';
    host.appendChild(tools);
    tools.querySelector('#sceneImportBtn').addEventListener('click', importSceneToContent);
  }
}

function renderBlocks(){
  const M = MODES[mode], s = app[mode];
  const wrap = $('#blocks');
  wrap.innerHTML = '';

  M.blockOrder.forEach(bk => {
    const meta = M.blocks[bk];
    const groups = M.groups.filter(g => g.block === bk);
    if (!groups.length) return;

    const card = document.createElement('section');
    card.className = 'card';
    card.id = 'block-' + bk;
    const head = document.createElement('div');
    head.className = 'card-head';
    head.innerHTML = badgeHTML(M.badge, meta.icon) +
      '<div><h2>' + meta.title + '</h2><div class="desc">' + meta.desc + '</div></div>' +
      '<span class="count" data-count="' + bk + '">0 / ' + groups.length + '</span>';
    card.appendChild(head);

    const grid = document.createElement('div');
    grid.className = 'grid';
    groups.forEach(g => {
      const field = document.createElement('div');
      field.className = 'field';
      const items = g.opts.map((o, i) =>
        '<label class="ms-item" data-i="' + i + '"><input type="checkbox" value="' + i + '">' +
        '<span>' + esc(o[0]) + '</span><em>' + esc(o[1]) + '</em></label>').join('');
      field.innerHTML =
        '<span class="flabel">' + g.label + ' <em style="font-style:normal;color:var(--accent)">可多选</em></span>' +
        '<div class="ms" data-g="' + g.id + '">' +
          '<button type="button" class="ms-btn"><span class="ms-txt">— 不指定 —</span></button>' +
          '<div class="ms-pop">' +
            '<input type="text" class="ms-search" placeholder="搜索 ' + g.opts.length + ' 项…">' +
            '<div class="ms-list">' + items + '</div>' +
            '<div class="ms-foot"><button type="button" data-all>全选</button>' +
            '<button type="button" class="ms-clear" data-none>清空本组</button>' +
            '<button type="button" data-close>完成</button></div>' +
          '</div>' +
        '</div>';
      grid.appendChild(field);
    });
    card.appendChild(grid);
    wrap.appendChild(card);
  });

  initMultiSelects();
  syncSelects();
  applyOptionText();
}

/* ---- 多选下拉交互 ---- */
function updateMsButton(box){
  const g = groupOf(mode, box.dataset.g);
  const btn = box.querySelector('.ms-btn');
  const arr = selArr(app[mode].sel[box.dataset.g]);
  btn.classList.toggle('filled', arr.length > 0);
  if (!arr.length || !g){
    btn.innerHTML = '<span class="ms-txt">— 不指定 —</span>';
    return;
  }
  const words = arr.map(i => g.opts[i] && g.opts[i][0]).filter(Boolean);
  const shown = words.slice(0, 2).join('、') + (words.length > 2 ? ' 等 ' + words.length + ' 项' : '');
  btn.innerHTML = '<span class="ms-num">' + arr.length + '</span><span class="ms-txt">' + esc(shown) + '</span>';
}
function closeAllMs(except){
  document.querySelectorAll('.ms.open').forEach(box => { if (box !== except) box.classList.remove('open'); });
}
function initMultiSelects(){
  document.querySelectorAll('#blocks .ms').forEach(box => {
    const id = box.dataset.g;
    box.querySelector('.ms-btn').addEventListener('click', e => {
      e.stopPropagation();
      const willOpen = !box.classList.contains('open');
      closeAllMs(box);
      box.classList.toggle('open', willOpen);
      box.classList.remove('up');
      if (willOpen){
        const r = box.getBoundingClientRect();
        if (window.innerHeight - r.bottom < 270 && r.top > 280) box.classList.add('up');
        const s = box.querySelector('.ms-search'); s.value = ''; filterMs(box, ''); s.focus();
      }
    });
    box.addEventListener('click', e => e.stopPropagation());
    box.querySelectorAll('.ms-item input').forEach(cb => {
      cb.addEventListener('change', () => {
        const i = Number(cb.value);
        const arr = selArr(app[mode].sel[id]);
        const at = arr.indexOf(i);
        if (cb.checked && at < 0) arr.push(i);
        if (!cb.checked && at >= 0) arr.splice(at, 1);
        arr.sort((a, b) => a - b);
        app[mode].sel[id] = arr;
        updateMsButton(box);
        update();
      });
    });
    const sf = box.querySelector('.ms-search');
    sf.addEventListener('input', () => filterMs(box, sf.value));
    box.querySelector('[data-all]').addEventListener('click', () => msSetAll(box, true));
    box.querySelector('[data-none]').addEventListener('click', () => msSetAll(box, false));
    box.querySelector('[data-close]').addEventListener('click', () => closeAllMs());
  });
}
function filterMs(box, q){
  q = q.trim().toLowerCase();
  let hit = 0;
  box.querySelectorAll('.ms-item').forEach(it => {
    const m = !q || it.textContent.toLowerCase().indexOf(q) >= 0;
    it.style.display = m ? '' : 'none';
    if (m) hit++;
  });
  let empty = box.querySelector('.ms-empty');
  if (!hit){
    if (!empty){ empty = document.createElement('div'); empty.className = 'ms-empty'; box.querySelector('.ms-list').appendChild(empty); }
    empty.textContent = '没有匹配项';
  } else if (empty) empty.remove();
}
function msSetAll(box, all){
  const id = box.dataset.g, g = groupOf(mode, id);
  if (!g) return;
  if (all){
    const arr = g.opts.map((_, i) => i);
    app[mode].sel[id] = arr;
    box.querySelectorAll('.ms-item input').forEach(cb => { cb.checked = true; });
  } else {
    app[mode].sel[id] = [];
    box.querySelectorAll('.ms-item input').forEach(cb => { cb.checked = false; });
  }
  updateMsButton(box);
  update();
}

function applyOptionText(){
  document.querySelectorAll('#blocks .ms').forEach(box => {
    const g = groupOf(mode, box.dataset.g);
    if (!g) return;
    box.querySelectorAll('.ms-item').forEach(it => {
      const pair = g.opts[Number(it.dataset.i)];
      if (!pair) return;
      it.querySelector('span').textContent = pair[0];
      it.querySelector('em').style.display = 'none';
    });
  });
}

function syncSelects(){
  const s = app[mode];
  document.querySelectorAll('#blocks .ms').forEach(box => {
    const arr = selArr(s.sel[box.dataset.g]);
    box.querySelectorAll('.ms-item input').forEach(cb => { cb.checked = arr.indexOf(Number(cb.value)) >= 0; });
    updateMsButton(box);
  });
  document.querySelectorAll('[data-x]').forEach(el => {
    const v = s.extras[el.dataset.x];
    el.value = v === undefined || v === null ? '' : String(v);
  });
  document.querySelectorAll('[data-t]').forEach(el => {
    el.checked = !!s.toggles[el.dataset.t];
  });
}

/* ================= 控件皮肤 ================= */
/* 原生 select / number 仍是数据源，外面套一层深色触发器与弹出层 */
function selLabel(sel){
  const opt = sel.options[sel.selectedIndex];
  return opt ? opt.text : '';
}

function positionSelPopup(box){
  const r = box.getBoundingClientRect();
  const up = window.innerHeight - r.bottom < 270 && r.top > 280;
  box.classList.toggle('up', up);
}

function openSel(box){
  closeAllMs(box);
  const sel = box.querySelector('select');
  syncSelUI(box);
  box.classList.add('open');
  const btn = box.querySelector('.sel-btn');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  positionSelPopup(box);
}

function closeSel(box){
  box.classList.remove('open');
  const btn = box.querySelector('.sel-btn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function syncSelUI(root){
  (root || document).querySelectorAll('.ms.sel').forEach(box => {
    const sel = box.querySelector('select');
    if (!sel) return;
    const list = box.querySelector('.sel-list');
    const signature = Array.from(sel.options).map(opt => opt.value + '\u0000' + opt.text).join('\u0001');
    if (list && box.dataset.optionSignature !== signature){
      list.innerHTML = '';
      Array.from(sel.options).forEach(opt => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ms-btn sel-opt';
        btn.dataset.value = opt.value;
        btn.setAttribute('role', 'option');
        btn.innerHTML = '<span class="ms-name"></span>';
        btn.querySelector('.ms-name').textContent = opt.text;
        btn.classList.toggle('sel', opt.value === sel.value);
        list.appendChild(btn);
      });
      box.dataset.optionSignature = signature;
    }
    box.querySelectorAll('.sel-opt').forEach(optBtn => {
      optBtn.classList.toggle('sel', optBtn.dataset.value === sel.value);
    });
    const txt = box.querySelector('.sel-txt');
    if (txt) txt.textContent = selLabel(sel);
  });
}

function writeSelValue(sel, value){
  sel.value = value;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
}

function decorateSelect(sel){
  if (sel.dataset.skin === 'done') return;
  sel.dataset.skin = 'done';
  sel.tabIndex = -1;
  sel.setAttribute('aria-hidden', 'true');
  const box = document.createElement('div');
  box.className = 'ms sel';
  sel.parentNode.insertBefore(box, sel);
  box.appendChild(sel);
  const btn = document.createElement('button');
  btn.className = 'ms-btn sel-btn';
  btn.type = 'button';
  btn.setAttribute('role', 'combobox');
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  const fieldLabel = sel.closest('label');
  const labelText = fieldLabel ? fieldLabel.querySelector('.flabel') : null;
  if (labelText) btn.setAttribute('aria-label', labelText.textContent.trim());
  const txt = document.createElement('span');
  txt.className = 'sel-txt';
  btn.appendChild(txt);
  const pop = document.createElement('div');
  pop.className = 'ms-pop sel-pop';
  pop.setAttribute('role', 'listbox');
  const list = document.createElement('div');
  list.className = 'ms-list sel-list';
  pop.appendChild(list);
  box.appendChild(btn);
  box.appendChild(pop);
  syncSelUI(box);
  box.addEventListener('click', e => {
    const pick = e.target.closest('.sel-opt');
    if (pick){
      e.stopPropagation();
      writeSelValue(sel, pick.dataset.value);
      closeSel(box);
      return;
    }
    if (e.target.closest('.sel-btn')){
      e.stopPropagation();
      if (box.classList.contains('open')) closeSel(box);
      else openSel(box);
    }
  });
}

function decorateNumber(input){
  if (input.dataset.skin === 'done') return;
  input.dataset.skin = 'done';
  const step = Number(input.step || 1);
  const wrap = document.createElement('span');
  wrap.className = 'num';
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);
  const minus = document.createElement('button');
  minus.className = 'num-btn';
  minus.type = 'button';
  minus.dataset.step = '-1';
  minus.setAttribute('aria-label', '减少');
  minus.textContent = '−';
  const plus = document.createElement('button');
  plus.className = 'num-btn';
  plus.type = 'button';
  plus.dataset.step = '1';
  plus.setAttribute('aria-label', '增加');
  plus.textContent = '+';
  wrap.insertBefore(minus, input);
  wrap.appendChild(plus);
  wrap.querySelectorAll('.num-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = Number(btn.dataset.step) * step;
      const min = input.min !== '' ? Number(input.min) : -Infinity;
      const max = input.max !== '' ? Number(input.max) : Infinity;
      const next = Math.min(max, Math.max(min, (Number(input.value) || 0) + d));
      if (next === (Number(input.value) || 0)) return;
      input.value = next;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
}

function skinControls(root){
  (root || document).querySelectorAll('select').forEach(decorateSelect);
  (root || document).querySelectorAll('input[type=number]').forEach(decorateNumber);
}

/* ================= 更新输出 ================= */
function update(){
  const M = MODES[mode];
  const r = M.compose();
  const c = countOf(mode);
  const isVideo = mode === 'video';
  const isDrama = mode === 'drama';
  const isScene = mode === 'scene';
  const fmtName = ({ h3:'H3 字段', professional:'专业', simple:'简单', detailed:'详细' })[app.video.extras.format] || '专业';
  const sceneFmt = ({ image:'H3-Image 字段', professional:'专业', simple:'简单', detailed:'详细' })[app.scene.extras.s_format] || 'H3-Image 字段';


  $('#countPill').textContent = isDrama
    ? (app.drama.episodes.length + ' 集 · ' + r.n + ' 镜')
    : isVideo
      ? (videoFieldCount() + '/7 字段')
      : isScene
        ? (sceneFieldCount() + '/5 字段 · ' + c.sel + ' 组')
      : ('已选 ' + c.sel + ' · 不限制');
  $('#modePill').textContent = M.name;
  const liveTitle = $('#liveTitle');
  if (liveTitle) liveTitle.textContent = M.name + '实时提示词';
  const tabEp = document.querySelector('[data-out-tab="episode"]');
  const tabShot = document.querySelector('[data-out-tab="shot"]');
  if (tabEp) tabEp.textContent = isDrama ? '本集脚本' : isVideo ? '视频提示词' : isScene ? '场景提示词' : '英文标签';
  if (tabShot) tabShot.textContent = isDrama ? '当前镜头' : isVideo ? '结构摘要' : isScene ? '结构摘要' : '中文描述';
  const tabH3 = document.querySelector('[data-out-tab="h3"]');
  if (tabH3) tabH3.hidden = !isDrama;
  const exportBtn = $('#btnExportTxt');
  if (exportBtn){
    exportBtn.textContent = isDrama ? '导出整部剧' : '导出 TXT';
    exportBtn.setAttribute('aria-label', isDrama ? '导出整部短剧 TXT' : '导出 TXT');
  }

  const tagsEl = $('#tags');
  tagsEl.readOnly = isVideo || isDrama;
  tagsEl.classList.toggle('tall', isVideo || isDrama);
  tagsEl.classList.toggle('mono', !isVideo && !isDrama);
  if (!tagsEl.dataset.edited || isVideo || isDrama) {
    tagsEl.value = r.tags || '';
    tagsEl.placeholder = isDrama ? '先在下方填写角色、场景和镜头' : isVideo ? '填写左侧视频结构后，这里生成完整提示词' : isScene ? '填写场景结构或挑选标签后，这里生成出图提示词' : '还没有选择任何选项（可手动输入）';
  }
  const words = r.tags ? r.tags.split(/[\s,]+/).filter(Boolean).length : 0;
  $('#tagMeta').textContent = isDrama
    ? (r.episode ? '第' + (app.drama.activeEpisode + 1) + '集 · ' + r.n + ' 镜 · ' + r.total.toFixed(1) + ' 秒' : '0 镜')
    : isVideo
      ? (videoFieldCount() ? videoFieldCount() + '/7 字段 · ' + fmtName  : '0/7 字段 · 填写左侧结构后生成')
      : isScene
        ? (sceneFieldCount() ? sceneFieldCount() + '/5 字段 · ' + sceneFmt : '0/5 字段 · 填写场景结构后生成')
      : (r.tags ? words + ' 词 · 约 ' + Math.round(words * 1.35) + ' tokens · ' + r.tags.length + ' 字符' : '0 词');

  const zhEl = $('#zh');
  zhEl.readOnly = isVideo || isDrama;
  zhEl.classList.toggle('tall', isDrama);
  if (!zhEl.dataset.edited || isVideo || isDrama) {
    zhEl.value = r.zh || '';
    zhEl.placeholder = isDrama ? '选择或填写一个镜头后，这里显示可直接生成的 H3 提示词' : isVideo ? '结构摘要会在这里显示' : isScene ? '场景结构摘要会在这里显示' : '选择几个选项试试（可手动输入）';
  }
  document.querySelectorAll('[data-count]').forEach(el => {
    const bk = el.dataset.count;
    const groups = M.groups.filter(g => g.block === bk);
    const n = groups.filter(g => hasSel(app[mode].sel[g.id])).length;
    el.textContent = n + ' / ' + groups.length;
  });

  LS.set(LS_KEY, JSON.stringify({ mode, app }));
  syncSelUI();
  renderRail();
  updateShotBrowser();
  renderValidation();
  renderH3();
}

/* ================= 模式切换 ================= */
function switchMode(m, silent){
  if (!MODES[m]) return;
  mode = m;
  activeRailId = '';
  const isDrama = m === 'drama';
  const isVideo = m === 'video';
  renderTabs();
  renderExtras();
  renderBlocks();
  clearEditedOutput();
  $('#dramaWrap').hidden = !isDrama;
  $('#extras').style.display = (isDrama || !$('#extras').children.length) ? 'none' : '';
  $('#blocks').style.display = (isDrama || !$('#blocks').children.length) ? 'none' : '';
  setOutTab(isDrama ? 'h3' : 'episode');
  const studioBtn = $('#btnStudio');
  if (studioBtn) studioBtn.style.display = isDrama ? '' : 'none';
  const aiBtn = $('#btnAIGenerate');
  const aiInput = $('#aiIdea');
  if (aiBtn && aiInput){
    aiBtn.innerHTML = '<i class="ic ic-sparkles"></i>' + (isDrama ? '聊聊想法' : isVideo ? 'AI 填表' : 'AI 搭配');
    aiInput.placeholder = isDrama
      ? '一句话描述你的短剧，先聊聊再生成'
      : isVideo
        ? '描述一个画面，例如：雨夜巷口，女人撑伞回头'
        : mode === 'scene'
          ? '描述一个场景，例如：雨夜旧城巷口，湿漉漉的石板路'
          : '描述一个人物，例如：冷酷女杀手，黑色短发';
  }
  $('#zh').classList.toggle('tall', isDrama);
  if (isDrama) renderDrama();
  syncSelects();
  update();
  renderValidation();
  if (!silent) LS.set(LS_KEY, JSON.stringify({ mode, app }));
}

/* ================= 交互 ================= */
function setSelection(m, map){
  const M = MODES[m];
  M.groups.forEach(g => { app[m].sel[g.id] = []; });
  Object.keys(map || {}).forEach(id => {
    const g = groupOf(m, id);
    if (!g) return;
    const raw = map[id], vals = Array.isArray(raw) ? raw : [raw], idxs = [];
    vals.forEach(v => {
      let i = -1;
      if (typeof v === 'number') i = (v >= 0 && v < g.opts.length) ? v : -1;
      else i = idxOf(m, id, v);
      if (i >= 0 && idxs.indexOf(i) < 0) idxs.push(i);
    });
    if (idxs.length) app[m].sel[id] = idxs.sort((a, b) => a - b);
  });
  syncSelects();
}

function portraitValues(groupId){
  const picked = selArr(app.portrait.sel[groupId]);
  const group = groupOf('portrait', groupId);
  return picked.map(i => group && group.opts[i]).filter(Boolean);
}

function portraitSummary(){
  const zhFirst = id => {
    const list = portraitValues(id);
    return list.length ? cleanOptionText(list[0][0]) : '';
  };
  const unique = list => list.filter((value, index) => value && list.indexOf(value) === index);
  const enAll = (ids, limit) => {
    const out = [];
    ids.forEach(id => portraitValues(id).forEach(item => {
      if (item[1] && out.indexOf(item[1]) < 0) out.push(item[1]);
    }));
    return out.slice(0, limit || 8).join(', ');
  };
  const ageText = zhFirst('lib_age');
  const subject = unique([
    ageText === '单人' ? '' : ageText,
    zhFirst('lib_job'), zhFirst('lib_face'), zhFirst('lib_hair'), zhFirst('lib_body')
  ]).slice(0, 4).join('，') ||
    '当前人物';
  const outfit = unique([zhFirst('lib_clothes'), zhFirst('lib_uniform'), zhFirst('lib_traditional')]).join('，');
  const action = unique([zhFirst('lib_pose'), zhFirst('lib_expression'), zhFirst('lib_gaze'), zhFirst('lib_interact')]).join('，');
  const scene = unique([
    zhFirst('lib_scenario'), zhFirst('lib_city'), zhFirst('lib_nature'), zhFirst('lib_outdoor'),
    zhFirst('lib_interior'), zhFirst('lib_background')
  ]).slice(0, 3).join('，');
  const style = unique([zhFirst('lib_genre'), zhFirst('lib_effect'), zhFirst('lib_lighting')]).join('，');
  const tags = enAll([
    'lib_quality', 'lib_lighting', 'lib_genre', 'lib_effect', 'lib_city', 'lib_nature',
    'lib_outdoor', 'lib_background', 'lib_clothes', 'lib_pose', 'lib_hair'
  ], 12);
  return { subject, outfit, action, scene, style, tags, hasSelection: countOf('portrait').sel > 0 };
}

function toast(msg){
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 1700);
}

async function copyText(text){
  if (!text) { toast('还没有内容可复制'); return; }
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch (err) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand('copy') === true; } catch (e) { ok = false; }
    ta.remove();
  }
  toast(ok ? '已复制到剪贴板' : '复制失败，请手动选中文本复制');
}

function currentProjectName(){
  const title = app.drama && String(app.drama.title || '').trim();
  return title && title !== '未命名短剧'
    ? title
    : String(projectMeta.name || '').trim() || '未命名短剧';
}

function getProjectMeta(){
  const drama = app.drama || {};
  return {
    name: currentProjectName(),
    model: 'MiniMax H3',
    duration: Number(projectMeta.duration) || 10,
    ratio: drama.ratio || projectMeta.ratio || '竖屏',
  };
}

function applyProjectMeta(meta){
  if (!meta) return;
  if (meta.name) projectMeta.name = String(meta.name);
  if (meta.model) projectMeta.model = String(meta.model);
  if (meta.duration) projectMeta.duration = Number(meta.duration) || 10;
  if (meta.ratio) projectMeta.ratio = meta.ratio === '横屏' ? '横屏' : '竖屏';
  LS.set(LS_PROJECT_META, JSON.stringify(projectMeta));
}

function restoreProjectMeta(){
  let saved = null;
  try { saved = JSON.parse(LS.get(LS_PROJECT_META) || 'null'); } catch (e) {}
  applyProjectMeta(saved || projectMeta);
  syncProjectMetaWithDrama();
}

function syncProjectMetaWithDrama(){
  if (!app.drama) return;
  projectMeta.name = currentProjectName();
  projectMeta.ratio = app.drama.ratio || projectMeta.ratio;
  LS.set(LS_PROJECT_META, JSON.stringify(getProjectMeta()));
}

function validationIssues(){
  const issues = [];
  if (mode === 'drama') return dramaValidationIssues();
  const r = MODES[mode].compose();
  const text = (r.tags || '') + '\n' + (r.zh || '');
  if (!text.trim()) return [{ level:'error', text:'还没有生成内容。', target:'extras-card' }];
  if (mode === 'video' && (app.video.extras.format || '') === 'h3'){
    ['integrated_multimodal_description:', 'overall_soundscape:', 'non_diegetic_music:'].forEach(field => {
      if (text.indexOf(field) < 0) issues.push({ level:'error', text:'缺少 H3 字段：' + field, target:'extras-card' });
    });
  }
  if (mode === 'video'){
    const v = app.video.extras;
    if (!String(v.v_subject || '').trim()) issues.push({ level:'error', text:'视频缺少主体，模型不知道要拍谁 / 拍什么。', target:'extras-card' });
    if (!String(v.v_action || '').trim()) issues.push({ level:'warn', text:'动作与变化为空，画面容易变成静止图。', target:'extras-card' });
    if (!String(v.v_setting || '').trim()) issues.push({ level:'warn', text:'场景与道具为空，背景随机性会变大。', target:'extras-card' });
    if (!String(v.v_camera || '').trim()) issues.push({ level:'warn', text:'镜头与运镜为空，景别和运动不可控。', target:'extras-card' });
    if (!String(v.v_sound || '').trim()) issues.push({ level:'warn', text:'声音设计为空，H3 会自动补环境声。', target:'extras-card' });
    const rawDur = Number(v.v_duration);
    if (!Number.isFinite(rawDur) || rawDur < 4 || rawDur > 10) issues.push({ level:'error', text:'时长需要在 4–10 秒之间。', target:'extras-card' });
    const setting = String(v.v_setting || ''), lighting = String(v.v_lighting || '');
    const dayWord = /白天|正午|日光|清晨|阳光/.test(setting);
    const nightWord = /夜|霓虹|昏暗|月光|暗光/.test(lighting);
    if (dayWord && nightWord) issues.push({ level:'warn', text:'场景写的是白天，光影却写了夜景光源，两处可能矛盾。', target:'extras-card' });
    const subject = String(v.v_subject || '');
    const maleWord = /男人|男性|男子|他/.test(subject);
    const femaleWord = /女人|女性|女子|她/.test(subject);
    if (maleWord && femaleWord) issues.push({ level:'warn', text:'主体里同时出现男性和女性描述，主体可能不明确。', target:'extras-card' });
  }
  if (mode === 'scene'){
    const s = app.scene.extras;
    if (!String(s.s_setting || '').trim() && !r.tags) issues.push({ level:'warn', text:'场景环境与标签都为空，出图内容不可控。', target:'extras-card' });
    if (!String(s.s_lighting || '').trim()) issues.push({ level:'warn', text:'光影为空，场景时间和氛围不明确。', target:'extras-card' });
  }
  const words = text.trim().split(/[\s,，。]+/).filter(Boolean).length;
  if (words < 6) issues.push({ level:'warn', text:'内容偏短，模型和结果容易受随机性影响。' });
  if (!issues.length) issues.push({ level:'ok', text:'内容已就绪，可复制或导出。' });
  return issues;
}

function renderValidation(){
  const host = $('#validationList');
  const pill = $('#validationPill');
  if (!host || !pill) return;
  const issues = validationIssues();
  const errors = issues.filter(i => i.level === 'error').length;
  const warns = issues.filter(i => i.level === 'warn').length;
  pill.textContent = errors ? errors + ' 个错误' : warns ? warns + ' 个提醒' : '通过';
  pill.style.color = errors ? 'var(--rose)' : warns ? 'var(--amber)' : 'var(--green)';
  const groups = [
    { level:'error', label:'阻断' },
    { level:'warn', label:'建议' },
    { level:'ok', label:'通过' }
  ].map(group => {
    const list = issues.filter(i => i.level === group.level);
    if (!list.length) return '';
    return '<div class="validation-group">' +
      '<div class="validation-group-head ' + group.level + '"><i class="v-dot"></i>' + group.label + ' · ' + list.length + '</div>' +
      '<ul class="validation-list">' + list.map(i =>
        '<li class="' + i.level + '"' + (i.target ? ' data-issue-target="' + esc(i.target) + '"' : '') + '>' +
          '<i class="v-dot"></i><span class="v-text">' + esc(i.text) + '</span></li>'
      ).join('') + '</ul></div>';
  }).join('');
  host.innerHTML = groups;
}

function currentProjectRecord(){
  return {
    id: currentProjectId || ('p' + Date.now()),
    name: currentProjectName(),
    meta: getProjectMeta(),
    savedAt: Date.now(),
    state: JSON.parse(JSON.stringify({ mode: 'drama', app })),
    studio: typeof window.stStudioBundle === 'function' ? window.stStudioBundle() : null
  };
}

function loadProjects(){
  try { return JSON.parse(LS.get(LS_PROJECTS) || '[]'); } catch (e) { return []; }
}

function saveProjects(list){
  return LS.set(LS_PROJECTS, JSON.stringify((list || []).slice(0, 50)));
}

function saveCurrentProject(){
  const list = loadProjects();
  const record = currentProjectRecord();
  const meta = record.meta;
  projectMeta.name = record.name;
  const idx = list.findIndex(p => p.id === currentProjectId);
  if (idx >= 0){
    record.id = list[idx].id;
    list[idx] = record;
  } else {
    if (list.length >= 50){
      toast('项目已满 50 个，先删掉不用的再保存');
      return false;
    }
    setCurrentProjectId(record.id);
    list.unshift(record);
  }
  if (!saveProjects(list)){
    toast('保存失败：浏览器存储已满，请先导出 JSON 备份');
    return false;
  }
  renderProjects();
  LS.set(LS_PROJECT_META, JSON.stringify(projectMeta));
  toast('已保存项目：' + meta.name);
  return true;
}

function loadProject(record){
  if (!record || !record.state) return;
  setCurrentProjectId(record.id);
  resetModeState('portrait');
  resetModeState('scene');
  resetModeState('video');
  app.drama = dramaDefaultState();
  applyProjectMeta(record.meta || {});
  record.state.app && Object.keys(record.state.app).forEach(k => {
    if (!app[k]) return;
    const src = record.state.app[k];
    if (src.sel) app[k].sel = JSON.parse(JSON.stringify(src.sel));
    if (src.extras) app[k].extras = JSON.parse(JSON.stringify(src.extras));
    if (src.toggles) app[k].toggles = JSON.parse(JSON.stringify(src.toggles));
  });
  if (record.state.app && record.state.app.drama){
    app.drama = normalizeDrama(record.state.app.drama);
  }
  let studioAdded = 0;
  if (record.studio && typeof window.stRestoreBundle === 'function'){
    studioAdded = window.stRestoreBundle(record.studio) || 0;
  }
  mode = 'drama';
  projectMeta.name = currentProjectName();
  projectMeta.ratio = app.drama.ratio || projectMeta.ratio;
  LS.set(LS_PROJECT_META, JSON.stringify(getProjectMeta()));
  LS.set(LS_KEY, JSON.stringify({ mode, app }));
  switchMode(mode, true);
  renderProjects();
  toast('已载入：' + record.name + (studioAdded ? '（并入 ' + studioAdded + ' 条资产 / 模板）' : ''));
}

function renderProjects(){
  const host = $('#projectList');
  if (!host) return;
  const list = loadProjects();
  host.innerHTML = list.map((p, i) => {
    const meta = p.meta || {};
    const drama = p.state && p.state.app && p.state.app.drama;
    const date = new Date(p.savedAt || Date.now());
    const detail = drama
      ? [drama.genre || '短剧', (Array.isArray(drama.episodes) ? drama.episodes.length : 0) + ' 集', drama.ratio || meta.ratio || '竖屏'].join(' · ')
      : [(MODES[p.state && p.state.mode] || {}).name || '项目', meta.ratio || '竖屏'].join(' · ');
    return '<div class="project-card-row' + (p.id === currentProjectId ? ' active' : '') + '">' +
      '<div class="pcr-main" data-project="' + i + '" title="载入项目"><b>' + esc(p.name) + '</b>' +
      '<span title="保存于 ' + date.toLocaleDateString('zh-CN') + '">' + esc(detail) + '</span></div>' +
      '<div class="pcr-actions"><button class="mini" data-project-copy="' + i + '" title="复制项目">复制</button>' +
      '<button class="mini" data-project-del="' + i + '" title="删除项目">×</button></div></div>';
  }).join('');
}

function exportProjectJson(){
  const record = currentProjectRecord();
  const blob = new Blob([JSON.stringify(record, null, 2)], { type:'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (record.name || 'project').replace(/[\\/:*?"<>|]/g, '_') + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
  toast('已导出项目 JSON');
}

async function importProjectJson(file){
  if (!file) return;
  try {
    const record = JSON.parse(await file.text());
    if (!record.state || !MODES[record.state.mode]) throw new Error('project schema');
    applyProjectMeta(record.meta || {});
    loadProject(record);
    saveCurrentProject();
  } catch (e) {
    toast('导入失败：不是有效的项目 JSON');
  }
}

function downloadTxt(){
  if (mode === 'drama'){
    const title = String(app.drama.title || '短剧').replace(/[\\/:*?"<>|]/g, '_');
    const content = dramaExportText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = title + '-H3.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
    toast('已导出整部短剧');
    return;
  }
  const r = MODES[mode].compose();
  const head = '【模式】' + MODES[mode].name + '（' + MODES[mode].sub + '）\n' +
    '\n';
  const content = mode === 'video'
    ? head + '【视频提示词】\n' + (r.tags || '') + '\n\n【结构摘要】\n' + (r.zh || '') + '\n'
    : mode === 'scene'
      ? head + '【场景出图提示词】\n' + (r.tags || '') + '\n\n【结构摘要】\n' + (r.zh || '') + '\n'
    : head +
      '【英文标签】\n' + (r.tags || '') + '\n\n' +
      '【中文描述】\n' + (r.zh || '') + '\n';
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'prompt-' + mode + '-' + new Date().toISOString().slice(0, 10) + '.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
  toast('已导出 TXT');
}

/* ================= 镜头语言数据 ================= */
const SB_SIZE = [
  /* dur 是 H3 单段可用区间：每段至少 4 秒，所以越近的景别越靠 4–6 秒，越远的越能拉长 */
  { zh:'大远景', en:'Extreme wide shot', range:'人物极小，环境占主体', effect:'交代世界规模与全貌，孤独 / 渺小 / 史诗感', dur:[6,12],  ex:'大远景，一个人站在空旷的盐湖上，天空占画面大半。' },
  { zh:'远景',   en:'Wide shot',         range:'人物全身 + 大量环境', effect:'建立人物与环境的关系，看清空间方位',     dur:[6,12],  ex:'远景，她独自站在雾中的站台，铁轨伸向远处。' },
  { zh:'全景',   en:'Full shot',         range:'人物从头到脚完整入画', effect:'看清全身动作和姿态，不强调表情',         dur:[5,10],  ex:'全景，她从椅子上站起，伸了个懒腰。' },
  { zh:'中景',   en:'Medium shot',       range:'人物腰部以上',       effect:'兼顾表情和手势，对话的万能景别',           dur:[4,8],   ex:'中景，腰部以上，她放下杯子转身看向门口。' },
  { zh:'近景',   en:'Medium close-up',   range:'人物胸部以上',       effect:'表情清晰仍带环境，拉近心理距离',           dur:[4,7],   ex:'近景，胸部以上，她眼里泛起泪光。' },
  { zh:'特写',   en:'Close-up',          range:'面部或某个局部',     effect:'放大细节和情绪，逼观众注视，背景虚化',     dur:[4,6],   ex:'特写，她颤抖的手指紧紧握着那封信。' },
  { zh:'大特写', en:'Extreme close-up',  range:'眼睛、嘴唇、指尖等极局部', effect:'极致细节，紧张 / 亲密 / 感官冲击',   dur:[4,5],   ex:'大特写，她的眼睛，瞳孔里映着跳动的火光。' }
];

const SB_MOVE = [
  { zh:'推近',   en:'Push In',   cam:'是，整体前移',       effect:'拉近主体，聚焦、强调、进入情绪', dur:[2,4],   verb:'推进', ex:'镜头缓慢推近到她手中的信，停在颤抖的手指上。' },
  { zh:'拉远',   en:'Pull Out',  cam:'是，整体后移',       effect:'揭示环境关系，收尾、疏离',       dur:[2,4],   verb:'拉远', ex:'镜头从她的脸缓缓拉远，露出身后空荡的车站。' },
  { zh:'变焦推', en:'Zoom In',   cam:'否，只变焦距',       effect:'机位不动画面放大，空间感被压平', dur:[1,2],   ex:'镜头不动，焦距缓缓放大她的脸，背景被压平。' },
  { zh:'变焦拉', en:'Zoom Out',  cam:'否，只变焦距',       effect:'视野变宽、背景信息增多，抽离感', dur:[1,2],   ex:'镜头不动，焦距拉宽，人变小、背景变多。' },
  { zh:'左摇',   en:'Pan Left',  cam:'否，镜头水平转',     effect:'原地扫视环境，视线横向移动',     dur:[1.5,3], verb:'向左摇', ex:'镜头快速大幅度向左摇，露出敞开的门。' },
  { zh:'右摇',   en:'Pan Right', cam:'否，镜头水平转',     effect:'原地扫视环境，视线横向移动',     dur:[1.5,3], verb:'向右摇', ex:'镜头向右摇，带出窗外的夜色。' },
  { zh:'左移',   en:'Truck Left', cam:'是，机位平移',      effect:'产生视差和纵深感，比摇更有穿行感', dur:[2,4], verb:'向左横移', ex:'镜头向左横移，掠过一排柱子，露出后面的走廊。' },
  { zh:'右移',   en:'Truck Right', cam:'是，机位平移',     effect:'产生视差和纵深感',               dur:[2,4],   verb:'向右横移', ex:'镜头向右横移，跟随她走出门框。' },
  { zh:'上摇',   en:'Tilt Up',   cam:'否，镜头垂直转',     effect:'从下往上审视主体，揭示高度',     dur:[1.5,3], verb:'上摇', ex:'镜头从她的脚缓缓上摇到脸。' },
  { zh:'下摇',   en:'Tilt Down', cam:'否，镜头垂直转',     effect:'从上往下审视主体，揭示细节',     dur:[1.5,3], verb:'下摇', ex:'镜头从上方的吊灯下摇到桌面。' },
  { zh:'升',     en:'Pedestal Up', cam:'是，机位垂直移动', effect:'改变视点高度，透视不变',         dur:[2,3],   verb:'升高', ex:'镜头从她腰部的高度缓缓升到眼睛的高度。' },
  { zh:'降',     en:'Pedestal Down', cam:'是，机位垂直移动', effect:'降低视点，配合揭示',           dur:[2,3],   verb:'降低', ex:'镜头从眼睛的高度降到桌面。' },
  { zh:'环绕',   en:'Arc Shot',  cam:'是，绕主体走弧线',   effect:'展示立体感和背景视差，英雄镜头', dur:[3,6],   verb:'以稳定距离顺时针环绕 90°', ex:'镜头以稳定距离绕着她转，背景在身后流动。' },
  { zh:'跟随',   en:'Tracking Shot', cam:'是，跟着主体',   effect:'与主体同步移动，沉浸感强',       dur:[3,6],   verb:'跟随', ex:'镜头跟着她沿走廊往前走。' },
  { zh:'固定',   en:'Static Shot', cam:'否',               effect:'稳定客观，画面内动作成为唯一变化', dur:[2,5], amp:false, verb:'固定', ex:'镜头保持不动，她走出画面。' },
  { zh:'晃动手持', en:'Handheld', cam:'是',                effect:'纪实感、紧张、失控，要限定幅度', dur:[1,3],   full:'镜头轻微晃动，带手持感，但主体保持清晰稳定', ex:'镜头轻微晃动，带手持感。' },
  { zh:'POV',    en:'Point of View', cam:'是，等同角色眼睛', effect:'强代入感，观众成为角色',       dur:[2,4],   full:'镜头贴合角色视线', ex:'从她的眼睛看出去，走廊在前方延伸。' },
  { zh:'滚转',   en:'Roll',      cam:'是，绕光轴旋转',     effect:'倾斜、眩晕、失衡',               dur:[1.5,3], full:'镜头绕光轴缓缓顺时针倾斜，画面失去水平', ex:'镜头缓缓顺时针倾斜，画面失去水平。' },
  { zh:'过肩',   en:'Over-the-shoulder', cam:'机位越肩', adv:true, effect:'建立对话双方的空间关系，代入感强', dur:[2,4], full:'从过肩位置拍，越过肩膀看到对面的人', ex:'从 A 的肩膀后方拍，越过肩膀看到桌子对面的 B。' },
  { zh:'遮挡揭示', en:'Wipe reveal', cam:'是，侧移', adv:true, effect:'掠过遮挡物露出新场景，转场自然', dur:[2,3], full:'镜头沿墙面侧移，掠过前景遮挡物，露出后面的场景', ex:'镜头沿墙面侧移，掠过柱子，露出后面的街道。' },
  { zh:'焦点转移', en:'Rack focus', cam:'否，只变焦点', adv:true, effect:'焦点从前景移到背景，引导注意力', dur:[1.5,3], full:'焦点从前景缓缓移到背景', ex:'焦点从前景的咖啡杯，慢慢移到窗边的人身上。' },
  { zh:'低角度仰拍', en:'Low angle', cam:'机位贴地', adv:true, effect:'主体高大、压迫感或英雄感', dur:[2,3], full:'镜头贴近地面向上仰拍', ex:'镜头贴近积水的路面，仰拍他踩碎倒影。' },
  { zh:'高角度俯拍', en:'High angle', cam:'机位抬高', adv:true, effect:'主体渺小、被审视，或交代全局', dur:[2,4], full:'从高处向下俯拍', ex:'从高处俯拍，人物在画面里很小。' },
  { zh:'子弹时间', en:'Bullet time', cam:'时间凝固', adv:true, effect:'时间近乎凝固、镜头绕行，视觉冲击强', dur:[2,5], full:'时间流速降至八分之一，镜头绕行，动作逐帧分解', ex:'时间流速降至八分之一，玻璃碎片悬浮静止。' }
];

function sbSize(zh){ return SB_SIZE.filter(function(s){ return s.zh === zh; })[0] || null; }
function sbMove(zh){ return SB_MOVE.filter(function(m){ return m.zh === zh; })[0] || null; }

function fmtTC(sec){
  const m = Math.floor(sec / 60 + 1e-9);
  const s = sec - m * 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(3);
}
function movePhrase(s){
  const m = sbMove(s.move);
  if (!m) return '';
  if (m.full) return m.full;
  const amp = (m.amp === false) ? '' : (s.amp || '');
  const fast = (s.amp || '').indexOf('快速') >= 0;
  if (m.zh === '变焦推') return '镜头不动，焦距' + (fast ? '快速' : '缓缓') + '放大';
  if (m.zh === '变焦拉') return '镜头不动，焦距' + (fast ? '快速' : '缓缓') + '拉宽';
  if (m.zh === '环绕'){
    const arc = (s.arc || '顺时针 90°').trim();
    const parts = arc.match(/^(\S+)\s*(\d+°)$/);
    return '镜头以稳定距离' + (parts ? parts[1] + '环绕 ' + parts[2] : arc);
  }
  return '镜头' + amp + (m.verb || m.zh);
}

/* ================= 速查表抽屉 ================= */
function refSizeRows(){
  return SB_SIZE.map(function(s){
    return '<tr><td class="nw"><b>' + s.zh + '</b></td><td class="en">' + s.en + '</td><td>' + s.range + '</td><td>' + s.effect +
      '</td><td class="d">' + s.dur[0] + '–' + s.dur[1] + ' 秒</td><td>' + s.ex +
      '<br><button class="ref-apply" data-apply="size|' + s.zh + '">套用到短剧镜头</button></td></tr>';
  }).join('');
}
function refMoveRows(list){
  return list.map(function(m){
    return '<tr><td class="nw"><b>' + m.zh + '</b></td><td class="en">' + m.en + '</td><td>' + m.cam + '</td><td>' + m.effect +
      '</td><td class="d">' + m.dur[0] + '–' + m.dur[1] + ' 秒</td><td>' + m.ex +
      '<br><button class="ref-apply" data-apply="move|' + m.zh + '">套用到短剧镜头</button></td></tr>';
  }).join('');
}

const REF_SVG_SIZE =
'<svg viewBox="0 0 680 200" class="ref-svg" role="img">' +
'<defs>' +
'<clipPath id="rc1"><rect x="40" y="40" width="90" height="90" rx="4"/></clipPath>' +
'<clipPath id="rc2"><rect x="142" y="40" width="90" height="90" rx="4"/></clipPath>' +
'<clipPath id="rc3"><rect x="244" y="40" width="90" height="90" rx="4"/></clipPath>' +
'<clipPath id="rc4"><rect x="346" y="40" width="90" height="90" rx="4"/></clipPath>' +
'<clipPath id="rc5"><rect x="448" y="40" width="90" height="90" rx="4"/></clipPath>' +
'<clipPath id="rc6"><rect x="550" y="40" width="90" height="90" rx="4"/></clipPath>' +
'</defs>' +
'<rect x="40" y="40" width="90" height="90" rx="4" fill="#444441" stroke="#B4B2A9"/>' +
'<rect x="142" y="40" width="90" height="90" rx="4" fill="#444441" stroke="#B4B2A9"/>' +
'<rect x="244" y="40" width="90" height="90" rx="4" fill="#444441" stroke="#B4B2A9"/>' +
'<rect x="346" y="40" width="90" height="90" rx="4" fill="#444441" stroke="#B4B2A9"/>' +
'<rect x="448" y="40" width="90" height="90" rx="4" fill="#444441" stroke="#B4B2A9"/>' +
'<rect x="550" y="40" width="90" height="90" rx="4" fill="#444441" stroke="#B4B2A9"/>' +
'<g clip-path="url(#rc1)" fill="#85B7EB"><circle cx="85" cy="112" r="2.5"/><rect x="82" y="116" width="6" height="10" rx="2"/></g>' +
'<g clip-path="url(#rc2)" fill="#85B7EB"><circle cx="187" cy="66" r="6"/><rect x="178" y="74" width="18" height="50" rx="6"/></g>' +
'<g clip-path="url(#rc3)" fill="#85B7EB"><circle cx="289" cy="58" r="9"/><rect x="273" y="70" width="32" height="58" rx="10"/></g>' +
'<g clip-path="url(#rc4)" fill="#85B7EB"><circle cx="391" cy="62" r="15"/><rect x="365" y="80" width="52" height="55" rx="15"/></g>' +
'<g clip-path="url(#rc5)" fill="#85B7EB"><rect x="458" y="106" width="70" height="34" rx="18"/><circle cx="493" cy="83" r="26"/></g>' +
'<g clip-path="url(#rc6)" fill="#85B7EB"><ellipse cx="595" cy="85" rx="40" ry="46"/><ellipse cx="582" cy="80" rx="8" ry="5" fill="#444441"/><ellipse cx="608" cy="80" rx="8" ry="5" fill="#444441"/><circle cx="582" cy="80" r="2.5" fill="#85B7EB"/><circle cx="608" cy="80" r="2.5" fill="#85B7EB"/></g>' +
[[85,'大远景','Extreme wide'],[187,'全景','Full shot'],[289,'中景','Medium shot'],[391,'近景','Medium close'],[493,'特写','Close-up'],[595,'大特写','Extreme close']]
  .map(function(a){
    return '<text x="' + a[0] + '" y="152" text-anchor="middle" font-size="12.5" fill="#D3D1C7">' + a[1] + '</text>' +
           '<text x="' + a[0] + '" y="170" text-anchor="middle" font-size="10.5" fill="#B4B2A9">' + a[2] + '</text>';
  }).join('') +
'</svg>';

const REF_SVG_MOVE =
'<svg viewBox="0 0 680 300" class="ref-svg" role="img">' +
'<defs><marker id="rar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
'<path d="M2 1L8 5L2 9" fill="none" stroke="#9FE1CB" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>' +
'<rect x="40" y="30" width="180" height="100" rx="8" fill="#2C2C2A" stroke="#5F5E5A"/>' +
'<rect x="250" y="30" width="180" height="100" rx="8" fill="#2C2C2A" stroke="#5F5E5A"/>' +
'<rect x="460" y="30" width="180" height="100" rx="8" fill="#2C2C2A" stroke="#5F5E5A"/>' +
'<rect x="40" y="170" width="180" height="100" rx="8" fill="#2C2C2A" stroke="#5F5E5A"/>' +
'<rect x="250" y="170" width="180" height="100" rx="8" fill="#2C2C2A" stroke="#5F5E5A"/>' +
'<rect x="460" y="170" width="180" height="100" rx="8" fill="#2C2C2A" stroke="#5F5E5A"/>' +
'<circle cx="130" cy="80" r="18" fill="#85B7EB"/>' +
'<path d="M70 80 L103 80" fill="none" stroke="#9FE1CB" stroke-width="1.5" marker-end="url(#rar)"/>' +
'<circle cx="340" cy="80" r="18" fill="#85B7EB"/>' +
'<path d="M370 80 L402 80" fill="none" stroke="#9FE1CB" stroke-width="1.5" marker-end="url(#rar)"/>' +
'<rect x="532" y="52" width="36" height="56" rx="4" fill="#85B7EB"/>' +
'<path d="M480 108 L560 108" fill="none" stroke="#9FE1CB" stroke-width="1.5" marker-end="url(#rar)"/>' +
'<circle cx="130" cy="220" r="18" fill="#85B7EB"/>' +
'<path d="M130 258 L130 195" fill="none" stroke="#9FE1CB" stroke-width="1.5" marker-end="url(#rar)"/>' +
'<circle cx="340" cy="220" r="16" fill="#85B7EB"/>' +
'<path d="M290 220 A50 28 0 1 1 352 247" fill="none" stroke="#9FE1CB" stroke-width="1.5" marker-end="url(#rar)"/>' +
'<rect x="532" y="192" width="36" height="56" rx="4" fill="#85B7EB"/>' +
'<path d="M480 168 Q550 148 620 168" fill="none" stroke="#9FE1CB" stroke-width="1.5" marker-end="url(#rar)"/>' +
[[130,'推近 Push in'],[340,'拉远 Pull out'],[550,'左摇 Pan left'],[130,'上升 Pedestal up'],[340,'环绕 Arc shot'],[550,'右移 Truck right']]
  .map(function(a, i){
    const y = i < 3 ? 148 : 288;
    return '<text x="' + a[0] + '" y="' + y + '" text-anchor="middle" font-size="12.5" fill="#D3D1C7">' + a[1] + '</text>';
  }).join('') +
'</svg>';

function renderRef(){
  const body = $('#refBody');
  body.innerHTML =
  '<div class="ref-sec" data-q="原则 景别 运镜 切镜 底层">' +
    '<div class="ref-box key"><b>三条底层原则</b><ul>' +
    '<li><b>景别</b>决定「看多少」——控制信息量和情绪距离。</li>' +
    '<li><b>运镜</b>决定「怎么动」——控制视线引导和空间感。</li>' +
    '<li><b>切镜</b>只在场景 / 主体 / 时间真的变了才用；只是远近或角度变了，写运镜，别写切。</li>' +
    '</ul></div>' +
  '</div>' +
  '<div class="ref-sec" data-q="时长 几秒 镜头数量 多少">' +
    '<div class="ref-box"><b>一条镜头写几秒</b><ul>' +
    '<li>下表时长是单镜头常规区间，不是硬规定：景别越宽停留越久（大远景 3–5 秒），越紧越短（大特写 0.5–1.5 秒）。</li>' +
    '<li>运镜幅度越大、路径越长，给的时间越多：环绕 / 跟随 3–6 秒，变焦 1–2 秒就够。</li>' +
    '<li>一条镜头只做一件事。要连着换两三个动作，用时间码分段，别塞进同一句。</li>' +
    '<li>一条 10 秒视频通常是 3–4 个镜头，平均每个 2.5 秒；台词镜头可按句子长度放宽到 3–4 秒。</li>' +
    '</ul></div>' +
  '</div>' +
  '<div class="ref-sec" data-q="景别 取景 大远景 远景 全景 中景 近景 特写 大特写">' +
    '<h3>一、景别：看多少 <span>7 级 · 可套用到短剧镜头</span></h3>' +
    '<table class="ref-ta"><tr><th>景别</th><th>英文</th><th>画面范围</th><th>作用与效果</th><th>一般时长</th><th>写法示例</th></tr>' + refSizeRows() + '</table>' +
    REF_SVG_SIZE +
  '</div>' +
  '<div class="ref-sec" data-q="运镜 推近 拉远 变焦 摇 移 升降 环绕 跟随 固定 手持">' +
    '<h3>二、运镜：怎么动 <span>运动类型 + 幅度 + 速度</span></h3>' +
    '<p style="font-size:12px;color:#a8adb8;margin:0 0 4px">官方把运镜拆成三个维度：运动类型 + 幅度 + 速度。幅度（小 / 大）和速度（慢 / 快）只在有意义时写，中等默认可省略。</p>' +
    '<table class="ref-ta"><tr><th>运镜</th><th>英文</th><th>机位</th><th>作用与效果</th><th>一般时长</th><th>写法示例</th></tr>' +
      refMoveRows(SB_MOVE.filter(function(m){ return !m.adv; })) + '</table>' +
    REF_SVG_MOVE +
    '<h3 style="margin-top:16px">进阶 / 机位 <span>网上项目常用</span></h3>' +
    '<table class="ref-ta"><tr><th>名称</th><th>英文</th><th>机位</th><th>作用与效果</th><th>一般时长</th><th>写法示例</th></tr>' +
      refMoveRows(SB_MOVE.filter(function(m){ return m.adv; })) + '</table>' +
  '</div>' +
  '<div class="ref-sec" data-q="写作 技巧 锚点 终点 时间节点 多段 推近 环绕">' +
    '<h3>三、把写法写稳 <span>三条实测技巧 · 可直接抄进短剧镜头</span></h3>' +
    '<div class="ref-box"><b>① 景别和运镜合在一条镜头里</b>' +
      '<pre>中景，一个女人站在灶台前。镜头缓慢小幅度推近，推到她翻动炒锅的双手特写，蒸汽在镜头和光之间升起。</pre>' +
      '起点（中景）→ 运镜（推近）→ 终点（特写）→ 细节（蒸汽），一条镜头里既有景别变化又有方向，模型执行最稳。</div>' +
    '<div class="ref-box"><b>② 运镜要给终点锚点</b>' +
      '<pre>不要：镜头推近。\n要：镜头缓慢推近到她手中的信，最后停在她颤抖的手指上。</pre>' +
      '环绕同理：标清方向和角度（「顺时针环绕 180°，保持中景」）。短剧镜头里有单独的环绕方向 / 角度选项。</div>' +
    '<div class="ref-box"><b>③ 多段运镜带时间节点</b>' +
      '<pre>0–2 秒：中景缓慢推近到角色肩部；\n2–5 秒：以肩为轴心逆时针环绕 90°，背景枝叶掠过画面；\n5–6 秒：镜头骤停，人物瞳孔反光中映出远处火光。</pre>' +
      '一条镜头换两次以上运动，用时间码分段比笼统写「先…再…」可靠得多。</div>' +
  '</div>' +
  '<div class="ref-sec" data-q="切镜 跳 硬切 防跳 视角">' +
    '<h3>四、切镜 vs 运镜 <span>防跳的关键</span></h3>' +
    '<div class="ref-box key"><b>官方原话</b>：一个切镜应该带来主体、空间、状态、视角或时间上的新信息。如果只是距离或角度变化，优先用镜头运动。</div>' +
    '<table class="ref-ta"><tr><th>情况</th><th>该怎么写</th><th>结果</th></tr>' +
    '<tr><td class="nw">只是从特写变全身</td><td>写「镜头逐渐拉远成全身」，不加切镜词</td><td>连续、不跳</td></tr>' +
    '<tr><td class="nw">只是换个角度</td><td>写「镜头绕过她的侧面」，不加切镜词</td><td>连续、不跳</td></tr>' +
    '<tr><td class="nw">近景别之间换视角</td><td>把景别拉开成中景再转，或在转身那一刻写「切：」</td><td>近距离翻面必跳，拉开距离才不跳</td></tr>' +
    '<tr><td class="nw">场景真换了</td><td>写「切：」/ <code>the camera cuts to</code></td><td>硬切合理，观众预期之内</td></tr>' +
    '<tr><td class="nw">一条时间行里来回折返</td><td>拆成多个镜头，每条只走一个方向</td><td>避免模型做成跳切</td></tr>' +
    '</table>' +
    '<div class="ref-box warn"><b>一条实测规律</b>：近景别之间换视角会跳（背面特写直接变正面特写，模型无法插值）；远景别之间换视角不跳。场景真换了就切，别硬写成连续跟随。</div>' +
  '</div>' +
  '<div class="ref-sec" data-q="坑 特写 焦点 锚点 环绕 方向">' +
    '<div class="ref-box warn"><b>三个常见的坑</b><ul>' +
    '<li>写特写不给明确焦点，模型会随机放大噪点或无关区域。要写「特写她布满皱纹的手指握着信封边缘」而不是「特写手部」。</li>' +
    '<li>运镜不给终点锚点，模型会随机放大。要写「推近到她手中的信，最后停在颤抖的手指上」。</li>' +
    '<li>环绕要标方向和角度（「顺时针环绕 180°，保持中景」），只写「环绕」模型可能生成无序自转。</li>' +
    '</ul></div>' +
  '</div>';
}

/* 所有模态面板共用一把滚动锁：只要还有一个开着，body 就不许滚 */
const MODAL_PANEL_IDS = ['casePanel', 'referencePanel', 'refPanel', 'aiSettingsPanel', 'helpPanel', 'studioPanel', 'epPreviewPanel'];
function syncModalScrollLock(){
  const anyOpen = MODAL_PANEL_IDS.some(id => {
    const el = document.getElementById(id);
    return el && !el.hidden;
  });
  document.body.style.overflow = anyOpen ? 'hidden' : '';
}

function openEpisodePreview(){
  const ep = dramaEpisode();
  const panel = document.getElementById('epPreviewPanel');
  const host = document.getElementById('epPreviewBody');
  const titleEl = document.getElementById('epPreviewTitle');
  if (!panel || !host) return;
  if (!ep){ toast('先新建一集'); return; }
  let t = 0;
  const rows = (ep.shots || []).map((shot, i) => {
    const ready = dramaShotReady(shot);
    const start = fmtTC(t);
    if (ready) t += Number(shot.dur) || 0;
    const prompt = dramaShotPrompt(shot, ep, true);
    const m0 = (shot.media || [])[0];
    const thumb = m0 && m0.url && mediaIsImage(m0.url)
      ? '<img class="ep-shot-thumb" src="' + esc(m0.url) + '" alt="" loading="lazy">' : '';
    return '<article class="ep-shot' + (ready ? '' : ' draft') + '">' +
      '<div class="ep-shot-head"><span class="ep-shot-no">' + (i + 1) + '</span>' +
        '<b>' + esc(shot.size || '中景') + ' · ' + esc(shot.move || '固定') + '</b>' +
        '<span>' + start + ' · ' + (Number(shot.dur) || 0).toFixed(1) + 's' + (ready ? '' : ' · 空镜') + '</span>' +
        '<button class="mini" type="button" data-ep-copy="' + i + '">复制本镜</button></div>' +
      thumb + '<pre>' + esc(prompt || '（空镜，不输出提示词）') + '</pre></article>';
  }).join('');
  titleEl.textContent = (app.drama.title || '未命名短剧') + ' · ' + (ep.title || '第1集') + ' · ' + (ep.shots || []).length + ' 镜';
  host.innerHTML =
    '<div class="ep-preview-bar"><span>按时间码顺序 · 可直接复制逐镜 H3 提示词</span>' +
      '<button class="btn primary" type="button" id="epPreviewCopyAll">复制整集提示词</button></div>' +
    (rows || '<div class="drama-empty">这一集还没有镜头。</div>');
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  panel.addEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function closeEpisodePreview(){
  const panel = document.getElementById('epPreviewPanel');
  if (!panel) return;
  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  panel.removeEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function openRef(){
  renderRef();
  const panel = $('#refPanel');
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  panel.addEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}
function closeRef(){
  const panel = $('#refPanel');
  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  panel.removeEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function applyRefTerm(kind, val){
  if (mode !== 'drama') switchMode('drama');
  const ep = dramaEpisode();
  const shot = ep && ep.shots[Math.min(Math.max(0, app.drama.activeShot || 0), ep.shots.length - 1)];
  if (!shot){ toast('先在短剧里加一个镜头'); return; }
  if (kind === 'size'){
    shot.size = val;
  } else {
    shot.move = val;
  }
  renderDrama(); update();
  toast('已把「' + val + '」套到镜头 ' + (app.drama.activeShot + 1));
}

document.getElementById('btnRef').addEventListener('click', openRef);
document.getElementById('epPreviewClose').addEventListener('click', closeEpisodePreview);
document.getElementById('epPreviewBody').addEventListener('click', e => {
  const one = e.target.closest('[data-ep-copy]');
  if (one){
    const ep = dramaEpisode();
    const shot = ep && ep.shots[Number(one.dataset.epCopy)];
    if (shot) copyText(dramaShotPrompt(shot, ep, true));
    return;
  }
  if (e.target.closest('#epPreviewCopyAll')) copyText(composeDramaEpisode(dramaEpisode()));
});
document.getElementById('refClose').addEventListener('click', closeRef);
document.getElementById('refBody').addEventListener('click', function(e){
  const ap = e.target.closest('[data-apply]');
  if (ap){
    const p = ap.dataset.apply.split('|');
    applyRefTerm(p[0], p[1]);
    closeRef();
  }
});
document.addEventListener('keydown', function(e){
  if (e.key === 'Escape' && !document.getElementById('refPanel').hidden) closeRef();
});
document.getElementById('dramaWrap').addEventListener('input', onDramaInput);
document.getElementById('dramaWrap').addEventListener('change', onDramaChange);
document.getElementById('dramaWrap').addEventListener('click', onDramaClick);
document.getElementById('dramaWrap').addEventListener('focusin', onDramaFocus);

/* ---------- 分镜板：拖拽重排 ---------- */
let sbDragId = null;
function sbClearDragMarks(){
  document.querySelectorAll('#dramaWrap .sb-card.dragging, #dramaWrap .sb-card.drag-over').forEach(el => {
    el.classList.remove('dragging', 'drag-over');
  });
}
document.getElementById('dramaWrap').addEventListener('dragstart', function(e){
  const card = e.target.closest('[data-sb-card]');
  if (!card) return;
  const ep = dramaEpisode();
  const shot = ep && ep.shots[Number(card.dataset.sbCard)];
  if (!shot) return;
  sbDragId = shot.id;
  card.classList.add('dragging');
  try {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', shot.id);
  } catch (err) { /* 某些浏览器不允许设置自定义数据，忽略 */ }
});
document.getElementById('dramaWrap').addEventListener('dragover', function(e){
  if (!sbDragId) return;
  const card = e.target.closest('[data-sb-card]');
  if (!card) return;
  e.preventDefault();
  if (!card.classList.contains('drag-over')) {
    document.querySelectorAll('#dramaWrap .sb-card.drag-over').forEach(el => el.classList.remove('drag-over'));
    card.classList.add('drag-over');
  }
});
document.getElementById('dramaWrap').addEventListener('drop', function(e){
  if (!sbDragId) return;
  const ep = dramaEpisode();
  if (!ep) return;
  const target = e.target.closest('[data-sb-card]');
  if (!target) return;
  e.preventDefault();
  const from = ep.shots.findIndex(s => s.id === sbDragId);
  const to = Number(target.dataset.sbCard);
  if (from < 0 || !(to >= 0) || from === to) { sbDragId = null; sbClearDragMarks(); return; }
  const [shot] = ep.shots.splice(from, 1);
  const insertAt = to > from ? to - 1 : to;
  ep.shots.splice(insertAt, 0, shot);
  const group = target.closest('.sb-group');
  if (group) {
    shot.sceneId = group.dataset.sbScene === '__none__' ? '' : (group.dataset.sbScene || '');
  }
  app.drama.activeShot = insertAt;
  sbDragId = null;
  sbClearDragMarks();
  renderDrama(); update();
});
document.getElementById('dramaWrap').addEventListener('dragend', function(){
  sbDragId = null;
  sbClearDragMarks();
});
document.getElementById('dramaWrap').addEventListener('keydown', function(e){
  const card = e.target.closest('.sb-card[data-sb-card]');
  if (!card) return;
  if (e.target !== card) return;
  const board = card.closest('.shot-board');
  if (!board) return;
  const cards = Array.prototype.slice.call(board.querySelectorAll('.sb-card'));
  const index = cards.indexOf(card);
  if (e.key === 'Enter' || e.key === ' '){
    e.preventDefault();
    selectShot(Number(card.dataset.sbCard) || 0);
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){
    e.preventDefault();
    const next = e.key === 'ArrowRight' ? Math.min(index + 1, cards.length - 1) : Math.max(index - 1, 0);
    cards[next].focus();
  }
});

/* ================= 完整短剧 ================= */
function dramaUid(prefix){
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function dramaEmptyShot(extra){
  return Object.assign({
    id: dramaUid('sh'), sceneId: '', char1: '', char2: '',
    size: '中景', move: '固定', amp: '', arc: '顺时针 90°', dur: 10,
    action: '', line: '', speakerId: '', sound: '',
    emotion: '', lighting: '', transition: '', media: []
  }, extra || {});
}

function dramaDefaultState(){
  return {
    title: '',
    logline: '',
    genre: '',
    episodeDuration: 90,
    ratio: '竖屏',
    characters: [],
    scenes: [],
    episodes: [{
      id: dramaUid('ep'), title: '第1集', goal: '', hook: '', music: '',
      episodeDuration: 90,
      shots: [dramaEmptyShot()]
    }],
    activeEpisode: 0,
    activeShot: 0,
    boardMode: false
  };
}

function normalizeDrama(raw){
  const d = dramaDefaultState();
  if (!raw || typeof raw !== 'object') return d;
  d.title = String(raw.title || d.title);
  d.logline = String(raw.logline || '');
  d.genre = String(raw.genre || d.genre);
  d.episodeDuration = Math.min(180, Math.max(15, Number(raw.episodeDuration) || 90));
  d.ratio = raw.ratio === '横屏' ? '横屏' : '竖屏';
  d.characters = (Array.isArray(raw.characters) ? raw.characters : []).map(c => ({
    id: String(c.id || dramaUid('c')),
    name: String(c.name || '').trim().replace(/^@+/, '').replace(/\s+/g, '') || '未命名角色',
    role: String(c.role || ''),
    look: String(c.look || ''),
    voice: String(c.voice || ''),
    refImage: String(c.refImage || '')
  }));
  d.scenes = (Array.isArray(raw.scenes) ? raw.scenes : []).map(s => ({
    id: String(s.id || dramaUid('s')),
    name: String(s.name || '未命名场景'),
    setting: String(s.setting || ''),
    lighting: String(s.lighting || ''),
    props: String(s.props || ''),
    refImage: String(s.refImage || '')
  }));
  const episodes = Array.isArray(raw.episodes) && raw.episodes.length ? raw.episodes : d.episodes;
  d.episodes = episodes.map((ep, index) => ({
    id: String(ep.id || dramaUid('ep')),
    title: String(ep.title || '第' + (index + 1) + '集'),
    goal: String(ep.goal || ''),
    hook: String(ep.hook || ''),
    music: String(ep.music || ''),
    episodeDuration: Math.min(180, Math.max(15, Number(ep.episodeDuration) || d.episodeDuration)),
    shots: (Array.isArray(ep.shots) && ep.shots.length ? ep.shots : [dramaEmptyShot()]).map(s => ({
      id: String(s.id || dramaUid('sh')),
      sceneId: String(s.sceneId || ''),
      char1: String(s.char1 || ''),
      char2: String(s.char2 || ''),
      size: String(s.size || '中景'),
      move: String(s.move || '固定'),
      amp: String(s.amp || ''),
      arc: String(s.arc || '顺时针 90°'),
      dur: Math.min(10, Math.max(4, Number(s.dur) || 8)),
      action: String(s.action || ''),
      line: String(s.line || ''),
      speakerId: String(s.speakerId || ''),
      sound: String(s.sound || ''),
      emotion: String(s.emotion || ''),
      lighting: String(s.lighting || ''),
      transition: String(s.transition || ''),
      media: (Array.isArray(s.media) ? s.media : []).map(m => ({
        id: String(m.id || dramaUid('md')),
        url: String(m.url || ''),
        label: String(m.label || '')
      }))
    }))
  }));
  d.activeEpisode = Math.min(Math.max(0, Number(raw.activeEpisode) || 0), d.episodes.length - 1);
  const active = d.episodes[d.activeEpisode];
  d.activeShot = Math.min(Math.max(0, Number(raw.activeShot) || 0), active.shots.length - 1);
  d.boardMode = !!raw.boardMode;
  return d;
}

function dramaEpisode(){
  const d = app.drama;
  if (!d || !d.episodes || !d.episodes.length) return null;
  return d.episodes[Math.min(Math.max(0, d.activeEpisode || 0), d.episodes.length - 1)];
}

function dramaCharacter(id){
  return (app.drama.characters || []).find(c => c.id === id) || null;
}

function dramaScene(id){
  return (app.drama.scenes || []).find(s => s.id === id) || null;
}

function dramaShotCharacters(shot){
  return [...new Set([shot.char1, shot.char2])].map(dramaCharacter).filter(Boolean);
}

function dramaShotReady(shot){
  return !!((shot.action || '').trim() || (shot.line || '').trim());
}

function dramaCharacterText(character, includeLook){
  if (!character) return '';
  if (includeLook === false) return '@' + character.name;
  const detail = [character.role, character.look].filter(Boolean).join('，');
  return '@' + character.name + (detail ? '（' + detail + '）' : '');
}

function dramaShotSubject(shot){
  const names = dramaShotCharacters(shot).map(c => '@' + c.name);
  return names.length ? names.join('、') : '@人物';
}

function dramaSceneText(scene, includeProps){
  return scene
    ? [scene.name, scene.setting, scene.lighting, includeProps ? scene.props : ''].filter(Boolean).join('，')
    : '';
}

function dramaShotPrompt(shot, ep, includeLook){
  const scene = dramaScene(shot.sceneId);
  const size = sbSize(shot.size);
  const characters = dramaShotCharacters(shot);
  const subject = characters.length ? characters.map(c => dramaCharacterText(c, includeLook)).join('、') : '@人物';
  const speaker = dramaCharacter(shot.speakerId) || characters[0] || null;
  const voiceCharacters = characters.slice();
  if (speaker && !voiceCharacters.some(c => c.id === speaker.id)) voiceCharacters.push(speaker);
  const voices = voiceCharacters
    .filter(c => c.voice)
    .map(c => '@' + c.name + '：' + c.voice)
    .join('；');
  const movement = movePhrase(shot);
  const action = (shot.action || '').trim().replace(/[。；;]+$/, '');
  const emotion = (shot.emotion || '').trim();
  const shotLighting = (shot.lighting || '').trim();
  const transition = (shot.transition || '').trim();
  let scenePart = '';
  if (scene){
    const sp = [scene.name, scene.setting];
    if (shotLighting) sp.push(shotLighting);
    else if (scene.lighting) sp.push(scene.lighting);
    if (scene.props) sp.push(scene.props);
    scenePart = '场景：' + sp.filter(Boolean).join('，');
  }
  const dialogue = (shot.line || '').trim()
    ? (speaker ? '@' + speaker.name + ' 说道：' : '') + '<d>[Chinese] ' + (shot.line || '').trim() + '</d>'
    : '';
  const parts = [
    '角色：' + subject,
    voices ? '声线：' + voices : '',
    scenePart,
    size ? '景别：' + size.zh : '',
    movement || shot.move ? '运镜：' + (movement || shot.move) : '',
    emotion ? '情绪：' + emotion : '',
    action ? '动作：' + action : '',
    dialogue ? '台词：' + dialogue : '',
    transition ? '转场：' + transition : '',
    shot.sound ? '声音：' + shot.sound : ''
  ].filter(Boolean).join('；');
  const music = (ep && ep.music || '').trim();
  return [
    'integrated_multimodal_description: ' + [app.drama.ratio + '构图', (Number(shot.dur) || 10) + ' 秒短片', parts].filter(Boolean).join('。') + '。',
    'overall_soundscape: ' + (shot.sound || '环境声与动作声跟随画面，保持连续。'),
    'non_diegetic_music: ' + (music || '无。')
  ].join('\n\n');
}

function composeDramaEpisode(ep){
  const shots = (ep.shots || []).filter(dramaShotReady);
  const lines = [];
  let t = 0;
  shots.forEach((s, i) => {
    const scene = dramaScene(s.sceneId);
    const size = sbSize(s.size);
    const subject = dramaShotSubject(s);
    const action = (s.action || '').trim().replace(/。+$/, '');
    let head;
    if (i === 0){
      head = [app.drama.ratio + '构图', dramaSceneText(scene, true), size ? size.zh : '', subject, action]
        .filter(Boolean).join('，');
    } else {
      head = '在 ' + fmtTC(t) + '，镜头切到 ' +
        [scene ? scene.name : '', size ? size.zh : '', subject].filter(Boolean).join('，');
      if (action) head += '，' + action;
    }
    let line = '[镜头' + (i + 1) + '] ' + head + '。';
    const trans = (s.transition || '').trim();
    if (trans) line = '（' + trans + '）' + line;
    const text = (s.line || '').trim();
    if (text){
      const speaker = dramaCharacter(s.speakerId) || dramaShotCharacters(s)[0];
      line += ' ' + (speaker ? '@' + speaker.name + ' 说道：' : '') + '<d>[Chinese] ' + text + '</d>';
    }
    const mp = movePhrase(s);
    if (mp) line += ' ' + mp + '。';
    if (s.sound) line += ' 音效：' + s.sound + '。';
    lines.push(line);
    t += Number(s.dur) || 0;
  });
  if ((ep.music || '').trim()) lines.push('背景音乐：' + ep.music.trim());
  return { script: lines.join('\n'), n: shots.length, total: t, shots };
}

/* ================= H3 标准提示词（T2VA / I2VA） ================= */
const H3_SIZE_EN = {
  '大远景':'Extreme Wide Shot', '远景':'Wide Shot', '全景':'Full Shot',
  '中景':'Medium Shot', '近景':'Medium Close-Up', '特写':'Close-Up', '大特写':'Extreme Close-Up'
};
const H3_MOVE_EN = {
  '固定':'Static Shot', '推近':'Push In', '拉远':'Pull Out', '跟随':'Tracking Shot',
  '摇摄':'Pan', '移':'Truck', '升降':'Pedestal', '环绕':'Arc Shot', '手持':'Handheld',
  '焦点转移':'Rack Focus', '变焦':'Zoom In'
};
const H3_MOVE_VERB = {
  'Push In':'pushes in', 'Pull Out':'pulls out', 'Tracking Shot':'tracks the subject',
  'Pan':'pans', 'Truck':'trucks', 'Pedestal':'moves on a pedestal',
  'Arc Shot':'arcs around the subject', 'Handheld':'holds a handheld shot',
  'Rack Focus':'racks focus', 'Zoom In':'zooms in'
};
const H3_AMP_EN = {
  '小幅度缓慢':'with small amplitude at slow speed',
  '小幅度快速':'with small amplitude at fast speed',
  '大幅度缓慢':'with large amplitude at slow speed',
  '大幅度快速':'with large amplitude at fast speed'
};

function h3TC(sec){
  const s = Math.max(0, Number(sec) || 0);
  const m = Math.floor(s / 60);
  return String(m).padStart(2, '0') + ':' + (s - m * 60).toFixed(3).padStart(6, '0');
}

function h3MovePhrase(shot){
  const en = H3_MOVE_EN[String(shot.move || '').trim()] || '';
  if (!en) return '';
  const amp = H3_AMP_EN[String(shot.amp || '').trim()] || '';
  if (en === 'Static Shot') return 'The camera holds a static shot';
  const verb = H3_MOVE_VERB[en] || (en.charAt(0).toLowerCase() + en.slice(1));
  return 'The camera ' + verb + (amp ? ' ' + amp : '');
}

function h3SpeakerIds(shots){
  const map = {};
  let n = 1;
  (shots || []).forEach(shot => {
    if (!(shot.line || '').trim()) return;
    const sp = dramaCharacter(shot.speakerId) || dramaShotCharacters(shot)[0];
    if (sp && !map[sp.id]) map[sp.id] = 'S' + (n++);
  });
  return map;
}

function h3ShotBody(shot, ep, t, ids){
  const scene = dramaScene(shot.sceneId);
  const size = H3_SIZE_EN[String(shot.size || '').trim()] || 'Medium Shot';
  const chars = dramaShotCharacters(shot);
  const names = chars.map(c => c.name).join(' / ') || 'a character';
  const lead = t.first ? 'Live-action, cinematic, ' + (app.drama.ratio === '横屏' ? 'widescreen' : 'vertical') + ' composition, ' : 'a ';
  let frame = lead + size.toLowerCase() + ' framing ' + names;
  if (chars.length){
    const detail = chars.map(c => [c.role, c.look].filter(Boolean).join(', ')).filter(Boolean).join('; ');
    if (detail) frame += ', ' + detail;
  }
  const parts = [frame];
  if (scene){
    const sd = [scene.name, scene.setting, shot.lighting || scene.lighting, scene.props].filter(Boolean).join(', ');
    if (sd) parts.push('In ' + sd);
  }
  const mv = h3MovePhrase(shot);
  if (mv) parts.push(mv);
  if ((shot.action || '').trim()) parts.push('Action: ' + shot.action.trim());
  if ((shot.emotion || '').trim()) parts.push('Expression: ' + shot.emotion.trim());
  const sp = dramaCharacter(shot.speakerId) || chars[0];
  if ((shot.line || '').trim()){
    const sid = ids[sp && sp.id] || 'S1';
    parts.push((sp ? sp.name + ' (' + sid + ')' : '(' + sid + ')') + ' says: <d>[Chinese] ' + shot.line.trim() + '</d>');
  }
  if ((shot.transition || '').trim()) parts.push('Transition: ' + shot.transition.trim());
  if ((shot.sound || '').trim()) parts.push('Diegetic sound: ' + shot.sound.trim());
  const prefix = t.first ? '[Shot 1] ' : '[Shot ' + (t.index + 1) + '] At ' + h3TC(t.at) + ', the camera cuts to ';
  return prefix + parts.join('. ') + '.';
}

function composeH3(ep, mode){
  if (!ep) return { text:'', en:'', zh:'' };
  const shots = (ep.shots || []).filter(dramaShotReady);
  if (!shots.length) return { text:'', en:'', zh:'' };
  const ids = h3SpeakerIds(shots);
  const zh = shots.map(s => dramaShotPrompt(s, ep, true)).join('\n\n');
  let at = 0;
  const described = shots.map((shot, i) => {
    const body = h3ShotBody(shot, ep, { index:i, at, first:i === 0 }, ids);
    at += Number(shot.dur) || 0;
    return body;
  }).join(' ');
  const firstLine = mode === 'i2va'
    ? 'For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.\n\n'
    : '';
  const anchor = mode === 'i2va'
    ? ' The shot begins from <Picture 1>, preserving the subject appearance, clothing, framing, and scene layout shown in the reference image, then develops forward from that state.'
    : '';
  const music = (ep.music || '').trim();
  const en = [
    'integrated_multimodal_description: ' + described + anchor,
    'overall_soundscape: ' + ((shots.map(s => s.sound).filter(Boolean).join('; ')) || 'Ambient sound and physical action sounds follow the visuals continuously.'),
    'non_diegetic_music: ' + (music || 'N/A')
  ].join('\n\n');
  return { text: firstLine + en, en: firstLine + en, zh };
}

function h3HasReferenceImages(){
  return (app.drama.characters || []).some(c => String(c.refImage || '').trim()) ||
         (app.drama.scenes || []).some(s => String(s.refImage || '').trim());
}

function h3RefShotBody(shot, index, at, ids, subjOfChar, subjOfScene, first){
  const scene = dramaScene(shot.sceneId);
  const size = H3_SIZE_EN[String(shot.size || '').trim()] || 'Medium Shot';
  const chars = dramaShotCharacters(shot);
  const subjects = chars.map(c => subjOfChar[c.id] ? '<' + subjOfChar[c.id] + '>' : c.name).join(' and ') || 'the subject';
  const parts = [];
  if (first) parts.push('The target video is in a live-action cinematic style with ' +
    (app.drama.ratio === '横屏' ? 'widescreen' : 'vertical') + ' composition');
  let frame = (first ? ', ' : 'At ' + h3TC(at) + ', the camera cuts to a ') +
    size.toLowerCase() + ' framing ' + subjects;
  if (scene && subjOfScene[scene.id]) frame += ' within <' + subjOfScene[scene.id] + '>';
  else if (scene) frame += ' in ' + [scene.name, scene.setting].filter(Boolean).join(', ');
  parts.push(frame + '.');
  const mv = h3MovePhrase(shot);
  if (mv) parts.push(mv + '.');
  if ((shot.action || '').trim()) parts.push('Action: ' + shot.action.trim() + '.');
  const sp = dramaCharacter(shot.speakerId) || chars[0];
  if ((shot.line || '').trim()){
    const sid = ids[sp && sp.id] || 'S1';
    const tag = sp && subjOfChar[sp.id] ? '<' + subjOfChar[sp.id] + '> ' : '';
    parts.push(tag + '(' + sid + ') says: <d>[Chinese] ' + shot.line.trim() + '</d>.');
  }
  if ((shot.sound || '').trim()) parts.push('Diegetic sound: ' + shot.sound.trim() + '.');
  return '[Shot ' + (index + 1) + '] ' + parts.join(' ');
}

function composeRef2VA(ep){
  if (!ep) return { text:'', en:'', zh:'' };
  const shots = (ep.shots || []).filter(dramaShotReady);
  if (!shots.length) return { text:'', en:'', zh:'' };
  const chars = app.drama.characters || [];
  const scenes = app.drama.scenes || [];
  const ids = h3SpeakerIds(shots);
  const subjOfChar = {};
  const subjOfScene = {};
  const defs = [];
  let n = 1;

  chars.forEach(c => {
    const tag = 'Subject ' + n;
    subjOfChar[c.id] = tag;
    const img = String(c.refImage || '').trim();
    let line = '<' + tag + '> is ' + (c.name ? c.name + ', ' : '') + (c.role || 'a character');
    if (img) line += ' shown in <Picture ' + n + '>';
    if (c.look) line += ', with ' + c.look;
    if (c.voice) line += ', with a ' + c.voice + ' voice';
    defs.push(line);
    n++;
  });
  scenes.forEach(s => {
    if (!String(s.refImage || '').trim()) return;
    const tag = 'Subject ' + n;
    subjOfScene[s.id] = tag;
    defs.push('<' + tag + '> is the ' + s.name + ' environment, with ' +
      [s.setting, s.lighting, s.props].filter(Boolean).join(', '));
    n++;
  });

  const names = chars.filter(c => subjOfChar[c.id]).map(c => '<' + subjOfChar[c.id] + '>');
  const summary = '[reference generation] The target video presents ' +
    (names.join(', ') || 'the referenced subjects') + ' across ' + shots.length +
    ' shots, preserving the identity, appearance, and scene anchors established by the reference images.';

  const retention = [];
  chars.forEach(c => {
    const tag = subjOfChar[c.id];
    const appears = shots.map((s, i) =>
      (s.char1 === c.id || s.char2 === c.id || s.speakerId === c.id) ? '[Shot ' + (i + 1) + ']' : null
    ).filter(Boolean);
    retention.push('<' + tag + '> (appears in ' + (appears.join(', ') || '[Shot 1]') +
      '): fully_preserved - ' + [c.look, c.role].filter(Boolean).join(', ') + ' are retained.');
  });
  Object.keys(subjOfScene).forEach(id => {
    const s = scenes.find(x => x.id === id);
    if (!s) return;
    retention.push('<' + subjOfScene[id] + '> (appears in [Shot 1]): fully_preserved - ' +
      [s.setting, s.lighting, s.props].filter(Boolean).join(', ') + ' are retained.');
  });

  let at = 0;
  const described = shots.map((shot, i) => {
    const body = h3RefShotBody(shot, i, at, ids, subjOfChar, subjOfScene, i === 0);
    at += Number(shot.dur) || 0;
    return body;
  }).join(' ');

  const music = (ep.music || '').trim();
  const en = [
    'subject_definitions:',
    defs.join('\n'),
    '',
    'summary:',
    summary,
    '',
    'retention_analysis:',
    retention.join('\n'),
    '',
    'detailed_description:',
    described,
    '',
    'overall_soundscape: ' + ((shots.map(s => s.sound).filter(Boolean).join('; ')) ||
      'Ambient sound and physical action sounds follow the visuals continuously.'),
    '',
    'non_diegetic_music: ' + (music || 'N/A')
  ].join('\n');
  const zh = shots.map(s => dramaShotPrompt(s, ep, true)).join('\n\n');
  return { text:en, en, zh };
}

function setOutTab(name){
  outTab = name;
  document.querySelectorAll('[data-out-tab]').forEach(b => b.classList.toggle('active', b.dataset.outTab === name));
  document.querySelectorAll('.out-pane').forEach(p => { p.hidden = p.dataset.pane !== name; });
}

function currentOutText(){
  if (outTab === 'shot') return $('#zh') ? $('#zh').value : '';
  if (outTab === 'h3') return $('#h3Text') ? $('#h3Text').value : '';
  return $('#tags') ? $('#tags').value : '';
}

function renderH3(){
  const el = $('#h3Text');
  const meta = $('#h3Meta');
  if (!el || !meta) return;
  const ep = dramaEpisode();
  if (mode !== 'drama' || !ep){
    el.value = '';
    meta.textContent = '仅短剧模式';
    return;
  }
  const refMode = h3HasReferenceImages();
  const r = refMode ? composeRef2VA(ep) : composeH3(ep, h3Mode);
  const withCn = $('#h3Cn') && $('#h3Cn').checked;
  el.value = r.text ? (withCn ? r.text + '\n\n--- 中文对照 ---\n' + r.zh : r.text) : '';
  meta.textContent = (refMode
    ? 'REF2VA · 已按参考图锁定角色'
    : h3Mode.toUpperCase() + ' · 标准三段式') +
    (r.text ? ' · ' + r.text.length + ' 字符' : ' · 镜头未就绪');
  document.querySelectorAll('[data-h3-mode]').forEach(b => {
    const isRef = b.dataset.h3Mode === 'ref2va';
    b.disabled = refMode ? !isRef : isRef;
    b.classList.toggle('active', refMode ? isRef : b.dataset.h3Mode === h3Mode);
  });
}

function composeDrama(){
  const ep = dramaEpisode();
  if (!ep) return { tags:'', zh:'', n:0, total:0 };
  const res = composeDramaEpisode(ep);
  const shot = ep.shots[Math.min(Math.max(0, app.drama.activeShot || 0), ep.shots.length - 1)] || null;
  return {
    tags: res.script,
    zh: shot && dramaShotReady(shot) ? dramaShotPrompt(shot, ep, true) : '',
    n: res.n,
    total: res.total,
    episode: ep,
    shot
  };
}

function dramaExportText(){
  const d = app.drama;
  const lines = [
    '【短剧】' + d.title,
    '【类型】' + d.genre,
    '【一句话故事】' + d.logline,
    '【默认单集时长】' + d.episodeDuration + ' 秒 · ' + d.ratio,
    '',
    '【角色表】'
  ];
  (d.characters || []).forEach(c => {
    lines.push('@' + c.name + '｜' + c.role + '｜' + c.look + '｜' + c.voice);
  });
  lines.push('', '【场景表】');
  (d.scenes || []).forEach(s => {
    lines.push(s.name + '｜' + s.setting + '｜' + s.lighting + '｜' + s.props);
  });
  d.episodes.forEach((ep, index) => {
    const res = composeDramaEpisode(ep);
    lines.push('', '【第' + (index + 1) + '集 · ' + ep.title + '】');
    lines.push('目标时长：' + (Number(ep.episodeDuration) || d.episodeDuration) + ' 秒');
    lines.push('目标：' + ep.goal);
    lines.push('钩子：' + ep.hook);
    lines.push('', '— 整集 H3 脚本 —', res.script || '（暂无有效镜头）');
    lines.push('', '— 逐镜视频提示词 —');
    let shotNo = 0;
    ep.shots.forEach(shot => {
      if (!dramaShotReady(shot)) return;
      shotNo += 1;
      lines.push('镜头' + shotNo + '：', dramaShotPrompt(shot, ep, shotNo === 1), '');
    });
  });
  return lines.join('\n');
}

function dramaOptions(items, selected, emptyLabel){
  return '<option value="">' + esc(emptyLabel) + '</option>' + items.map(item =>
    '<option value="' + esc(item.id) + '"' + (item.id === selected ? ' selected' : '') + '>' +
    esc(item.name || '未命名') + '</option>'
  ).join('');
}

function dramaCharacterRow(c){
  return '<div class="drama-entity" data-char-id="' + esc(c.id) + '">' +
    '<div class="drama-entity-head"><b>@' + esc(c.name || '未命名') + '</b><span>' + esc(c.role || '') + '</span>' +
      '<button class="mini" type="button" data-d-act="save-char-asset" data-char-id="' + esc(c.id) + '" title="存到资产库，跨项目复用">存资产</button>' +
      '<button class="mini" type="button" data-d-act="del-character" data-char-id="' + esc(c.id) + '">删除</button></div>' +
    '<div class="drama-grid">' +
      '<label class="field"><span class="flabel">角色名（@引用）</span><input type="text" data-dc="name" value="' + esc(c.name || '') + '" placeholder="苏晚"></label>' +
      '<label class="field"><span class="flabel">定位</span><input type="text" data-dc="role" value="' + esc(c.role || '') + '" placeholder="女主 · 记者"></label>' +
      '<label class="field wide"><span class="flabel">外形 / 服装</span><textarea data-dc="look" rows="2" placeholder="年龄、发型、服装、体态">' + esc(c.look || '') + '</textarea></label>' +
      '<label class="field wide"><span class="flabel">声音 / 语气</span><textarea data-dc="voice" rows="2" placeholder="声线、语速、情绪">' + esc(c.voice || '') + '</textarea></label>' +
      '<label class="field wide"><span class="flabel">参考图链接 <em class="flhint">填了就自动启用 Ref2VA，全剧锁定这个形象</em></span><input type="text" data-dc="refImage" value="' + esc(c.refImage || '') + '" placeholder="https://… 角色设定图"></label>' +
    '</div></div>';
}

function dramaSceneRow(s){
  return '<div class="drama-entity" data-scene-id="' + esc(s.id) + '">' +
    '<div class="drama-entity-head"><b>' + esc(s.name || '未命名场景') + '</b><span>' + esc(s.lighting || '') + '</span>' +
      '<button class="mini" type="button" data-d-act="save-scene-asset" data-scene-id="' + esc(s.id) + '" title="存到资产库，跨项目复用">存资产</button>' +
      '<button class="mini" type="button" data-d-act="del-scene" data-scene-id="' + esc(s.id) + '">删除</button></div>' +
    '<div class="drama-grid">' +
      '<label class="field"><span class="flabel">场景名</span><input type="text" data-dscene="name" value="' + esc(s.name || '') + '" placeholder="雨夜街口"></label>' +
      '<label class="field"><span class="flabel">环境 / 空间</span><input type="text" data-dscene="setting" value="' + esc(s.setting || '') + '" placeholder="湿漉漉的柏油路"></label>' +
      '<label class="field"><span class="flabel">光影</span><input type="text" data-dscene="lighting" value="' + esc(s.lighting || '') + '" placeholder="冷蓝路灯"></label>' +
      '<label class="field"><span class="flabel">道具</span><input type="text" data-dscene="props" value="' + esc(s.props || '') + '" placeholder="黑伞、信封"></label>' +
      '<label class="field wide"><span class="flabel">参考图链接 <em class="flhint">填了会作为 &lt;Subject N&gt; 场景锚点</em></span><input type="text" data-dscene="refImage" value="' + esc(s.refImage || '') + '" placeholder="https://… 场景设定图"></label>' +
    '</div></div>';
}

function mediaIsImage(url){
  const s = String(url || '').trim();
  if (/^data:image\//i.test(s)) return true;
  return /^https?:\/\//i.test(s) && /\.(png|jpe?g|gif|webp|avif)(\?|#|$)/i.test(s);
}

function mediaKind(url){
  if (mediaIsImage(url)) return '图';
  return /^https?:\/\//i.test(String(url || '')) ? '链' : '空';
}

function dramaShotSummary(shot){
  const scene = dramaScene(shot.sceneId);
  const c1 = dramaCharacter(shot.char1);
  const c2 = dramaCharacter(shot.char2);
  const people = [c1, c2].filter(Boolean).map(c => c.name).join(' / ');
  const title = (shot.action || shot.line || (scene ? scene.name : '') || '未填写镜头').replace(/\s+/g, ' ').trim();
  return title + (people ? ' · ' + people : '');
}

function dramaShotListItemHTML(shot, index, start){
  const valid = dramaShotReady(shot);
  const current = index === app.drama.activeShot;
  const firstMedia = (shot.media || [])[0];
  const thumb = firstMedia && firstMedia.url && mediaIsImage(firstMedia.url)
    ? '<img class="shot-thumb" src="' + esc(firstMedia.url) + '" alt="" loading="lazy">'
    : firstMedia && firstMedia.url ? '<span class="shot-thumb-ph">' + esc(mediaKind(firstMedia.url)) + '</span>' : '';
  return '<button class="shot-item' + (current ? ' active' : '') + '" type="button" data-d-act="select-shot" data-shot-index="' + index + '"' + (current ? ' aria-current="true"' : '') + '>' +
    '<span class="shot-no">' + (index + 1) + '</span><span class="shot-item-main">' +
      '<span class="shot-item-title">' + esc(dramaShotSummary(shot)) + '</span>' +
      '<span class="shot-item-meta"><i>' + (Number(shot.dur) || 0).toFixed(1) + 's</i>' +
      '<i class="' + (valid ? 'ok' : 'bad') + '">' + (valid ? fmtTC(start) : '待补') + '</i>' +
      ((shot.media || []).length ? '<i class="media-count">' + (shot.media || []).length + ' 素材</i>' : '') + '</span>' +
    '</span>' + thumb + '</button>';
}

function dramaShotEditorHTML(shot, index, start){
  const sceneOptions = dramaOptions(app.drama.scenes, shot.sceneId, '— 未选场景 —');
  const charOptions = dramaOptions(app.drama.characters, shot.char1, '— 无 —');
  const char2Options = dramaOptions(app.drama.characters, shot.char2, '— 无 —');
  const speakerOptions = dramaOptions(app.drama.characters, shot.speakerId, '— 跟角色1 —');
  const sizeOptions = SB_SIZE.map(s => '<option value="' + esc(s.zh) + '"' + (s.zh === shot.size ? ' selected' : '') + '>' + esc(s.zh) + '</option>').join('');
  const moveOptions = SB_MOVE.map(m => '<option value="' + esc(m.zh) + '"' + (m.zh === shot.move ? ' selected' : '') + '>' + esc(m.zh) + '</option>').join('');
  const ampOptions = ['', '小幅度缓慢', '小幅度快速', '大幅度缓慢', '大幅度快速'].map(a =>
    '<option value="' + a + '"' + (a === (shot.amp || '') ? ' selected' : '') + '>' + (a || '不指定（中等）') + '</option>'
  ).join('');
  const arcOptions = ['顺时针 90°', '顺时针 180°', '逆时针 90°', '逆时针 180°'].map(a =>
    '<option value="' + a + '"' + (a === (shot.arc || '顺时针 90°') ? ' selected' : '') + '>' + a + '</option>'
  ).join('');
  const valid = dramaShotReady(shot);
  const mediaRows = (shot.media || []).map(m => {
    const thumb = m.url && mediaIsImage(m.url)
      ? '<img src="' + esc(m.url) + '" alt="" loading="lazy">'
      : '<span class="media-kind">' + esc(mediaKind(m.url)) + '</span>';
    return '<div class="media-row" data-media-id="' + esc(m.id) + '">' + thumb +
      '<input class="media-url" type="text" data-dm="url" data-media-id="' + esc(m.id) + '" value="' + esc(m.url || '') + '" placeholder="https://… 图片或视频链接">' +
      '<input class="media-label" type="text" data-dm="label" data-media-id="' + esc(m.id) + '" value="' + esc(m.label || '') + '" placeholder="备注">' +
      '<button class="mini danger" type="button" data-d-act="del-media" data-media-id="' + esc(m.id) + '" title="删除素材">×</button></div>';
  }).join('');
  return '<div class="shot-editor drama-shot" data-shot="' + esc(shot.id) + '" data-shot-index="' + index + '">' +
    '<div class="shot-editor-head"><span class="shot-no">' + (index + 1) + '</span>' +
      '<span class="shot-editor-title"><b>镜头 ' + (index + 1) + '</b><span class="shot-tc">' + (valid ? '从 ' + fmtTC(start) : '空镜 · 不输出') + '</span></span>' +
      '<span class="shot-dur">' + (Number(shot.dur) || 0).toFixed(1) + 's</span><span class="grow"></span>' +
      '<button class="mini" type="button" data-d-act="move-shot-up" data-shot-id="' + esc(shot.id) + '" title="上移"><i class="ic ic-arrow-up"></i></button>' +
      '<button class="mini" type="button" data-d-act="move-shot-down" data-shot-id="' + esc(shot.id) + '" title="下移"><i class="ic ic-arrow-down"></i></button>' +
      '<button class="mini" type="button" data-d-act="dupe-shot" data-shot-id="' + esc(shot.id) + '">复制</button>' +
      '<button class="mini danger" type="button" data-d-act="del-shot" data-shot-id="' + esc(shot.id) + '">删除</button></div>' +
    '<section class="shot-group"><h3>人物与场景</h3><div class="shot-grid">' +
      '<label class="field sp4"><span class="flabel">场景</span><select data-ds="sceneId">' + sceneOptions + '</select></label>' +
      '<label class="field sp4"><span class="flabel">角色1</span><select data-ds="char1">' + charOptions + '</select></label>' +
      '<label class="field sp4"><span class="flabel">角色2（可选）</span><select data-ds="char2">' + char2Options + '</select></label>' +
      '<label class="field sp6"><span class="flabel">镜头光影（留空用场景）</span><input type="text" data-ds="lighting" value="' + esc(shot.lighting || '') + '" placeholder="暖色侧光"></label>' +
      '<label class="field sp6"><span class="flabel">情绪 / 表情</span><input type="text" data-ds="emotion" value="' + esc(shot.emotion || '') + '" placeholder="冷静、愤怒、含泪"></label>' +
    '</div></section>' +
    '<section class="shot-group"><h3>镜头语言</h3><div class="shot-grid">' +
      '<label class="field sp3"><span class="flabel">景别</span><select data-ds="size">' + sizeOptions + '</select></label>' +
      '<label class="field sp3"><span class="flabel">运镜</span><select data-ds="move">' + moveOptions + '</select></label>' +
      '<label class="field sp3"><span class="flabel">幅度 / 速度</span><select data-ds="amp">' + ampOptions + '</select></label>' +
      '<label class="field sp3 arc-field"><span class="flabel">环绕方向</span><select data-ds="arc">' + arcOptions + '</select></label>' +
      '<label class="field sp2"><span class="flabel">时长（秒）</span><input type="number" data-ds="dur" step="0.5" min="4" max="10" value="' + (Number(shot.dur) || 8) + '"></label>' +
    '</div></section>' +
    '<section class="shot-group"><h3>画面与动作</h3><div class="shot-grid">' +
      '<label class="field wide"><span class="flabel">这一镜发生什么</span><textarea data-ds="action" rows="3" placeholder="人物在这一镜里做什么">' + esc(shot.action || '') + '</textarea></label>' +
    '</div></section>' +
    '<section class="shot-group"><h3>台词与声音</h3><div class="shot-grid">' +
      '<label class="field sp5"><span class="flabel">台词（可选）</span><input type="text" data-ds="line" value="' + esc(shot.line || '') + '" placeholder="这一镜只说一句"></label>' +
      '<label class="field sp3"><span class="flabel">说话人</span><select data-ds="speakerId">' + speakerOptions + '</select></label>' +
      '<label class="field sp4"><span class="flabel">转场（与上一镜）</span><input type="text" data-ds="transition" value="' + esc(shot.transition || '') + '" placeholder="淡入、闪白、硬切"></label>' +
      '<label class="field wide"><span class="flabel">音效</span><input type="text" data-ds="sound" value="' + esc(shot.sound || '') + '" placeholder="雨声、脚步"></label>' +
    '</div></section>' +
    '<section class="shot-group"><h3>生成素材 <span class="sec-hint">贴图片 / 视频链接，镜头卡片里直接预览</span></h3><div class="shot-media">' +
      mediaRows +
      '<button class="mini" type="button" data-d-act="add-media" data-shot-id="' + esc(shot.id) + '">+ 添加素材</button>' +
    '</div></section></div>';
}

function syncShotConditionalFields(){
  const editor = document.querySelector('.shot-editor');
  if (!editor) return;
  const shot = dramaEpisode() && dramaEpisode().shots[Number(editor.dataset.shotIndex)];
  if (!shot) return;
  editor.querySelectorAll('.arc-field').forEach(field => { field.hidden = shot.move !== '环绕'; });
}

function updateShotBrowser(){
  if (mode !== 'drama') return;
  const ep = dramaEpisode();
  if (!ep) return;
  const d = app.drama;
  const editor = document.querySelector('#dramaWrap .shot-editor');
  const activeIndex = editor ? Number(editor.dataset.shotIndex) : -1;
  let t = 0;
  const starts = (ep.shots || []).map(shot => {
    const start = t;
    if (dramaShotReady(shot)) t += Number(shot.dur) || 0;
    return start;
  });
  document.querySelectorAll('#dramaWrap .shot-item').forEach(btn => {
    const index = Number(btn.dataset.shotIndex) || 0;
    const shot = ep.shots[index];
    if (!shot) return;
    const start = starts[index];
    const valid = dramaShotReady(shot);
    const title = btn.querySelector('.shot-item-title');
    const meta = btn.querySelector('.shot-item-meta');
    if (title) title.textContent = dramaShotSummary(shot);
    if (meta) meta.innerHTML = '<i>' + (Number(shot.dur) || 0).toFixed(1) + 's</i>' +
      '<i class="' + (valid ? 'ok' : 'bad') + '">' + (valid ? fmtTC(start) : '待补') + '</i>';
  });
  const groupTotals = {};
  document.querySelectorAll('#dramaWrap .sb-card').forEach(card => {
    const index = Number(card.dataset.shotIndex) || 0;
    const shot = ep.shots[index];
    if (!shot) return;
    const valid = dramaShotReady(shot);
    const key = card.closest('.sb-group') ? card.closest('.sb-group').dataset.sbScene : '__none__';
    groupTotals[key] = groupTotals[key] || { n: 0, dur: 0 };
    groupTotals[key].n += 1;
    if (valid) groupTotals[key].dur += Number(shot.dur) || 0;
    card.classList.toggle('draft', !valid);
    card.classList.toggle('active', index === activeIndex);
    const tc = card.querySelector('.sb-tc');
    if (tc) tc.textContent = valid ? fmtTC(starts[index]) : '待补';
    const dur = card.querySelector('.sb-dur');
    if (dur) dur.textContent = (Number(shot.dur) || 0).toFixed(1) + 's';
    const action = card.querySelector('.sb-action');
    if (action) action.textContent = (shot.action || shot.line || '未填写动作').slice(0, 80);
  });
  document.querySelectorAll('#dramaWrap .sb-group').forEach(group => {
    const total = groupTotals[group.dataset.sbScene] || { n: 0, dur: 0 };
    const label = group.querySelector('.sb-group-head span');
    if (label) label.textContent = total.n + ' 镜 · ' + total.dur.toFixed(1) + 's';
  });
  const validCount = ep.shots.filter(dramaShotReady).length;
  const summaryCount = document.querySelector('#drama-shots > summary .count');
  if (summaryCount) summaryCount.textContent = validCount + ' 镜 · ' + t.toFixed(1) + ' 秒';
  document.querySelectorAll('#drama-shots .js-shot-total').forEach(hint => {
    hint.textContent = '本集 ' + t.toFixed(1) + ' / 目标 ' + (Number(ep.episodeDuration) || d.episodeDuration) + ' 秒';
  });
  if (editor && activeIndex >= 0 && ep.shots[activeIndex]){
    const shot = ep.shots[activeIndex];
    const start = starts[activeIndex];
    const valid = dramaShotReady(shot);
    const tc = editor.querySelector('.shot-tc');
    const dur = editor.querySelector('.shot-dur');
    if (tc) tc.textContent = valid ? '从 ' + fmtTC(start) : '空镜 · 不输出';
    if (dur){
      dur.textContent = (Number(shot.dur) || 0).toFixed(1) + 's';
      dur.classList.toggle('warn', Number(shot.dur) < 4 || Number(shot.dur) > 15);
    }
  }
}

function selectShot(index){
  const ep = dramaEpisode();
  if (!ep || !ep.shots[index]) return;
  app.drama.activeShot = index;
  document.querySelectorAll('#dramaWrap .shot-item').forEach(item => {
    const on = Number(item.dataset.shotIndex) === index;
    item.classList.toggle('active', on);
    if (on) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
  });
  const host = document.querySelector('#dramaWrap .shot-editor-host');
  if (host){
    let t = 0;
    for (let i = 0; i < index; i++){
      const prev = ep.shots[i];
      if (dramaShotReady(prev)) t += Number(prev.dur) || 0;
    }
    host.innerHTML = dramaShotEditorHTML(ep.shots[index], index, t);
    skinControls(host);
    syncShotConditionalFields();
    if (window.matchMedia('(max-width:1180px)').matches){
      const editor = host.querySelector('.shot-editor');
      if (editor) editor.scrollIntoView({ behavior:'smooth', block:'center' });
    }
  }
  update();
}

function stepCard(id, badgeKind, badgeIcon, title, desc, count, body, open){
  return '<details class="card step-card" id="' + id + '"' + (open ? ' open' : '') + '>' +
    '<summary>' + badgeHTML(badgeKind, badgeIcon) +
      '<div><h2>' + esc(title) + '</h2><div class="desc">' + esc(desc) + '</div></div>' +
      '<span class="count">' + esc(count) + '</span></summary>' +
    '<div class="step-body">' + body + '</div></details>';
}

function boardHTML(ep, activeIndex, shotEditor){
  if (!ep) return '<div class="drama-empty">这一集还没有镜头。</div>';
  const order = [];
  const groups = {};
  ep.shots.forEach((shot, index) => {
    const key = shot.sceneId || '__none__';
    if (!groups[key]) {
      groups[key] = { id:key, scene:dramaScene(shot.sceneId), shots:[] };
      order.push(key);
    }
    groups[key].shots.push({ shot: shot, index: index });
  });
  let time = 0;
  const body = order.map(key => {
    const g = groups[key];
    let groupDur = 0;
    const cards = g.shots.map(item => {
      const shot = item.shot;
      const ready = dramaShotReady(shot);
      const dur = Number(shot.dur) || 0;
      const start = time;
      if (ready) { time += dur; groupDur += dur; }
      const people = [dramaCharacter(shot.char1), dramaCharacter(shot.char2)]
        .filter(Boolean).map(c => c.name).join(' / ');
      const m0 = (shot.media || [])[0];
      const thumb = m0 && m0.url && mediaIsImage(m0.url)
        ? '<img class="sb-thumb" src="' + esc(m0.url) + '" alt="" loading="lazy">'
        : '';
      return '<div class="sb-card' + (item.index === activeIndex ? ' active' : '') + (ready ? '' : ' draft') + '" role="button" tabindex="0" draggable="true" data-sb-card="' + item.index + '" data-d-act="select-shot" data-shot-index="' + item.index + '" title="回车打开这一镜，左右方向键换镜">' +
        '<span class="sb-card-top"><span class="sb-no">' + (item.index + 1) + '</span><span class="sb-tc">' + (ready ? fmtTC(start) : '待补') + '</span><span class="sb-dur">' + dur.toFixed(1) + 's</span></span>' +
        '<span class="sb-size">' + esc(shot.size || '中景') + ' · ' + esc(shot.move || '固定') + '</span>' +
        '<span class="sb-action">' + esc((shot.action || shot.line || '未填写动作').slice(0, 80)) + '</span>' +
        (people ? '<span class="sb-people">' + esc(people) + '</span>' : '') +
        thumb +
        '<span class="sb-card-foot">' +
          '<button class="mini" type="button" data-d-act="move-shot-up" data-shot-id="' + esc(shot.id) + '" title="前移一镜">↑</button>' +
          '<button class="mini" type="button" data-d-act="move-shot-down" data-shot-id="' + esc(shot.id) + '" title="后移一镜">↓</button>' +
          '<button class="mini" type="button" data-d-act="dupe-shot" data-shot-id="' + esc(shot.id) + '">复制</button>' +
          '<button class="mini danger" type="button" data-d-act="del-shot" data-shot-id="' + esc(shot.id) + '">删除</button>' +
        '</span>' +
      '</div>';
    }).join('');
    return '<section class="sb-group" data-sb-scene="' + esc(key) + '">' +
      '<header class="sb-group-head"><b>' + esc(g.scene ? g.scene.name : '未选场景') + '</b>' +
        '<span>' + g.shots.length + ' 镜 · ' + groupDur.toFixed(1) + 's</span>' +
        (g.scene && g.scene.setting ? '<em title="' + esc(g.scene.setting) + '">' + esc(g.scene.setting) + '</em>' : '') +
        '<button class="mini" type="button" data-d-act="add-shot-scene" data-scene-id="' + esc(key) + '">+ 在此场景加镜头</button>' +
      '</header><div class="sb-cards">' + cards + '</div></section>';
  }).join('');
  return '<div class="shot-workspace board-mode"><div class="shot-board" data-sb-board>' +
    '<div class="sb-board-head"><span>分镜板 · 按场景分组</span><span class="sb-board-hint">拖拽卡片调整顺序 · 点卡片进表单编辑</span></div>' +
    (body || '<div class="drama-empty">还没有镜头。</div>') +
    '</div><div class="shot-editor-host">' + shotEditor + '</div></div>';
}

function renderDrama(){
  const host = $('#dramaWrap');
  if (!host) return;
  const d = app.drama;
  const ep = dramaEpisode();
  const shotIndex = ep ? Math.min(Math.max(0, Number(d.activeShot) || 0), ep.shots.length - 1) : 0;
  d.activeShot = shotIndex;
  let t = 0;
  let shotItems = '';
  let shotEditor = '<div class="drama-empty">这一集还没有镜头。点“加镜头”开始拆场。</div>';
  (ep ? ep.shots : []).forEach((shot, index) => {
    const start = t;
    shotItems += dramaShotListItemHTML(shot, index, start);
    if (index === shotIndex) shotEditor = dramaShotEditorHTML(shot, index, start);
    if (dramaShotReady(shot)) t += Number(shot.dur) || 0;
  });
  const validCount = ep ? ep.shots.filter(dramaShotReady).length : 0;
  const episodeTabs = d.episodes.map((item, index) =>
    '<button type="button" class="drama-ep-tab' + (index === d.activeEpisode ? ' active' : '') + '" data-d-act="select-episode" data-episode-index="' + index + '">第' + (index + 1) + '集 · ' + esc(item.title || '未命名') + '</button>'
  ).join('');
  host.innerHTML =
    stepCard('drama-setup', 'person', '🎭', '短剧设定', '先把角色、场景和集数定下来，再逐镜写提示词。', d.characters.length + ' 角色 · ' + d.scenes.length + ' 场景 · ' + d.episodes.length + ' 集',
      '<div class="extras-grid">' +
        '<label class="extra-field"><span class="flabel">剧名</span><input type="text" data-dd="title" value="' + esc(d.title) + '"></label>' +
        '<label class="extra-field"><span class="flabel">类型</span><input type="text" data-dd="genre" value="' + esc(d.genre) + '"></label>' +
        '<label class="extra-field"><span class="flabel">默认单集时长（秒）</span><input type="number" data-dd="episodeDuration" min="15" max="180" step="5" value="' + d.episodeDuration + '"></label>' +
        '<label class="extra-field"><span class="flabel">画幅</span><select data-dd="ratio"><option value="竖屏"' + (d.ratio === '竖屏' ? ' selected' : '') + '>竖屏</option><option value="横屏"' + (d.ratio === '横屏' ? ' selected' : '') + '>横屏</option></select></label>' +
      '</div>'
    , true) +
    stepCard('drama-characters', 'person', '👤', '角色表', '每个角色一个稳定 @名字，短剧和视频提示词共用。', d.characters.length + ' 个',
      '<div class="drama-actions step-actions"><button class="btn primary" type="button" data-d-act="add-character">+ 添加角色</button></div>' +
      (d.characters.length ? d.characters.map(dramaCharacterRow).join('') : '<div class="drama-empty">第一步：先加一个主角。角色名会贯穿所有镜头。</div>')
    , d.characters.length === 0) +
    stepCard('drama-scenes', 'scene', '🏙', '场景表', '场景名、环境、光影、道具会写进每一镜。', d.scenes.length + ' 个',
      '<div class="drama-actions step-actions"><button class="btn primary" type="button" data-d-act="add-scene">+ 添加场景</button></div>' +
      (d.scenes.length ? d.scenes.map(dramaSceneRow).join('') : '<div class="drama-empty">第二步：加一个主场景。环境、光影和道具会在这里统一复用。</div>')
    , d.scenes.length === 0) +
    stepCard('drama-shots', 'camera', '🎬', '分集与镜头', '先定本集目标，再拆镜头；右侧实时生成 H3 提示词。', validCount + ' 镜 · ' + t.toFixed(1) + ' 秒',
      '<div class="drama-episode-tabs">' + episodeTabs + '<button class="drama-ep-tab" type="button" data-d-act="preview-episode">预览本集</button><button class="drama-ep-tab" type="button" data-d-act="add-episode">+ 新一集</button></div>' +
      (ep ? '<div class="extras-grid">' +
        '<label class="extra-field"><span class="flabel">集名</span><input type="text" data-de="title" value="' + esc(ep.title) + '"></label>' +
        '<label class="extra-field"><span class="flabel">本集时长（秒）</span><input type="number" data-de="episodeDuration" min="15" max="180" step="5" value="' + (Number(ep.episodeDuration) || d.episodeDuration) + '"></label>' +
        '<label class="extra-field"><span class="flabel">本集目标</span><input type="text" data-de="goal" value="' + esc(ep.goal) + '" placeholder="这一集要完成什么"></label>' +
        '<label class="extra-field"><span class="flabel">结尾钩子</span><input type="text" data-de="hook" value="' + esc(ep.hook) + '" placeholder="下一集为什么要看"></label>' +
        '<label class="extra-field"><span class="flabel">背景音乐</span><input type="text" data-de="music" value="' + esc(ep.music) + '" placeholder="低频弦乐铺底"></label>' +
      '</div>' : '') +
      '<div class="drama-shot-toolbar"><button class="btn primary" type="button" data-d-act="add-shot">+ 加镜头</button><button class="btn" type="button" data-d-act="toggle-board" title="在分镜板和列表视图之间切换">' + (d.boardMode ? '列表视图' : '分镜板') + '</button><button class="btn" type="button" data-d-act="dupe-episode">复制本集</button><button class="btn danger" type="button" data-d-act="del-episode">删除本集</button><span class="handoff-hint js-shot-total">' + (ep ? '本集 ' + t.toFixed(1) + ' / 目标 ' + (Number(ep.episodeDuration) || d.episodeDuration) + ' 秒' : '') + '</span></div>' +
      (d.boardMode ? boardHTML(ep, shotIndex, shotEditor) : '<div class="shot-workspace"><div class="shot-browser"><div class="shot-browser-head"><span>镜头列表</span><span>' + (ep ? ep.shots.length : 0) + ' 个</span></div>' + (shotItems || '<div class="drama-empty">还没有镜头。</div>') + '</div><div class="shot-editor-host">' + shotEditor + '</div></div>')
    , true);
  skinControls(host);
  syncShotConditionalFields();
}

function onDramaInput(e){
  const el = e.target;
  const d = app.drama;
  if (el.dataset.dd !== undefined){
    d[el.dataset.dd] = el.type === 'number' ? Number(el.value) : el.value;
    if (el.dataset.dd === 'title' || el.dataset.dd === 'ratio') syncProjectMetaWithDrama();
    update();
    return;
  }
  const charRow = el.closest('[data-char-id]');
  if (charRow && el.dataset.dc !== undefined){
    const c = dramaCharacter(charRow.dataset.charId);
    if (c) c[el.dataset.dc] = el.dataset.dc === 'name'
      ? String(el.value || '').replace(/^@+/, '')
      : el.value;
    update();
    return;
  }
  const sceneRow = el.closest('[data-scene-id]');
  if (sceneRow && el.dataset.dscene !== undefined){
    const s = dramaScene(sceneRow.dataset.sceneId);
    if (s) s[el.dataset.dscene] = el.value;
    update();
    return;
  }
  const ep = dramaEpisode();
  if (el.dataset.dm !== undefined){
    const shotEl = el.closest('[data-shot]');
    const shot = ep && shotEl && ep.shots.find(s => s.id === shotEl.dataset.shot);
    const media = shot && (shot.media || []).find(m => m.id === el.dataset.mediaId);
    if (media){
      media[el.dataset.dm] = el.value;
      update();
    }
    return;
  }
  if (ep && el.dataset.de !== undefined){
    ep[el.dataset.de] = el.dataset.de === 'episodeDuration' ? Number(el.value) : el.value;
    update();
    return;
  }
  const shotRow = el.closest('[data-shot]');
  if (ep && shotRow && el.dataset.ds !== undefined){
    const index = Number(shotRow.dataset.shotIndex) || 0;
    const shot = ep.shots[index];
    if (!shot) return;
    shot[el.dataset.ds] = el.dataset.ds === 'dur' ? Number(el.value) : el.value;
    d.activeShot = index;
    document.querySelectorAll('#dramaWrap .drama-shot').forEach(card => {
      card.classList.toggle('active', card === shotRow);
    });
    if (el.dataset.ds === 'move') syncShotConditionalFields();
    update();
  }
}

function updateShotSelectOptions(){
  document.querySelectorAll('#dramaWrap .drama-shot').forEach(card => {
    const index = Number(card.dataset.shotIndex) || 0;
    const ep = dramaEpisode();
    if (!ep || !ep.shots[index]) return;
    const shot = ep.shots[index];
    const sceneSelect = card.querySelector('[data-ds="sceneId"]');
    if (sceneSelect) sceneSelect.innerHTML = dramaOptions(app.drama.scenes, shot.sceneId, '— 未选场景 —');
    ['char1', 'char2'].forEach(field => {
      const select = card.querySelector('[data-ds="' + field + '"]');
      if (select) select.innerHTML = dramaOptions(app.drama.characters, shot[field], '— 无 —');
    });
    const speakerSelect = card.querySelector('[data-ds="speakerId"]');
    if (speakerSelect) speakerSelect.innerHTML = dramaOptions(app.drama.characters, shot.speakerId, '— 跟角色1 —');
    syncSelUI(card);
  });
}

function onDramaChange(e){
  onDramaInput(e);
  if (e.target.dataset.dc !== undefined || e.target.dataset.dscene !== undefined || e.target.dataset.de === 'title'){
    updateShotSelectOptions();
    update();
  }
}

function onDramaFocus(e){
  const card = e.target.closest('[data-shot]');
  if (!card) return;
  const index = Number(card.dataset.shotIndex) || 0;
  if (app.drama.activeShot === index) return;
  app.drama.activeShot = index;
  document.querySelectorAll('#dramaWrap .drama-shot').forEach(item => {
    item.classList.toggle('active', item === card);
  });
  update();
}

function onDramaClick(e){
  const btn = e.target.closest('[data-d-act]');
  if (!btn) return;
  const act = btn.dataset.dAct;
  if (act === 'preview-episode'){
    openEpisodePreview();
    return;
  }
  if (act === 'select-shot'){
    selectShot(Number(btn.dataset.shotIndex) || 0);
    return;
  }
  if (act === 'add-media' || act === 'del-media'){
    const ep = dramaEpisode();
    const shotEl = btn.closest('[data-shot]');
    const shot = ep && shotEl && ep.shots.find(s => s.id === shotEl.dataset.shot);
    if (!shot) return;
    if (!Array.isArray(shot.media)) shot.media = [];
    if (act === 'add-media') shot.media.push({ id: dramaUid('md'), url: '', label: '' });
    else shot.media = shot.media.filter(m => m.id !== btn.dataset.mediaId);
    renderDrama(); update();
    return;
  }
  if (act === 'toggle-board'){
    app.drama.boardMode = !app.drama.boardMode;
    renderDrama(); update();
    toast(app.drama.boardMode ? '已切换到分镜板' : '已切换到列表视图');
    return;
  }
  if (act === 'save-char-asset'){
    if (typeof window.saveCharacterAsset === 'function') window.saveCharacterAsset(btn.dataset.charId);
    else toast('资产库尚未加载');
    return;
  }
  if (act === 'save-scene-asset'){
    if (typeof window.saveSceneAsset === 'function') window.saveSceneAsset(btn.dataset.sceneId);
    else toast('资产库尚未加载');
    return;
  }
  const d = app.drama;
  const ep = dramaEpisode();
  const firstScene = d.scenes[0] ? d.scenes[0].id : '';
  const firstChar = d.characters[0] ? d.characters[0].id : '';
  if (act === 'add-character'){
    d.characters.push({ id: dramaUid('c'), name: '新角色', role: '', look: '', voice: '' });
    renderDrama(); update(); return;
  }
  if (act === 'del-character'){
    if (d.characters.length <= 1){ toast('至少留一个角色'); return; }
    const id = btn.dataset.charId;
    d.characters = d.characters.filter(c => c.id !== id);
    d.episodes.forEach(item => item.shots.forEach(shot => {
      if (shot.char1 === id) shot.char1 = '';
      if (shot.char2 === id) shot.char2 = '';
      if (shot.speakerId === id) shot.speakerId = '';
    }));
    renderDrama(); update(); return;
  }
  if (act === 'add-scene'){
    d.scenes.push({ id: dramaUid('s'), name: '新场景', setting: '', lighting: '', props: '' });
    renderDrama(); update(); return;
  }
  if (act === 'del-scene'){
    if (d.scenes.length <= 1){ toast('至少留一个场景'); return; }
    const id = btn.dataset.sceneId;
    d.scenes = d.scenes.filter(s => s.id !== id);
    d.episodes.forEach(item => item.shots.forEach(shot => {
      if (shot.sceneId === id) shot.sceneId = '';
    }));
    renderDrama(); update(); return;
  }
  if (act === 'add-episode'){
    d.episodes.push({
      id: dramaUid('ep'), title: '第' + (d.episodes.length + 1) + '集', goal: '', hook: '', music: '',
      episodeDuration: d.episodeDuration,
      shots: [dramaEmptyShot({ sceneId: firstScene, char1: firstChar }), dramaEmptyShot({ sceneId: firstScene, char1: firstChar })]
    });
    d.activeEpisode = d.episodes.length - 1;
    d.activeShot = 0;
    renderDrama(); update(); return;
  }
  if (act === 'dupe-episode'){
    if (!ep) return;
    const copy = JSON.parse(JSON.stringify(ep));
    copy.id = dramaUid('ep');
    copy.title = ep.title + ' · 副本';
    copy.shots.forEach(shot => { shot.id = dramaUid('sh'); });
    d.episodes.splice(d.activeEpisode + 1, 0, copy);
    d.activeEpisode += 1;
    d.activeShot = 0;
    renderDrama(); update(); return;
  }
  if (act === 'del-episode'){
    if (d.episodes.length <= 1){ toast('至少留一集'); return; }
    d.episodes.splice(d.activeEpisode, 1);
    d.activeEpisode = Math.min(d.activeEpisode, d.episodes.length - 1);
    d.activeShot = 0;
    renderDrama(); update(); return;
  }
  if (act === 'select-episode'){
    d.activeEpisode = Number(btn.dataset.episodeIndex) || 0;
    d.activeShot = 0;
    renderDrama(); update(); return;
  }
  if (act === 'add-shot'){
    if (!ep) return;
    ep.shots.push(dramaEmptyShot({ sceneId: firstScene, char1: firstChar }));
    d.activeShot = ep.shots.length - 1;
    renderDrama(); update(); return;
  }
  if (act === 'add-shot-scene'){
    if (!ep) return;
    const sceneId = btn.dataset.sceneId === '__none__' ? '' : (btn.dataset.sceneId || '');
    let index = -1;
    for (let i = ep.shots.length - 1; i >= 0; i--){
      if ((ep.shots[i].sceneId || '') === sceneId){ index = i; break; }
    }
    if (index < 0) index = ep.shots.length - 1;
    ep.shots.splice(index + 1, 0, dramaEmptyShot({ sceneId, char1: firstChar }));
    d.activeShot = index + 1;
    renderDrama(); update(); return;
  }
  if (act === 'dupe-shot'){
    if (!ep) return;
    const index = ep.shots.findIndex(shot => shot.id === btn.dataset.shotId);
    if (index < 0) return;
    const copy = JSON.parse(JSON.stringify(ep.shots[index]));
    copy.id = dramaUid('sh');
    ep.shots.splice(index + 1, 0, copy);
    d.activeShot = index + 1;
    renderDrama(); update(); return;
  }
  if (act === 'move-shot-up'){
    if (!ep) return;
    const index = ep.shots.findIndex(shot => shot.id === btn.dataset.shotId);
    if (index <= 0){ toast('已经在最前面'); return; }
    const [shot] = ep.shots.splice(index, 1);
    ep.shots.splice(index - 1, 0, shot);
    d.activeShot = index - 1;
    renderDrama(); update(); return;
  }
  if (act === 'move-shot-down'){
    if (!ep) return;
    const index = ep.shots.findIndex(shot => shot.id === btn.dataset.shotId);
    if (index < 0 || index >= ep.shots.length - 1){ toast('已经在最后面'); return; }
    const [shot] = ep.shots.splice(index, 1);
    ep.shots.splice(index + 1, 0, shot);
    d.activeShot = index + 1;
    renderDrama(); update(); return;
  }
  if (act === 'del-shot'){
    if (!ep) return;
    if (ep.shots.length <= 1){ toast('至少留一个镜头'); return; }
    const index = ep.shots.findIndex(shot => shot.id === btn.dataset.shotId);
    if (index < 0) return;
    ep.shots.splice(index, 1);
    d.activeShot = Math.min(d.activeShot, ep.shots.length - 1);
    renderDrama(); update(); return;
  }

}

function dramaValidationIssues(){
  const d = app.drama;
  const issues = [];
  const ep = dramaEpisode();
  if (!d.characters.length) issues.push({ level:'error', text:'还没有角色，先在角色表里加人。', target:'drama-characters' });
  if (!d.scenes.length) issues.push({ level:'error', text:'还没有场景，先在场景表里加地点。', target:'drama-scenes' });

  // 重名校验
  const charNames = d.characters.map(c => c.name.trim()).filter(Boolean);
  const dupChars = [...new Set(charNames.filter((name, i) => charNames.indexOf(name) !== i))];
  if (dupChars.length) issues.push({ level:'error', text:'有重复角色名：' + dupChars.join('、') + '，@引用会歧义，请改名。', target:'drama-characters' });
  const sceneNames = d.scenes.map(s => s.name.trim()).filter(Boolean);
  const dupScenes = [...new Set(sceneNames.filter((name, i) => sceneNames.indexOf(name) !== i))];
  if (dupScenes.length) issues.push({ level:'error', text:'有重复场景名：' + dupScenes.join('、') + '，请改名。', target:'drama-scenes' });
  if (!String(d.title || '').trim() || d.title === '未命名短剧') issues.push({ level:'warn', text:'项目还没有剧名，导出会用默认名。', target:'drama-setup' });

  if (!ep) return [{ level:'error', text:'还没有分集。', target:'drama-shots' }];
  const shots = (ep.shots || []).filter(dramaShotReady);
  if (!shots.length) issues.push({ level:'error', text:'这一集还没有有效镜头。', target:'drama-shots' });
  const incomplete = (ep.shots || []).filter(s => !dramaShotReady(s) && (s.sceneId || s.char1 || s.char2));
  if (incomplete.length) issues.push({ level:'warn', text:'有 ' + incomplete.length + ' 个镜头只选了场景 / 角色，补上动作或台词后才会进入脚本。', target:'drama-shots' });
  if (!ep.goal.trim()) issues.push({ level:'warn', text:'本集目标为空，整集会缺一条主线。', target:'drama-shots' });
  if (!ep.hook.trim()) issues.push({ level:'warn', text:'结尾钩子为空，下一集缺少追看理由。', target:'drama-shots' });
  if (!ep.music.trim()) issues.push({ level:'warn', text:'背景音乐为空，可明确写“无音乐”。', target:'drama-shots' });
  if (shots.some(s => !s.sceneId)) issues.push({ level:'warn', text:'有镜头没有选场景，空间连续性会变弱。', target:'drama-shots' });
  if (shots.some(s => !s.char1 && !s.char2)) issues.push({ level:'warn', text:'有镜头没有角色，主体会不稳定。', target:'drama-shots' });
  if (shots.some(s => !(s.action || '').trim())) issues.push({ level:'warn', text:'有镜头没有画面动作，容易生成静止画面。', target:'drama-shots' });
  if (shots.some(s => s.line && !s.speakerId && !s.char1)) issues.push({ level:'warn', text:'有台词镜头没有指定说话人。', target:'drama-shots' });
  const longLines = shots.filter(s => (s.line || '').length > 30);
  if (longLines.length) issues.push({ level:'warn', text:'有 ' + longLines.length + ' 个镜头台词超过 30 字，H3 单段可能过长。', target:'drama-shots' });
  if (shots.some(s => s.sceneId && !dramaScene(s.sceneId))) issues.push({ level:'error', text:'有镜头引用了已删除的场景，请重新选择。', target:'drama-shots' });
  const badDur = shots.filter(s => Number(s.dur) < 4 || Number(s.dur) > 10);
  if (badDur.length) issues.push({ level:'error', text:'有 ' + badDur.length + ' 个镜头不在 4–10 秒，H3 单段会不稳定。', target:'drama-shots' });
  const charIds = d.characters.map(c => c.id);
  const badChars = shots.filter(s => (s.char1 && charIds.indexOf(s.char1) < 0) || (s.char2 && charIds.indexOf(s.char2) < 0) || (s.speakerId && charIds.indexOf(s.speakerId) < 0));
  if (badChars.length) issues.push({ level:'error', text:'有 ' + badChars.length + ' 个镜头引用了已删除的角色，请重新选择。', target:'drama-shots' });
  const offSize = shots.filter(s => {
    const sz = sbSize(s.size);
    if (!sz) return false;
    const dur = Number(s.dur) || 0;
    return dur < sz.dur[0] || dur > sz.dur[1];
  });
  if (offSize.length) issues.push({ level:'warn', text:'有 ' + offSize.length + ' 个镜头时长不在所选景别的建议区间，H3 节奏可能不稳。', target:'drama-shots' });
  const nameSet = d.characters.map(c => c.name);
  const stray = new Set();
  shots.forEach(s => {
    const text = String(s.action || '') + ' ' + String(s.line || '');
    const refs = text.match(/@[^\s，。；;、）)]+/g) || [];
    refs.forEach(r => {
      const nm = r.slice(1);
      if (nameSet.indexOf(nm) < 0) stray.add(nm);
    });
  });
  if (stray.size) issues.push({ level:'warn', text:'动作/台词里出现了角色表没有的 @名字：' + [...stray].join('、') + '，@引用会失效。', target:'drama-shots' });
  /* H3 三字段由 dramaShotPrompt 兜底生成，永远齐全；真正会变的是字段内容 */
  const noSound = shots.filter(s => !(s.sound || '').trim());
  if (noSound.length) issues.push({ level:'warn', text:'有 ' + noSound.length + ' 个镜头没写音效，overall_soundscape 只能落到兜底文案。', target:'drama-shots' });
  const noLight = shots.filter(s => {
    const scene = dramaScene(s.sceneId);
    return !(s.lighting || '').trim() && !(scene && scene.lighting);
  });
  if (noLight.length) issues.push({ level:'warn', text:'有 ' + noLight.length + ' 个镜头既没有本镜光照，场景也没写光照，画面明暗会随机。', target:'drama-shots' });
  const jumpSize = [];
  let prevSize = '';
  shots.forEach(s => {
    const cur = sbSize(s.size);
    if (cur && prevSize){
      const order = SB_SIZE.map(item => item.zh);
      if (Math.abs(order.indexOf(s.size) - order.indexOf(prevSize)) >= 4) jumpSize.push(prevSize + '→' + s.size);
    }
    if (cur) prevSize = s.size;
  });
  if (jumpSize.length) issues.push({ level:'warn', text:'有 ' + jumpSize.length + ' 处景别跨了两档以上（' + jumpSize.slice(0, 3).join('、') + '），生成时人物比例容易跳。', target:'drama-shots' });
  let jumps = 0;
  let prevScene = '';
  shots.forEach(s => {
    if (prevScene && s.sceneId && prevScene !== s.sceneId && !(s.transition || '').trim()) jumps += 1;
    if (s.sceneId) prevScene = s.sceneId;
  });
  if (jumps) issues.push({ level:'warn', text:'有 ' + jumps + ' 处相邻镜头换景没写转场，空间跳变可能生硬。', target:'drama-shots' });
  let crossBad = 0;
  d.episodes.forEach((otherEp, epIndex) => {
    if (epIndex === d.activeEpisode) return;
    (otherEp.shots || []).forEach(s => {
      if (s.sceneId && !dramaScene(s.sceneId)) crossBad += 1;
      if (s.char1 && charIds.indexOf(s.char1) < 0) crossBad += 1;
      if (s.char2 && charIds.indexOf(s.char2) < 0) crossBad += 1;
      if (s.speakerId && charIds.indexOf(s.speakerId) < 0) crossBad += 1;
    });
  });
  if (crossBad) issues.push({ level:'error', text:'其他集共有 ' + crossBad + ' 处镜头引用了不存在的角色或场景，导出会断引用。', target:'drama-shots' });
  const res = composeDramaEpisode(ep);
  const epTarget = Number(ep.episodeDuration) || d.episodeDuration;
  if (Math.abs(res.total - epTarget) > 1) issues.push({ level:'warn', text:'本集 ' + res.total.toFixed(1) + ' 秒，与目标 ' + epTarget + ' 秒不一致。', target:'drama-shots' });

  // 跨集总览
  const otherEps = [];
  d.episodes.forEach((otherEp, i) => {
    if (i === d.activeEpisode) return;
    const otherShots = (otherEp.shots || []).filter(dramaShotReady);
    const epIssues = [];
    if (!otherShots.length) epIssues.push('无有效镜头');
    if (!otherEp.goal.trim()) epIssues.push('目标为空');
    if (!otherEp.hook.trim()) epIssues.push('钩子为空');
    if (epIssues.length) otherEps.push('第' + (i + 1) + '集' + epIssues.join('、'));
  });
  if (otherEps.length) issues.push({ level:'warn', text:'其他集待补：' + otherEps.join('；') + '。', target:'drama-shots' });

  if (!issues.length) issues.push({ level:'ok', text:'第' + (d.activeEpisode + 1) + '集 / ' + res.n + ' 镜 / ' + res.total.toFixed(1) + ' 秒，结构完整。' });
  return issues;
}

MODES.drama = {
  key:'drama', name:'短剧', sub:'多角色 · 多场景 · 多集', icon:'🎭', badge:'person',
  source:'短剧模式把角色、场景、分集和镜头放在同一张项目表里：角色用 @名字 贯穿，场景写进每一镜，最后按集生成 H3 脚本并导出整部剧。',
  blocks:{}, blockOrder:[], tagOrder:null, groups:[], extras:[], toggles:[], quick:[],
  compose: composeDrama
};
MODE_KEYS.push('drama');
app.drama = dramaDefaultState();

/* ================= 启动 ================= */
function resetModeState(m){
  const M = MODES[m];
  if (!M) return;
  if (m === 'drama'){
    app.drama = dramaDefaultState();
    return;
  }
  app[m] = { sel: {}, extras: {}, toggles: {} };
  M.groups.forEach(g => { app[m].sel[g.id] = []; });
  (M.extras || []).forEach(f => { app[m].extras[f.id] = f.value; });
  (M.toggles || []).forEach(t => { app[m].toggles[t.id] = t.value; });
}

function uniqueProjectName(name){
  const base = String(name || '').trim() || '未命名短剧';
  const list = loadProjects();
  if (!list.some(p => p.name === base)) return base;
  let index = 2;
  while (list.some(p => p.name === base + ' ' + index)) index += 1;
  return base + ' ' + index;
}

function createProject(rawName){
  resetModeState('portrait');
  resetModeState('scene');
  resetModeState('video');
  app.drama = dramaDefaultState();
  setCurrentProjectId('');
  const name = uniqueProjectName(rawName);
  app.drama.title = name;
  projectMeta.name = name;
  projectMeta.duration = 10;
  projectMeta.ratio = app.drama.ratio;
  clearEditedOutput();
  switchMode('drama');
  if (saveCurrentProject()) toast('已新建：' + name);
}

function initState(){
  MODE_KEYS.forEach(k => {
    const M = MODES[k];
    M.groups.forEach(g => { app[k].sel[g.id] = []; });
    (M.extras || []).forEach(f => { app[k].extras[f.id] = f.value; });
    (M.toggles || []).forEach(t => { app[k].toggles[t.id] = t.value; });
  });
}

function restore(){
  let saved = null;
  try { saved = JSON.parse(LS.get(LS_KEY) || 'null'); } catch (e) {}
  if (!saved || !saved.app) return false;
  if (saved.mode && MODES[saved.mode]) mode = saved.mode;
  MODE_KEYS.forEach(k => {
    const src = saved.app[k] || {};
    const M = MODES[k];
    M.groups.forEach(g => {
      const v = src.sel ? src.sel[g.id] : '';
      const arr = selArr(v).filter(i => i < g.opts.length);
      app[k].sel[g.id] = arr;
    });
    (M.extras || []).forEach(f => {
      const v = src.extras ? src.extras[f.id] : undefined;
      app[k].extras[f.id] = (v === undefined || v === null || v === '') ? f.value : v;
    });
    (M.toggles || []).forEach(t => {
      const v = src.toggles ? src.toggles[t.id] : undefined;
      app[k].toggles[t.id] = (v === undefined) ? t.value : !!v;
    });
    if (k === 'video') app.video.chat = Array.isArray(src.chat) ? src.chat.slice(-40) : [];
  });

  if (saved.app.drama){
    app.drama = normalizeDrama(saved.app.drama);
  }
  return true;
}


/* ================= AI 编剧助手 ================= */
function getAIConfig(){
  try {
    const raw = JSON.parse(LS.get(LS_AI_CONFIG) || '{}');
    return {
      baseUrl: String(raw.baseUrl || '').trim().replace(/\/+$/, ''),
      apiKey: String(raw.apiKey || ''),
      model: String(raw.model || '').trim()
    };
  } catch (e) {
    return { baseUrl: '', apiKey: '', model: '' };
  }
}

function saveAIConfig(cfg){
  LS.set(LS_AI_CONFIG, JSON.stringify(cfg));
}

/* ---------- 传输层：能走本地代理就走代理，绕开浏览器 CORS ---------- */
const AI_PROXY_PREFIX = '/__ai/';
const AI_PROXY_SERVICE = 'prompt-workbench-ai-proxy';
const AI_PROXY_CANDIDATES = ['http://127.0.0.1:5173', 'http://localhost:5173'];
let aiProxyProbe = null;
let aiProxyOrigin = '';

function aiPageOpenedByFile(){
  return location.protocol === 'file:';
}

function aiAbort(ms){
  return (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(ms) : undefined;
}

async function probeAIProxy(){
  const candidates = /^https?:$/i.test(location.protocol)
    ? [location.origin].concat(AI_PROXY_CANDIDATES)
    : AI_PROXY_CANDIDATES;
  for (const origin of candidates) {
    try {
      const resp = await fetch(origin + AI_PROXY_PREFIX + 'ping', { signal: aiAbort(1500) });
      if (!resp.ok) continue;
      const info = await resp.json().catch(() => null);
      if (info && info.service === AI_PROXY_SERVICE) return origin;
    } catch (e) { /* 这个地址上没有代理，继续试下一个 */ }
  }
  return '';
}

function detectAIProxy(refresh){
  if (!aiProxyProbe || refresh) {
    aiProxyProbe = probeAIProxy().then(origin => { aiProxyOrigin = origin; return origin; });
  }
  return aiProxyProbe;
}

function aiProxyUrl(origin, baseUrl, kind){
  return origin + AI_PROXY_PREFIX + kind + '?base=' + encodeURIComponent(baseUrl.replace(/\/+$/, ''));
}

async function aiFetch(baseUrl, kind, init){
  const proxy = await detectAIProxy(false);
  if (proxy) return fetch(aiProxyUrl(proxy, baseUrl, kind), init);
  try {
    return await fetch(baseUrl.replace(/\/+$/, '') + '/' + kind, init);
  } catch (networkError){
    const late = await detectAIProxy(true);
    if (!late) throw networkError;
    return fetch(aiProxyUrl(late, baseUrl, kind), init);
  }
}

/* ---------- 将底层报错翻译成用户能照着做的提示 ---------- */
function aiIsNetworkError(message){
  return /failed to fetch|networkerror|fetch failed|load failed|err_|\bnet::/i.test(message);
}

function aiNetworkHint(baseUrl){
  if (aiPageOpenedByFile()) return '双击打开的 index.html 来源是 file://，本地 AI 会拒绝这类请求。请在项目目录运行 npm start，再打开 http://localhost:5173';
  if (/^https:/i.test(location.protocol) && /localhost|127\.0\.0\.1/i.test(baseUrl)) return '在线版是 https，直连本机 http AI 服务容易被浏览器拦截。请在本机运行 npm start 后访问 http://localhost:5173';
  return '连不上 ' + baseUrl + '：确认服务已启动、端口正确、地址末尾带 /v1';
}

function aiTransportError(error, baseUrl){
  const text = String((error && error.name) || '') + ' ' + String((error && error.message) || error || '');
  if (/timeout|abort/i.test(text)) return '请求超时：' + baseUrl + ' 没有及时响应，确认服务已启动';
  if (aiIsNetworkError(text)) return aiNetworkHint(baseUrl);
  return String((error && error.message) || error || '请求失败');
}

async function aiHttpError(resp){
  const raw = (await resp.text().catch(() => '')).trim();
  let detail = raw.slice(0, 200);
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.error) detail = String(typeof parsed.error === 'object' ? (parsed.error.message || JSON.stringify(parsed.error)) : parsed.error).slice(0, 200);
  } catch (e) { /* 不是 JSON 就当纯文本用 */ }
  if (resp.status === 403) return 'AI 服务拒绝当前网页来源（HTTP 403）。本地 Ollama 请设置环境变量 OLLAMA_ORIGINS=* 后重启，或运行 npm start 走本地代理';
  if (resp.status === 401) return 'API 密钥缺失或无效（HTTP 401）';
  if (resp.status === 404) return '没找到接口（HTTP 404），地址可能填错了：本地服务末尾要带 /v1' + (detail ? '。' + detail : '');
  return 'HTTP ' + resp.status + (detail ? '：' + detail : '');
}

function aiSettingsStatus(msg, kind){
  const el = $('#aiSettingsStatus');
  if (!el) return;
  el.textContent = msg || '';
  el.classList.remove('ok', 'err');
  if (kind === 'ok') el.classList.add('ok');
  if (kind === 'err') el.classList.add('err');
}

const AI_CHAT_TIMEOUT_MS = 180000;

/* 流式回调经模块级变量传入，保持 aiChat(messages, signal) 的「超时 + 取消信号」签名 */
let aiChatStreamHandler = null;

async function aiChat(messages, signal){
  const onChunk = aiChatStreamHandler;
  aiChatStreamHandler = null;
  const streaming = typeof onChunk === 'function';
  const cfg = getAIConfig();
  if (!cfg.baseUrl || !cfg.model){
    throw new Error('请先在「⚙ API 设置」里填写 API 地址和模型');
  }
  const headers = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) headers['Authorization'] = 'Bearer ' + cfg.apiKey;
  let resp;
  try {
    resp = await aiFetch(cfg.baseUrl, 'chat/completions', {
      method: 'POST',
      headers,
      signal: signal || aiAbort(AI_CHAT_TIMEOUT_MS),
      body: JSON.stringify({
        model: cfg.model,
        messages,
        temperature: 0.8,
        ...(streaming ? { stream: true } : {})
      })
    });
  } catch (e){
    throw new Error(aiTransportError(e, cfg.baseUrl));
  }
  if (!resp.ok){
    throw new Error(await aiHttpError(resp));
  }
  if (streaming && resp.body && typeof resp.body.getReader === 'function'){
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let full = '';
    const consume = line => {
      const raw = line.trim();
      if (!raw.startsWith('data:')) return;
      const payload = raw.slice(5).trim();
      if (!payload || payload === '[DONE]') return;
      try {
        const j = JSON.parse(payload);
        const choice = j && j.choices && j.choices[0];
        const delta = choice && choice.delta && choice.delta.content;
        if (delta){
          full += delta;
          onChunk(delta, full);
        }
      } catch (e) {}
    };
    for (;;){
      const part = await reader.read();
      if (part.done) break;
      buffer += decoder.decode(part.value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      lines.forEach(consume);
    }
    if (buffer.trim()) consume(buffer);
    if (!full.trim()){
      const hint = buffer.trim().slice(0, 200);
      throw new Error('AI 没有返回流式内容' + (hint ? '（收到原文：' + hint + '）' : '，请检查模型名称是否正确'));
    }
    return full;
  }
  const data = await resp.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!content) throw new Error('AI 没有返回内容，请检查模型名称是否正确');
  return content;
}

function modelIdsFromPayload(data){
  if (!data) return [];
  const raw = Array.isArray(data.data) ? data.data : (Array.isArray(data.models) ? data.models : []);
  const ids = raw.map(item => typeof item === 'string' ? item : String((item && (item.id || item.name)) || '')).filter(Boolean);
  return Array.from(new Set(ids));
}

async function fetchAIModels(baseUrl, apiKey){
  const headers = apiKey ? { 'Authorization': 'Bearer ' + apiKey } : {};
  let resp;
  try {
    resp = await aiFetch(baseUrl, 'models', { headers, signal: aiAbort(20000) });
  } catch (e){
    throw new Error(aiTransportError(e, baseUrl));
  }
  if (!resp.ok) throw new Error(await aiHttpError(resp));
  const data = await resp.json().catch(() => null);
  return modelIdsFromPayload(data);
}

function extractAIJson(text){
  let s = String(text || '').trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) s = fence[1].trim();
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first >= 0 && last > first) s = s.slice(first, last + 1);
  try {
    return JSON.parse(s);
  } catch (e) {
    /* 模型输出被截断时，救回数组里已经闭合的对象（例如 shots 只写了一半） */
    const m = s.match(/"([A-Za-z_]\w*)"\s*:\s*\[/);
    if (m){
      const start = s.indexOf('[', m.index);
      const tail = s.slice(start + 1);
      const objs = [];
      let depth = 0, objStart = -1, inStr = false, escape = false;
      for (let i = 0; i < tail.length; i++){
        const ch = tail[i];
        if (escape){ escape = false; continue; }
        if (ch === '\\'){ escape = true; continue; }
        if (ch === '"'){ inStr = !inStr; continue; }
        if (inStr) continue;
        if (ch === '{'){ if (depth === 0) objStart = i; depth++; }
        else if (ch === '}'){
          depth--;
          if (depth === 0 && objStart >= 0){
            try { objs.push(JSON.parse(tail.slice(objStart, i + 1))); } catch (e2) {}
            objStart = -1;
          }
        }
      }
      if (objs.length){
        const out = {};
        out[m[1]] = objs;
        return out;
      }
    }
    throw e;
  }
}


const AI_VIDEO_SYSTEM = '你是视频提示词写作助手。用户给一句话画面想法，你输出结构化 JSON，字段：subject（主体，谁/什么）、action（动作与变化）、setting（场景与道具）、lighting（光影与质感）、camera（镜头与运镜，写清景别和运动方式）、sound（声音设计）、negative（要避免的内容）、duration（4-10 秒的数字）。每项用中文写具体、可直接用于 AI 视频生成。若用户消息中带有已选人物信息，subject、setting、lighting 等必须与该人物保持一致，不要更换人物身份；其余自由发挥。只输出 JSON，不要其他文字。';

async function aiGeneratePortrait(){
  const idea = ($('#aiIdea').value || '').trim();
  if (!idea){ toast('先描述想要的人物形象'); return; }
  const btn = $('#btnAIGenerate');
  btn.disabled = true;
  try {
    const catalog = portraitCatalog();
    const system = '你是人物形象搭配助手。用户给一段人物描述，你要从下面词库中为相关分组各挑 1 个最匹配的 value。只能使用词库里给出的 value，不能自创；不确定的分组就省略。输出 JSON：{"分组id":"value", ...}。只输出 JSON，不要其他文字。\n词库：' + JSON.stringify(catalog);
    const raw = await aiChat([
      { role: 'system', content: system },
      { role: 'user', content: '人物描述：' + idea + '。请从词库挑选标签，输出 JSON。' }
    ]);
    const picks = extractAIJson(raw);
    const map = {};
    Object.keys(picks || {}).forEach(id => {
      if (catalog[id]) map[id] = picks[id];
    });
    if (!Object.keys(map).length) throw new Error('AI 没有选出可用标签');
    setSelection('portrait', map);
    switchMode('portrait', true);
    toast('已搭配 ' + Object.keys(map).length + ' 组人物标签');
  } catch (e){
    toast('AI 生成失败：' + (e && e.message ? e.message : '未知错误'));
  } finally {
    btn.disabled = false;
  }
}

async function aiGenerateScene(){
  const idea = ($('#aiIdea').value || '').trim();
  if (!idea){ toast('先描述想要的场景画面'); return; }
  const btn = $('#btnAIGenerate');
  btn.disabled = true;
  try {
    const catalog = sceneCatalog();
    const system = '你是场景画面搭配助手。用户给一段场景描述，你要从下面词库中为相关分组各挑 1 个最匹配的 value。只能使用词库里给出的 value，不能自创；不确定的分组就省略。输出 JSON：{"分组id":"value", ...}。只输出 JSON，不要其他文字。\n词库：' + JSON.stringify(catalog);
    const raw = await aiChat([
      { role: 'system', content: system },
      { role: 'user', content: '场景描述：' + idea + '。请从词库挑选标签，输出 JSON。' }
    ]);
    const picks = extractAIJson(raw);
    const map = {};
    Object.keys(picks || {}).forEach(id => {
      if (catalog[id]) map[id] = picks[id];
    });
    if (!Object.keys(map).length) throw new Error('AI 没有选出可用标签');
    setSelection('scene', map);
    switchMode('scene', true);
    toast('已搭配 ' + Object.keys(map).length + ' 组场景标签');
  } catch (e){
    toast('AI 生成失败：' + (e && e.message ? e.message : '未知错误'));
  } finally {
    btn.disabled = false;
  }
}

async function aiGenerateVideo(){
  const idea = ($('#aiIdea').value || '').trim();
  if (!idea){ toast('先描述想要的画面'); return; }
  const filledNow = Object.keys(app.video.extras || {}).filter(k => k.indexOf('v_') === 0 && String(app.video.extras[k] || '').trim()).length;
  if (filledNow && typeof confirm === 'function' &&
      !confirm('会用 AI 结果覆盖视频结构里已填的 ' + filledNow + ' 个字段。继续？')) return;
  const btn = $('#btnAIGenerate');
  btn.disabled = true;
  try {
    const info = portraitSummary();
    const persona = info.hasSelection
      ? '（已选人物：' + [
          info.subject,
          info.outfit && ('服装' + info.outfit),
          info.scene && ('场景' + info.scene),
          info.style && ('风格' + info.style),
          info.tags && ('英文标签 ' + info.tags)
        ].filter(Boolean).join('；') + '）'
      : '';
    const raw = await aiChat([
      { role: 'system', content: AI_VIDEO_SYSTEM },
      { role: 'user', content: '画面想法：' + idea + persona + '。输出 JSON。' }
    ]);
    const data = extractAIJson(raw);
    const map = {
      v_subject: data.subject, v_action: data.action, v_setting: data.setting,
      v_lighting: data.lighting, v_camera: data.camera, v_sound: data.sound, v_negative: data.negative,
      v_duration: data.duration
    };
    let filled = 0;
    Object.keys(map).forEach(k => {
      if (k === 'v_duration'){
        const d = Number(map[k]);
        if (Number.isFinite(d) && d >= 4 && d <= 10){ app.video.extras[k] = d; filled++; }
        return;
      }
      const val = String(map[k] || '').trim();
      if (val){ app.video.extras[k] = val; filled++; }
    });
    if (!filled) throw new Error('AI 没有返回可用内容');
    switchMode('video', true);
    toast('已写入视频结构（' + filled + ' 项）');
  } catch (e){
    toast('AI 生成失败：' + (e && e.message ? e.message : '未知错误'));
  } finally {
    btn.disabled = false;
  }
}

function runTopAI(){
  if (mode === 'portrait'){ aiGeneratePortrait(); return; }
  if (mode === 'scene'){ aiGenerateScene(); return; }
  if (mode === 'video'){ aiGenerateVideo(); return; }
  openChatFromTop();
}

function openChatFromTop(){
  const idea = ($('#aiIdea').value || '').trim();
  if (!idea){ toast('先写一个想法，我们来聊'); return; }
  if (typeof stOpen === 'function') stOpen('chat');
  if (typeof stSetMode === 'function') stSetMode('chat');
  const input = document.getElementById('stChatText');
  if (!input){ toast('创作台还没准备好'); return; }
  input.value = idea;
  input.focus();
  if (typeof stSendChat === 'function') stSendChat();
}

/* 从顶栏打开创作台并切到指定模式（wizard = 分步生成，revise = 改写本镜） */
function openStudioMode(modeName){
  if (typeof stOpen === 'function') stOpen('chat');
  if (typeof stSetMode === 'function') stSetMode(modeName);
  const input = document.getElementById('stChatText');
  if (!input){ toast('创作台还没准备好'); return; }
  if (modeName === 'wizard'){
    const idea = ($('#aiIdea').value || '').trim();
    if (idea) input.value = idea;
  }
  input.focus();
}



const AI_PORTRAIT_GROUPS = [
  'lib_quality','lib_photography','lib_lighting','lib_composition',
  'lib_medium','lib_genre','lib_effect',
  'lib_job','lib_age','lib_body','lib_hair','lib_eye','lib_face',
  'lib_clothes','lib_uniform','lib_traditional','lib_scenario',
  'lib_pose','lib_expression','lib_gaze',
  'lib_city','lib_nature','lib_outdoor','lib_interior','lib_background'
];

function portraitCatalog(limit){
  const cap = limit || 18;
  const groups = MODES.portrait.groups;
  const catalog = {};
  AI_PORTRAIT_GROUPS.forEach(id => {
    const g = groups.find(x => x.id === id);
    if (!g) return;
    const values = g.opts.slice(0, cap).map(o => Array.isArray(o) ? o[1] : o).filter(Boolean);
    if (values.length) catalog[id] = { label: g.label, values };
  });
  return catalog;
}

/* 场景出图 AI 词库：聚焦环境 / 光影 / 风格，不含人物类 */
const AI_SCENE_GROUPS = [
  'lib_quality','lib_photography','lib_lighting','lib_composition',
  'lib_medium','lib_genre','lib_effect',
  'lib_scenario','lib_city','lib_nature','lib_outdoor','lib_interior','lib_background'
];

function sceneCatalog(limit){
  const cap = limit || 18;
  const groups = MODES.scene.groups;
  const catalog = {};
  AI_SCENE_GROUPS.forEach(id => {
    const g = groups.find(x => x.id === id);
    if (!g) return;
    const values = g.opts.slice(0, cap).map(o => Array.isArray(o) ? o[1] : o).filter(Boolean);
    if (values.length) catalog[id] = { label: g.label, values };
  });
  return catalog;
}

function openAISettings(){
  const panel = $('#aiSettingsPanel');
  const cfg = getAIConfig();
  $('#aiBaseUrl').value = cfg.baseUrl;
  $('#aiApiKey').value = cfg.apiKey;
  $('#aiModel').value = cfg.model;
  aiSettingsStatus('');
  markAIPreset(cfg.baseUrl);
  fillModelList([]);
  renderAIRuntimeHint();
  detectAIProxy().then(renderAIRuntimeHint).catch(() => {});
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  panel.addEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function renderAIRuntimeHint(){
  const el = $('#aiRuntimeHint');
  if (!el) return;
  const input = $('#aiBaseUrl');
  const baseUrl = input ? input.value.trim() : '';
  el.classList.remove('ok', 'err');
  el.textContent = '';
  if (aiProxyOrigin){
    el.textContent = '已连上本地代理（' + aiProxyOrigin + '），请求不受浏览器 CORS 限制';
    el.classList.add('ok');
    return;
  }
  if (aiPageOpenedByFile()){
    el.textContent = '当前用 file:// 打开，本地 AI 会拒绝这类请求。请在项目目录运行 npm start，再打开 http://localhost:5173';
    el.classList.add('err');
    return;
  }
  if (/^https:/i.test(location.protocol) && /localhost|127\.0\.0\.1/i.test(baseUrl)){
    el.textContent = '在线版是 https，直连本机 http 服务可能被浏览器拦截。失败时请在本机运行 npm start 后访问 http://localhost:5173';
    el.classList.add('err');
  }
}

function markAIPreset(baseUrl){
  document.querySelectorAll('.ai-preset').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.baseUrl || '') === baseUrl);
  });
}

function applyAIPreset(btn){
  $('#aiBaseUrl').value = btn.dataset.baseUrl || '';
  $('#aiModel').placeholder = btn.dataset.modelPlaceholder || 'gpt-4o-mini';
  if (btn.dataset.keyRequired === '0') $('#aiApiKey').value = '';
  markAIPreset(btn.dataset.baseUrl || '');
  fillModelList([]);
  aiSettingsStatus('已填入 ' + btn.textContent.trim() + '，点「测试连接」验证', 'ok');
}

/* ---- 模型下拉：深色 combobox，替代原生 datalist ---- */
let aiModelIds = [];

function fillModelList(ids){
  aiModelIds = Array.isArray(ids) ? ids.slice() : [];
  const search = $('#aiModelSearch');
  if (search) search.value = '';
  openAIModelCombo(false);
  renderAIModelList('');
}

function renderAIModelList(filter){
  const list = $('#aiModelList');
  if (!list) return;
  const current = ($('#aiModel') ? $('#aiModel').value : '').trim();
  const q = String(filter || '').trim().toLowerCase();
  const ids = aiModelIds.filter(id => !q || String(id).toLowerCase().indexOf(q) >= 0);
  const count = $('#aiModelCount');
  if (count) count.textContent = !aiModelIds.length ? '未获取'
    : (ids.length === aiModelIds.length ? aiModelIds.length + ' 个' : ids.length + ' / ' + aiModelIds.length + ' 个');
  if (!ids.length){
    list.innerHTML = '<div class="combo-empty">' + (aiModelIds.length ? '没有匹配的模型' : '还没有模型列表，点「获取模型」拉取') + '</div>';
    return;
  }
  list.innerHTML = ids.map(id =>
    '<button type="button" class="ms-item combo-opt' + (id === current ? ' sel' : '') + '" data-id="' + esc(id) + '">' +
      '<span class="ms-name">' + esc(id) + '</span>' +
      (id === current ? '<span class="ms-tag">当前</span>' : '') +
    '</button>').join('');
}

function openAIModelCombo(open){
  const box = $('#aiModelBox');
  if (!box) return;
  if (open){
    closeAllMs(box);
    box.classList.add('open');
    renderAIModelList($('#aiModelSearch') ? $('#aiModelSearch').value : '');
  } else {
    box.classList.remove('open');
  }
}

function chooseAIModel(id){
  const input = $('#aiModel');
  if (input){ input.value = id; input.dispatchEvent(new Event('input')); }
  const search = $('#aiModelSearch');
  if (search) search.value = '';
  openAIModelCombo(false);
  renderAIModelList('');
  aiSettingsStatus('已选择模型 ' + id, 'ok');
}

function initAIModelCombo(){
  const box = $('#aiModelBox'), input = $('#aiModel'), caret = $('#btnAIModelCaret');
  const search = $('#aiModelSearch'), list = $('#aiModelList');
  if (!box || !input || !list) return;
  box.addEventListener('click', e => e.stopPropagation());
  caret.addEventListener('click', () => openAIModelCombo(!box.classList.contains('open')));
  input.addEventListener('focus', () => { if (aiModelIds.length) openAIModelCombo(true); });
  input.addEventListener('input', () => {
    renderAIModelList(search ? search.value : '');
    if (aiModelIds.length) openAIModelCombo(true);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown'){ e.preventDefault(); openAIModelCombo(true); if (search) search.focus(); }
    if (e.key === 'Escape' && box.classList.contains('open')){ e.stopPropagation(); openAIModelCombo(false); }
  });
  if (search) search.addEventListener('input', () => renderAIModelList(search.value));
  search.addEventListener('keydown', e => {
    if (e.key === 'Escape'){ e.stopPropagation(); openAIModelCombo(false); input.focus(); }
    if (e.key === 'Enter'){
      e.preventDefault();
      const first = list.querySelector('.combo-opt');
      if (first) chooseAIModel(first.dataset.id);
    }
  });
  list.addEventListener('click', e => {
    const opt = e.target.closest('.combo-opt');
    if (opt) chooseAIModel(opt.dataset.id);
  });
}

async function testAIConnection(){
  const baseUrl = $('#aiBaseUrl').value.trim().replace(/\/+$/, '');
  const apiKey = $('#aiApiKey').value.trim();
  if (!baseUrl){ aiSettingsStatus('先填写 API 地址', 'err'); return; }
  const btn = $('#btnAITest');
  btn.disabled = true;
  aiSettingsStatus('正在连接…');
  try {
    const ids = await fetchAIModels(baseUrl, apiKey);
    aiSettingsStatus(ids.length ? '连接成功 · 发现 ' + ids.length + ' 个模型' : '连接成功', 'ok');
  } catch (e){
    aiSettingsStatus('连接失败：' + e.message, 'err');
  } finally {
    btn.disabled = false;
  }
}

async function loadAIModels(){
  const baseUrl = $('#aiBaseUrl').value.trim().replace(/\/+$/, '');
  const apiKey = $('#aiApiKey').value.trim();
  if (!baseUrl){ aiSettingsStatus('先填写 API 地址', 'err'); return; }
  const btn = $('#btnAILoadModels');
  btn.disabled = true;
  aiSettingsStatus('正在获取模型列表…');
  try {
    const ids = await fetchAIModels(baseUrl, apiKey);
    if (!ids.length) throw new Error('该服务没有返回模型列表');
    fillModelList(ids);
    const model = $('#aiModel');
    if (!model.value) model.value = ids[0];
    openAIModelCombo(true);
    aiSettingsStatus('已获取 ' + ids.length + ' 个模型，可在模型名称框下拉选择', 'ok');
  } catch (e){
    aiSettingsStatus('获取失败：' + e.message, 'err');
  } finally {
    btn.disabled = false;
  }
}

function closeAISettings(){
  const panel = $('#aiSettingsPanel');
  if (!panel) return;
  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  panel.removeEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function saveAISettings(){
  const cfg = {
    baseUrl: $('#aiBaseUrl').value.trim().replace(/\/+$/, ''),
    apiKey: $('#aiApiKey').value.trim(),
    model: $('#aiModel').value.trim()
  };
  if (!cfg.baseUrl || !cfg.model){
    aiSettingsStatus('API 地址和模型名称必填（本地 AI 密钥可留空）', 'err');
    return;
  }
  saveAIConfig(cfg);
  markAIPreset(cfg.baseUrl);
  aiSettingsStatus('已保存', 'ok');
  toast('AI API 设置已保存');
}

function boot(){
  initState();
  const restored = restore();
  restoreProjectMeta();
  restoreCurrentProjectId();

  // 标签页
  document.querySelectorAll('#tabs [data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.mode === mode) return;
      switchMode(btn.dataset.mode);
        });
  });

  renderTabs();
  switchMode(mode, true);
  skinControls(document);
  renderProjects();

  if (!restored) update();

  document.addEventListener('click', () => closeAllMs());
  const libMenu = $('#btnLibMenu');
  const libPop = $('#libMenuPop');
  if (libMenu && libPop){
    libMenu.addEventListener('click', e => {
      e.stopPropagation();
      libPop.hidden = !libPop.hidden;
      libMenu.setAttribute('aria-expanded', String(!libPop.hidden));
    });
    libPop.addEventListener('click', e => {
      if (!e.target.closest('button')) return;
      libPop.hidden = true;
      libMenu.setAttribute('aria-expanded', 'false');
    });
    document.addEventListener('click', e => {
      if (libPop.hidden || e.target.closest('.toolbar-menu')) return;
      libPop.hidden = true;
      libMenu.setAttribute('aria-expanded', 'false');
    });
  }
  $('#btnOpenCases').addEventListener('click', openCasePanel);
  $('#caseClose').addEventListener('click', closeCasePanel);
  $('#btnOpenReference').addEventListener('click', openReferencePanel);
  $('#referenceClose').addEventListener('click', closeReferencePanel);
  $('#btnHelp').addEventListener('click', openHelp);
  $('#helpClose').addEventListener('click', closeHelp);
  $('#btnWipeData').addEventListener('click', wipeLocalData);
  $('#rail').addEventListener('click', onRailClick);
  $('#validationList').addEventListener('click', event => {
    const item = event.target.closest('[data-issue-target]');
    if (item) jumpToIssue(item.dataset.issueTarget);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!document.getElementById('casePanel').hidden) closeCasePanel();
    if (!document.getElementById('referencePanel').hidden) closeReferencePanel();
    if (!document.getElementById('helpPanel').hidden) closeHelp();
    if (!document.getElementById('aiSettingsPanel').hidden) closeAISettings();
  });
  $('#btnAISettings').addEventListener('click', openAISettings);
  $('#aiSettingsClose').addEventListener('click', closeAISettings);
  $('#btnSaveAISettings').addEventListener('click', saveAISettings);
  $('#btnAITest').addEventListener('click', testAIConnection);
  $('#btnAILoadModels').addEventListener('click', loadAIModels);
  initAIModelCombo();
  $('#aiBaseUrl').addEventListener('input', () => {
    markAIPreset($('#aiBaseUrl').value.trim().replace(/\/+$/, ''));
    renderAIRuntimeHint();
  });
  $('#aiPresetRow').addEventListener('click', e => {
    const btn = e.target.closest('.ai-preset');
    if (btn) applyAIPreset(btn);
  });
  $('#btnAIGenerate').addEventListener('click', runTopAI);
  $('#btnAIExpand').addEventListener('click', () => {
    const more = $('#aiMore');
    const expand = $('#btnAIExpand');
    const show = more.hasAttribute('hidden');
    if (show) more.removeAttribute('hidden'); else more.setAttribute('hidden', '');
    expand.setAttribute('aria-expanded', show ? 'true' : 'false');
  });
  $('#btnAIWizard').addEventListener('click', () => openStudioMode('wizard'));
  $('#btnAIRevise').addEventListener('click', () => openStudioMode('revise'));
  $('#btnExportTxt').addEventListener('click', downloadTxt);
  $('#btnCopyDrama').addEventListener('click', () => copyText(dramaExportText()));
  $('#btnSaveProject').addEventListener('click', saveCurrentProject);
  $('#btnExportJson').addEventListener('click', exportProjectJson);
  $('#btnImportJson').addEventListener('click', () => $('#importJson').click());
  $('#importJson').addEventListener('change', e => importProjectJson(e.target.files[0]));
  $('#btnNewProject').addEventListener('click', () => {
    createProject($('#newProjectName').value.trim());
    $('#newProjectName').value = '';
  });

  // 手动编辑标记：改过之后自动刷新不再覆盖
  ['#tags', '#zh'].forEach(sel => {
    $(sel).addEventListener('input', function(){ this.setAttribute('data-edited', '1'); });
  });

  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.copy;
      if (k === 'tags') copyText($('#tags').value.trim());
      else if (k === 'zh') copyText($('#zh').value.trim());
      else if (k === 'current') copyText(currentOutText());
      else if (k === 'h3') copyText($('#h3Text').value.trim());
    });
  });
  document.querySelectorAll('[data-out-tab]').forEach(btn => {
    btn.addEventListener('click', () => setOutTab(btn.dataset.outTab));
  });
  document.querySelectorAll('[data-h3-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      h3Mode = btn.dataset.h3Mode;
      document.querySelectorAll('[data-h3-mode]').forEach(b => b.classList.toggle('active', b === btn));
      renderH3();
    });
  });
  $('#h3Cn').addEventListener('change', renderH3);
  $('#btnH3Polish').addEventListener('click', async () => {
    const btn = $('#btnH3Polish');
    const el = $('#h3Text');
    const base = el.value.trim();
    if (!base){ toast('先让镜头就绪'); return; }
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '生成中…';
    try {
      const common = '只输出提示词本身，不要解释。\n' +
        '1. 三个字段各占一段、之间空一行：integrated_multimodal_description / overall_soundscape / non_diegetic_music。\n' +
        '2. 正文用连贯的自然英文叙述，不要用 Action: / Expression: / Diegetic sound: 这类标签；只有 <d>[Chinese] 台词</d> 保留原文。\n' +
        '3. [Shot 1] 不带时间码；第二镜起写成 [Shot 2] At 00:05.000, the camera cuts to ...（[Shot N] 不可省，时间码后有逗号）。\n' +
        '4. 说话人保留名字写 苏晚 (S1) says:；场景名和设定合并成一句，不要重复；第二镜起不重复外貌。\n' +
        '5. 已有的 <Subject N> / <Picture N> / <Audio N> 标签原样保留。';
      const system = h3HasReferenceImages()
        ? '你是 MiniMax H3 全参考模式（Ref2VA）提示词编辑器。把输入改写成标准六段格式：' +
          'subject_definitions / summary / retention_analysis / detailed_description / overall_soundscape / non_diegetic_music，' +
          '标签 <Subject N> 在所有段落含义一致；summary 以 [reference generation] 开头；' +
          'retention_analysis 每行用 fully_preserved - 说明保留内容；detailed_description 写 350-500 词。' + common
        : '你是 MiniMax H3 视频提示词编辑器。保留 integrated_multimodal_description / overall_soundscape / non_diegetic_music 的顺序，' +
          '以及输入里的首帧指令行。' + common;
      const out = await aiChat([
        { role:'system', content: system },
        { role:'user', content: base + '\n\n请改写为标准 H3 英文提示词。' }
      ]);
      if (!String(out || '').trim()) throw new Error('AI 没有返回内容');
      el.value = String(out).trim();
      $('#h3Meta').textContent = (h3HasReferenceImages() ? 'REF2VA' : h3Mode.toUpperCase()) + ' · AI 标准英文版';
      toast('已生成标准英文版；改动镜头后会重新生成');
    } catch (e){
      toast('生成失败：' + (e && e.message ? e.message : '未知错误'));
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  });

  $('#projectList').addEventListener('click', e => {
    const list = loadProjects();
    const loadEl = e.target.closest('[data-project]');
    const copyEl = e.target.closest('[data-project-copy]');
    const delEl = e.target.closest('[data-project-del]');
    const loadId = loadEl ? loadEl.dataset.project : undefined;
    const copyId = copyEl ? copyEl.dataset.projectCopy : undefined;
    const delId = delEl ? delEl.dataset.projectDel : undefined;
    if (loadId !== undefined) loadProject(list[Number(loadId)]);
    if (copyId !== undefined) {
      const p = list[Number(copyId)];
      if (!p) return;
      const copy = JSON.parse(JSON.stringify(p));
      copy.id = 'p' + Date.now();
      copy.name = p.name + ' · 副本';
      copy.savedAt = Date.now();
      list.unshift(copy);
      saveProjects(list);
      renderProjects();
      toast('已复制项目');
    }
    if (delId !== undefined) {
      const target = list[Number(delId)];
      if (!target) return;
      const isCurrent = target.id === currentProjectId;
      const ask = isCurrent
        ? '「' + target.name + '」是当前正在编辑的项目。\n\n删除后编辑区内容仍在，下次点「保存项目」会作为新项目重新加入。\n\n确定删除？'
        : '确定删除项目「' + target.name + '」？\n\n此操作不可恢复。';
      if (!confirm(ask)) return;
      list.splice(Number(delId), 1);
      if (isCurrent) setCurrentProjectId('');
      if (!saveProjects(list)){
        toast('删除失败：存储写入异常，请刷新后重试');
        return;
      }
      renderProjects();
      toast('已删除项目：' + target.name);
    }
  });
}

document.addEventListener('DOMContentLoaded', boot);











function renderCaseCards(){
  const host = document.getElementById('caseGrid');
  if (!host) return;
  const list = window.T8_CASES || [];
  const category = document.querySelector('#caseCategories .case-chip.active')?.dataset.category || '全部';
  const query = (document.getElementById('caseSearch')?.value || '').trim().toLowerCase();
  const filtered = list.filter(item => {
    const okCat = category === '全部' || item.category === category || item.categoryZh === category;
    const haystack = (item.title + ' ' + item.category + ' ' + item.author + ' ' + item.prompt).toLowerCase();
    return okCat && (!query || haystack.indexOf(query) >= 0);
  });
  document.getElementById('caseCount').textContent = filtered.length + ' / ' + list.length + ' 条';
  host.innerHTML = filtered.map((item, index) => '<article class="case-card">' +
    (item.preview ? '<img loading="lazy" src="' + esc(item.preview) + '" alt="' + esc(item.title) + '">' : '') +
    '<h3>' + esc(item.title) + '</h3>' +
    '<div class="case-meta"><span>' + esc(item.category || item.categoryZh || '') + '</span>' +
      (item.aspect ? '<span>' + esc(item.aspect) + '</span>' : '') +
      (item.author ? '<span>' + esc(item.author) + '</span>' : '') + '</div>' +
    '<div class="case-prompt">' + esc((item.prompt || '').slice(0, 420)) + '</div>' +
    '<div class="case-actions">' +
      '<button class="mini" data-case-copy="' + index + '">复制提示词</button>' +
      (item.sourceUrl ? '<a class="mini" target="_blank" rel="noopener noreferrer" href="' + esc(item.sourceUrl) + '">原帖</a>' : '') +
      (item.gallery ? '<a class="mini" target="_blank" rel="noopener noreferrer" href="' + esc(item.gallery) + '">画廊</a>' : '') +
    '</div></article>').join('');
  host.onclick = async event => {
    const btn = event.target.closest('[data-case-copy]');
    if (!btn) return;
    const item = filtered[Number(btn.dataset.caseCopy)];
    if (!item) return;
    await copyText(item.prompt || '');
  };
}

function ensureScript(src){
  return new Promise((resolve, reject) => {
    if (document.querySelector('script[data-load="' + src + '"]')) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src; s.async = true; s.dataset.load = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('数据加载失败：' + src));
    document.body.appendChild(s);
  });
}

function buildCasePanel(){
  const mount = document.getElementById('caseMount');
  const list = window.T8_CASES || [];
  const categories = Array.from(new Set(list.map(item => item.category || item.categoryZh).filter(Boolean))).sort();
  mount.innerHTML = '<div class="case-panel-inner">' +
    '<h2>MiniMax H3 案例库</h2>' +
    '<p class="muted">来源：xianyu110/awesome-minimax-h3-prompts。按题材筛选、搜索并复制提示词。</p>' +
    '<div class="case-toolbar"><div id="caseCategories" class="case-chips">' +
      ['全部'].concat(categories).map((c, index) =>
        '<button type="button" class="case-chip' + (index === 0 ? ' active' : '') + '" data-category="' + esc(c) + '">' + esc(c) + '</button>'
      ).join('') +
    '</div><div class="case-tools"><input id="caseSearch" type="search" placeholder="搜索标题 / 作者 / 提示词"><span id="caseCount" class="pill"></span></div></div>' +
    '<div class="case-grid" id="caseGrid"></div></div>';
  document.getElementById('caseCategories').addEventListener('click', event => {
    const chip = event.target.closest('.case-chip');
    if (!chip) return;
    document.querySelectorAll('#caseCategories .case-chip').forEach(item => item.classList.toggle('active', item === chip));
    renderCaseCards();
  });
  document.getElementById('caseSearch').addEventListener('input', renderCaseCards);
  renderCaseCards();
}

async function openCasePanel(){
  const panel = document.getElementById('casePanel');
  const mount = document.getElementById('caseMount');
  if (!panel || !mount) return;
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  panel.addEventListener('click', panelBackdropClose);
  syncModalScrollLock();
  if (mount.querySelector('.case-panel-inner')) return;
  if (!window.T8_CASES){
    mount.innerHTML = '<div class="case-panel-inner"><p class="muted">正在加载案例库…</p></div>';
    try { await ensureScript('js/case-data.js'); }
    catch (e){ mount.innerHTML = '<div class="case-panel-inner"><p class="muted">' + esc(e.message) + '，请重新打开。</p></div>'; return; }
  }
  buildCasePanel();
}

function closeCasePanel(){
  const panel = document.getElementById('casePanel');
  if (!panel) return;
  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  panel.removeEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function buildReferenceFrame(mount){
  const frame = document.createElement('iframe');
  frame.id = 'referenceFrame';
  frame.title = 'AI 短剧参考库';
  frame.setAttribute('sandbox', 'allow-scripts allow-popups allow-downloads allow-same-origin');
  frame.style.cssText = 'width:100%;height:100%;border:0;background:#0f1115;display:block';
  const scrollbarCss = 'html{scrollbar-gutter:stable;scrollbar-color:#3a4250 #0f1115;scrollbar-width:thin}' +
    'html::-webkit-scrollbar{width:10px}' +
    'html::-webkit-scrollbar-track{background:#0f1115}' +
    'html::-webkit-scrollbar-thumb{background:#3a4250;border:2px solid #0f1115;border-radius:999px}' +
    'html::-webkit-scrollbar-thumb:hover{background:#4b5563}';
  const doc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + window.__T8_REFERENCE_CSS__ + scrollbarCss + '</style></head><body>' + window.__T8_REFERENCE_MARKUP__ + '<script>' + window.__T8_REFERENCE_JS__.split('</script>').join('<\\/script>') + '<\/script></body></html>';
  frame.srcdoc = doc;
  mount.appendChild(frame);
}

async function openReferencePanel(){
  const panel = document.getElementById('referencePanel');
  const mount = document.getElementById('referenceMount');
  if (!panel || !mount) return;
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  panel.addEventListener('click', panelBackdropClose);
  syncModalScrollLock();
  if (mount.querySelector('iframe')) return;
  if (!window.__T8_REFERENCE_MARKUP__){
    mount.innerHTML = '<div class="ref-modal-inner"><p class="muted">正在加载参考库…</p></div>';
    try { await ensureScript('js/reference-data.js'); }
    catch (e){ mount.innerHTML = '<div class="ref-modal-inner"><p class="muted">' + esc(e.message) + '，请重新打开。</p></div>'; return; }
  }
  mount.innerHTML = '';
  buildReferenceFrame(mount);
}

function closeReferencePanel(){
  const panel = document.getElementById('referencePanel');
  if (!panel) return;
  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  panel.removeEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function panelBackdropClose(event){
  if (event.target !== event.currentTarget) return;
  const closers = {
    refPanel: 'closeRef',
    casePanel: 'closeCasePanel',
    referencePanel: 'closeReferencePanel',
    aiSettingsPanel: 'closeAISettings',
    helpPanel: 'closeHelp',
    studioPanel: 'stClose',
    epPreviewPanel: 'closeEpisodePreview'
  };
  const fn = closers[event.currentTarget.id];
  if (fn && typeof window[fn] === 'function'){ window[fn](); return; }
  event.currentTarget.hidden = true;
  event.currentTarget.setAttribute('aria-hidden', 'true');
  syncModalScrollLock();
}

function openHelp(){
  const panel = document.getElementById('helpPanel');
  if (!panel) return;
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  panel.addEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function closeHelp(){
  const panel = document.getElementById('helpPanel');
  if (!panel) return;
  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  panel.removeEventListener('click', panelBackdropClose);
  syncModalScrollLock();
}

function wipeLocalData(){
  if (!confirm('将删除浏览器保存的项目、资产、模板、撤销记录与 API 设置。\n此操作不可恢复。确定要清空吗？')) return;
  localStorage.clear();
  location.reload();
}

function onRailClick(event){
  const btn = event.target.closest('.rail-btn');
  if (!btn) return;
  const id = btn.dataset.rail;
  const target = document.getElementById(id);
  if (!target) return;
  setRailActive(id);
  if (target.tagName === 'DETAILS') target.open = true;
  target.scrollIntoView({ behavior:'smooth', block:'start' });
}

function jumpToIssue(id){
  const target = document.getElementById(id);
  if (!target) return;
  if (target.tagName === 'DETAILS') target.open = true;
  setRailActive(id);
  target.scrollIntoView({ behavior:'smooth', block:'start' });
}
