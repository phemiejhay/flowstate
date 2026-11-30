export function createHistory(store) {
  let past = [];
  let future = [];
  let isTimeTraveling = false;
  let lastState = store.getState();

  let batching = false;

  store.subscribe((state) => {
    if (isTimeTraveling) return;
    if (!batching) {
      past.push(lastState);
      future = [];
    }
    lastState = state;
  });

  function travel(state) {
    isTimeTraveling = true;
    store.setState(state);
    isTimeTraveling = false;
    lastState = state;
  }

  return {
    undo() {
      if (past.length === 0) return;
      future.push(store.getState());
      travel(past.pop());
    },
    redo() {
      if (future.length === 0) return;
      past.push(store.getState());
      travel(future.pop());
    },
    beginBatch() {
      past.push(lastState);
      future = [];
      batching = true;
    },
    endBatch() {
      batching = false;
    },
  };
}
