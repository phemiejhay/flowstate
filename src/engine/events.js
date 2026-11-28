export function createEmitter() {
  const listeners = {};

  return {
    on(event, fn) {
      (listeners[event] ??= []).push(fn);
      return () => {
        listeners[event] = listeners[event].filter((f) => f !== fn);
      };
    },

    emit(event, payload) {
      (listeners[event] ?? []).forEach((fn) => fn(payload));
    },
  };
}
