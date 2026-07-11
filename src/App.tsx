import { useEffect, useMemo, useRef, useState } from 'react';
import './styles.css';
import { audit, confront, createCouncil, exportState, replay, stitch, summarize, type CouncilState, type GhostLedgerDebug } from './lib/council';

const carryKey = 'ghost-ledger-council-carry';

function seedFromUrl() {
  const value = new URLSearchParams(location.search).get('seed');
  if (value === null || value.trim() === '') return 712;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 712;
}

function loadCarry(): Partial<CouncilState> | undefined {
  try {
    const raw = localStorage.getItem(carryKey);
    return raw ? JSON.parse(raw) as Partial<CouncilState> : undefined;
  } catch {
    return undefined;
  }
}

function saveCarry(state: CouncilState) {
  try {
    localStorage.setItem(carryKey, JSON.stringify({ loop: state.loop, lastWeirdInput: state.lastWeirdInput, residents: state.residents }));
  } catch {
    // localStorageが使えない環境では、今の画面状態だけで動かす
  }
}

export default function App() {
  const [state, setState] = useState(() => createCouncil(seedFromUrl(), loadCarry()));
  const [input, setInput] = useState('未送信の朝刊 <ghost> 𓂀');
  const stateRef = useRef(state);
  const summary = useMemo(() => summarize(state), [state]);
  stateRef.current = state;

  const commit = (next: CouncilState) => {
    stateRef.current = next;
    setState(next);
    saveCarry(next);
    return next;
  };

  useEffect(() => {
    const api: GhostLedgerDebug = {
      reset: (opts) => commit(createCouncil(opts?.seed ?? seedFromUrl(), opts?.carry ? loadCarry() : undefined)),
      audit: () => commit(audit(stateRef.current)),
      confront: (id) => commit(confront(stateRef.current, id)),
      stitch: (text) => commit(stitch(stateRef.current, text)),
      replay: () => commit(replay(stateRef.current)),
      injectWeird: (text) => commit(stitch(stateRef.current, text)),
      export: () => exportState(stateRef.current),
      summary: () => summarize(stateRef.current),
      getState: () => stateRef.current,
    };
    window.__GHOST_LEDGER__ = api;
    return () => { delete window.__GHOST_LEDGER__; };
  }, []);

  return (
    <main>
      <section className="hero">
        <div>
          <p className="eyebrow">public ledger / private memory mismatch</p>
          <h1>Ghost Ledger Council</h1>
          <p className="lead">家の幽霊住人たちの「公開台帳」と「私的記憶」を監査し、問い詰め、変な入力を物理的な傷として縫い込む朝の会議室。</p>
        </div>
        <aside className="summary" aria-label="summary">
          <span>loop {summary.loop + 1}</span>
          <strong>{summary.publicPrivateMismatches} mismatches</strong>
          <span>total tension {summary.totalTension}</span>
        </aside>
      </section>

      <section className="controls" aria-label="council controls">
        <button onClick={() => commit(audit(state))}>{state.buttonWords.audit}</button>
        <button onClick={() => commit(confront(state))}>{state.buttonWords.confront}</button>
        <label>
          傷にする入力
          <input value={input} onChange={(event) => setInput(event.target.value)} />
        </label>
        <button onClick={() => commit(stitch(state, input))}>{state.buttonWords.stitch}</button>
        <button onClick={() => commit(replay(state))}>{state.buttonWords.replay}</button>
      </section>

      <section className="board" aria-label="resident board">
        {state.residents.map((resident) => (
          <article className="resident" key={resident.id} style={{ transform: `translate(${resident.x / 8}px, ${resident.y / 10}px)` }}>
            <div className="pin" />
            <h2>{resident.name}</h2>
            <p className="room">{resident.room}</p>
            <dl>
              <dt>公開</dt><dd>{resident.publicRecord}</dd>
              <dt>私的</dt><dd>{resident.privateRecord}</dd>
              <dt>信頼/張力</dt><dd>{resident.trust.toFixed(1)} / {resident.tension.toFixed(1)}</dd>
              {resident.scar && <><dt>傷</dt><dd>{resident.scar}</dd></>}
            </dl>
            <button className="tiny" onClick={() => commit(confront(state, resident.id))}>この住人だけ問い詰める</button>
          </article>
        ))}
      </section>

      <section className="logPanel" aria-label="council log">
        <div>
          <h2>会議ログ</h2>
          <p>2周目以降は、前回の傷が名前・ボタン・張力に残る。</p>
        </div>
        <ol>
          {state.logs.map((log) => <li key={log.id}><span>{log.kind}</span>{log.text}</li>)}
        </ol>
      </section>

      <section className="debug">
        <h2>Hermes control surface</h2>
        <code>window.__GHOST_LEDGER__.audit()</code>
        <code>window.__GHOST_LEDGER__.injectWeird('‹img onerror› 𓂀')</code>
        <code>npm run scenario -- --seed=712 --loop=2 --weird="ghost"</code>
        <textarea readOnly value={exportState(state)} aria-label="exported state" />
      </section>
    </main>
  );
}
