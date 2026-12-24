export const ASK_PREFILL_EVENT = "ask:prefill";
export const ASK_FOCUS_EVENT = "ask:focus";

export type AskPrefillDetail = {
  prompt: string;
  send: boolean;
};

export function requestAsk(prompt: string, send = true) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent<AskPrefillDetail>(ASK_PREFILL_EVENT, {
      detail: { prompt, send },
    }),
  );
}

export function focusAskInput() {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new Event(ASK_FOCUS_EVENT));
}

type BootState = {
  playing: boolean;
  revealed: boolean;
  listeners: Set<() => void>;
};

export const bootState: BootState = {
  playing: false,
  revealed: false,
  listeners: new Set(),
};

export function revealBoot() {
  if (bootState.revealed) return;

  bootState.revealed = true;
  bootState.listeners.forEach((listener) => listener());
  bootState.listeners.clear();
}

export function onBootReveal(callback: () => void) {
  if (!bootState.playing || bootState.revealed) {
    callback();
    return () => {};
  }

  bootState.listeners.add(callback);

  return () => {
    bootState.listeners.delete(callback);
  };
}
