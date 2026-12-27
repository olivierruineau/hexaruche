const KEY = 'hexaruche';

export function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

// Le stockage peut être plein ou interdit : le jeu reste jouable sans lui.
export function store(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* progression non conservée */ }
}
