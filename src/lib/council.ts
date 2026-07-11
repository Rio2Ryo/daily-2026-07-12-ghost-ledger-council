export type Resident = {
  id: string;
  name: string;
  room: string;
  publicRecord: string;
  privateRecord: string;
  trust: number;
  tension: number;
  scar?: string;
  x: number;
  y: number;
};

export type CouncilLog = { id: string; turn: number; kind: string; text: string };
export type CouncilState = {
  seed: number;
  loop: number;
  turn: number;
  residents: Resident[];
  logs: CouncilLog[];
  lastWeirdInput: string;
  buttonWords: { audit: string; confront: string; stitch: string; replay: string };
};

export type CouncilSummary = {
  loop: number;
  turn: number;
  renamed: number;
  totalTension: number;
  lastWeirdInput: string;
  buttonWords: string[];
  publicPrivateMismatches: number;
};

export type GhostLedgerDebug = {
  reset: (opts?: { seed?: number; carry?: boolean }) => CouncilState;
  audit: () => CouncilState;
  confront: (id?: string) => CouncilState;
  stitch: (text?: string) => CouncilState;
  replay: () => CouncilState;
  injectWeird: (text: string) => CouncilState;
  export: () => string;
  summary: () => CouncilSummary;
  getState: () => CouncilState;
};

const rooms = ['台所', '玄関', '浴室', '書庫', 'ベランダ'];
const baseNames = ['鍵守ミオ', '湯気のサナ', '郵便箱オト', '椅子係ネム', '観葉植物リク'];
const publicRecords = ['夜は静かだった', '誰も鍵を触っていない', '請求書は正常', '椅子は動いていない', '植物は水を飲んだ'];
const privateRecords = ['鍵穴に昨日のため息が残った', '湯気が嘘を覚えた', '請求書が住人の名前を食べた', '椅子が2cm逃げた', '植物が未送信DMを吸った'];

function rng(seed: number) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

export function sanitizeInput(input: string) {
  return input.replace(/[<>]/g, (c) => (c === '<' ? '‹' : '›')).slice(0, 90);
}

function logId(turn: number, kind: string, index: number) {
  return `${turn}-${kind}-${index}-${Math.floor(Math.random() * 100000)}`;
}

function makeButtons(loop: number, lastWeirdInput: string) {
  const scarWord = lastWeirdInput ? '痕跡' : '記録';
  return {
    audit: loop > 0 ? `前周の${scarWord}を監査` : '公開台帳を監査',
    confront: loop > 1 ? '名前が変わった住人を問い詰める' : '矛盾した住人を問い詰める',
    stitch: lastWeirdInput ? '変な入力を傷に縫う' : '台帳を縫合する',
    replay: loop > 0 ? '次の周回で傷を持ち越す' : '幽霊会議をもう一周',
  };
}

export function createCouncil(seed = 712, carry?: Partial<CouncilState>): CouncilState {
  const rand = rng(seed + (carry?.loop ?? 0) * 37);
  const lastWeirdInput = carry?.lastWeirdInput ?? '';
  const loop = carry?.loop ?? 0;
  const residents = baseNames.map((name, index) => {
    const scar = carry?.residents?.[index]?.scar;
    const renamed = scar ? `${name}（${scar.slice(0, 6)}係）` : loop > 0 && index === loop % baseNames.length ? `${name}・二周目` : name;
    return {
      id: `resident-${index}`,
      name: renamed,
      room: rooms[index],
      publicRecord: publicRecords[index],
      privateRecord: privateRecords[(index + Math.floor(rand() * 3)) % privateRecords.length],
      trust: Math.round((42 + rand() * 45 - loop * 4) * 10) / 10,
      tension: Math.round((18 + rand() * 50 + loop * 8 + (scar ? 18 : 0)) * 10) / 10,
      scar,
      x: Math.round(12 + rand() * 72),
      y: Math.round(18 + rand() * 60),
    };
  });
  return {
    seed,
    loop,
    turn: 0,
    residents,
    lastWeirdInput,
    buttonWords: makeButtons(loop, lastWeirdInput),
    logs: [
      { id: '0-start-0', turn: 0, kind: 'start', text: loop ? `第${loop + 1}周: 前回の傷が名前とボタンを変えた。` : '幽霊住人会議が始まった。公開台帳と私的記憶が食い違っている。' },
    ],
  };
}

function append(state: CouncilState, kind: string, text: string): CouncilState {
  const turn = state.turn + 1;
  return { ...state, turn, logs: [...state.logs, { id: logId(turn, kind, state.logs.length), turn, kind, text }] };
}

export function audit(state: CouncilState): CouncilState {
  const worst = [...state.residents].sort((a, b) => b.tension - a.tension)[0];
  return append(state, 'audit', `${worst.room}の${worst.name}: 公開「${worst.publicRecord}」/ 私的「${worst.privateRecord}」。張力 ${worst.tension.toFixed(1)}。`);
}

export function confront(state: CouncilState, id?: string): CouncilState {
  const target = state.residents.find((r) => r.id === id) ?? [...state.residents].sort((a, b) => b.tension - a.tension)[0];
  const residents = state.residents.map((r) => r.id === target.id ? { ...r, tension: Math.max(0, r.tension - 19), trust: Math.max(0, r.trust - 7), scar: r.scar ?? '証言割れ' } : r.tension > 55 ? { ...r, tension: r.tension + 5 } : r);
  return append({ ...state, residents }, 'confront', `${target.name}を問い詰めた。本人の張力は下がったが、隣室に+5の副作用。`);
}

export function stitch(state: CouncilState, raw = '朝の修復糸'): CouncilState {
  const clean = sanitizeInput(raw);
  const target = [...state.residents].sort((a, b) => b.tension - a.tension)[0];
  const residents = state.residents.map((r) => r.id === target.id ? { ...r, scar: clean, name: `${r.name.replace(/（.*?）/g, '')}（${clean.slice(0, 6)}）`, tension: Math.max(0, r.tension - 26), publicRecord: `修復痕: ${clean}` } : r);
  const next = { ...state, residents, lastWeirdInput: clean, buttonWords: makeButtons(state.loop, clean) };
  return append(next, 'stitch', `入力「${clean}」を${target.room}の物理的な傷として縫い込んだ。DOMでは文字としてだけ保持。`);
}

export function replay(state: CouncilState): CouncilState {
  const next = createCouncil(state.seed, { ...state, loop: state.loop + 1 });
  return append(next, 'replay', `第${next.loop + 1}周へ。傷は住人名・ボタン文言・張力へ持ち越された。`);
}

export function exportState(state: CouncilState) {
  return JSON.stringify({ ...state, summary: summarize(state) }, null, 2);
}

export function summarize(state: CouncilState): CouncilSummary {
  return {
    loop: state.loop,
    turn: state.turn,
    renamed: state.residents.filter((r) => r.name.includes('（')).length,
    totalTension: Math.round(state.residents.reduce((sum, r) => sum + r.tension, 0) * 10) / 10,
    lastWeirdInput: state.lastWeirdInput,
    buttonWords: Object.values(state.buttonWords),
    publicPrivateMismatches: state.residents.filter((r) => r.publicRecord !== r.privateRecord).length,
  };
}
