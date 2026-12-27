export function createHistory(initial) {
  const states = [initial];
  let position = 0;
  return {
    canUndo: () => position > 0,
    canRedo: () => position < states.length - 1,
    record(state) {
      if (state === states[position]) return;
      states.splice(position + 1, Infinity, state);
      position++;
    },
    undo: () => states[position > 0 ? --position : position],
    redo: () => states[position < states.length - 1 ? ++position : position],
  };
}
