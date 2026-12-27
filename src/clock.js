export function createClock(initial = 0, now = () => Date.now()) {
  let total = initial;
  let since = null;
  return {
    start() { since ??= now(); },
    pause() {
      if (since === null) return;
      total += now() - since;
      since = null;
    },
    elapsed: () => total + (since === null ? 0 : now() - since),
  };
}

export function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

export const formatHints = (count) => (count === 0 ? 'sans indice' : `${count} indice${count > 1 ? 's' : ''}`);

// Moins d'indices l'emporte, puis le temps.
export const isBetter = (result, best) =>
  !best || result.hints < best.hints || (result.hints === best.hints && result.time < best.time);
