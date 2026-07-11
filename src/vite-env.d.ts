/// <reference types="vite/client" />
/// <reference types="vitest" />

interface Window {
  __GHOST_LEDGER__?: import('./lib/council').GhostLedgerDebug;
}
