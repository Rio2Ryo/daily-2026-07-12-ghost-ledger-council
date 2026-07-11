#!/usr/bin/env node
/* global process, console */
const args = Object.fromEntries(process.argv.slice(2).map((part) => {
  const [key, ...rest] = part.replace(/^--/, '').split('=');
  return [key, rest.join('=') || 'true'];
}));
const seed = Number(args.seed || 712);
const loopCount = Number(args.loop || 1);
const weird = String(args.weird || 'CLI朝刊 <ghost> 𓂀');
const clean = weird.replace(/[<>]/g, (c) => c === '<' ? '‹' : '›').slice(0, 90);
const names = ['鍵守ミオ', '湯気のサナ', '郵便箱オト', '椅子係ネム', '観葉植物リク'];
const rooms = ['台所', '玄関', '浴室', '書庫', 'ベランダ'];
let state = {
  seed,
  loop: 0,
  lastWeirdInput: '',
  residents: names.map((name, i) => ({ id: `resident-${i}`, name, room: rooms[i], tension: 30 + ((seed + i * 17) % 49), scar: '' })),
  logs: ['幽霊住人会議が始まった。'],
};
for (let i = 0; i < loopCount; i += 1) {
  const worst = [...state.residents].sort((a, b) => b.tension - a.tension)[0];
  state.logs.push(`audit: ${worst.room}/${worst.name} tension=${worst.tension}`);
  worst.scar = clean;
  worst.name = `${worst.name.replace(/（.*?）/g, '')}（${clean.slice(0, 6)}）`;
  worst.tension = Math.max(0, worst.tension - 24);
  state.lastWeirdInput = clean;
  state.logs.push(`stitch: ${clean} -> ${worst.room}`);
  state.loop += 1;
  state.residents = state.residents.map((r, idx) => ({ ...r, tension: r.tension + 4 + idx, name: r.scar ? r.name : `${r.name}${state.loop > 1 && idx === state.loop % names.length ? '・二周目' : ''}` }));
}
const summary = {
  seed: state.seed,
  loop: state.loop,
  renamed: state.residents.filter((r) => r.name.includes('（')).length,
  totalTension: state.residents.reduce((sum, r) => sum + r.tension, 0),
  lastWeirdInput: state.lastWeirdInput,
  buttonWords: state.lastWeirdInput ? ['前周の痕跡を監査', '名前が変わった住人を問い詰める', '変な入力を傷に縫う'] : ['公開台帳を監査'],
  logs: state.logs,
};
console.log(JSON.stringify(summary, null, 2));
