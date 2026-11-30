export function createHistory(store) {
  let past = [];
  let future = [];
  let isTimeTraveling = false;
  let lastState = store.getState();

  let batching = false;

  let batchStart = null;
  let batchChanged = false;

  store.subscribe((state) => {
    if (isTimeTraveling) return;
    if (batching) {
      batchChanged = true;
    } else {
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
      batching = true;
      batchStart = lastState;
      batchChanged = false;
    },
    endBatch() {
      batching = false;
      if (batchChanged) {
        past.push(batchStart);
        future = [];
      }
    },
  };
}
