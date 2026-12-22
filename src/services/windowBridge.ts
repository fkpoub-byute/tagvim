/**
 * Cross-window event bridge (main app <-> independent desktop widget).
 * Uses BroadcastChannel in browser previews and cleanly detects Tauri 2 when packaged natively.
 */

export type BridgeMessageType =
  | 'SYNC_STATE'
  | 'OPEN_QUICK_ADD'
  | 'OPEN_MAIN_APP'
  | 'OPEN_DATE_DETAIL'
  | 'TOGGLE_WIDGET';

export interface BridgeMessage {
  type: BridgeMessageType;
  payload?: unknown;
  source: 'main' | 'widget';
  timestamp: number;
}

const CHANNEL_NAME = 'rooz_window_bridge_v1';

export function isTauriEnvironment(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function getWindowRole(): 'main' | 'widget' {
  if (typeof window === 'undefined') return 'main';
  const params = new URLSearchParams(window.location.search);
  return params.get('window') === 'widget' ? 'widget' : 'main';
}

let sharedChannel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!sharedChannel) {
    sharedChannel = new BroadcastChannel(CHANNEL_NAME);
  }
  return sharedChannel;
}

export function publishBridgeMessage(
  type: BridgeMessageType,
  payload?: unknown
): void {
  const ch = getChannel();
  if (!ch) return;
  const msg: BridgeMessage = {
    type,
    payload,
    source: getWindowRole(),
    timestamp: Date.now(),
  };
  ch.postMessage(msg);
}

export function subscribeBridgeMessages(
  handler: (msg: BridgeMessage) => void
): () => void {
  const ch = getChannel();
  if (!ch) return () => {};
  const listener = (ev: MessageEvent<BridgeMessage>) => {
    if (!ev.data || ev.data.source === getWindowRole()) return;
    handler(ev.data);
  };
  ch.addEventListener('message', listener);
  return () => ch.removeEventListener('message', listener);
}

/**
 * Returns the standalone widget URL (`?window=widget`) for testing multi-window sync
 * via a separate tab or native Tauri 2 webview window.
 */
export function getStandaloneWidgetUrl(): string {
  if (typeof window === 'undefined') return '?window=widget';
  return `${window.location.origin}${window.location.pathname}?window=widget`;
}
