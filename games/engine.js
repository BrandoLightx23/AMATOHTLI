// Mecánicas del frontend aportado, separadas de React para verificar las partidas.
export function shuffle(values, random = Math.random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function imagePieces(pieces) {
  const ids = new Set(), images = new Set();
  return pieces.filter((p) => {
    const image = p.thumbnail || p.image;
    if (!p.id || !image || ids.has(p.id) || images.has(image)) return false;
    ids.add(p.id); images.add(image);
    return true;
  });
}

export const known = (value) => !!value && !/^(desconocid[ao],?|unknown(?: culture| country)?|n\/a|no registrado)$/i.test(value.trim());

export function namedPieces(pieces) {
  const titles = new Set();
  return imagePieces(pieces).filter((p) => {
    const title = p.title?.trim().toLocaleLowerCase();
    if (!title || titles.has(title)) return false;
    titles.add(title);
    return true;
  });
}

export function memoryDeck(pieces, pairs, random = Math.random) {
  const pool = imagePieces(pieces);
  if (pool.length < pairs) return [];
  return shuffle(shuffle(pool, random).slice(0, pairs).flatMap((piece) => [
    { key: `${piece.id}-a`, piece }, { key: `${piece.id}-b`, piece },
  ]), random);
}

export function quizRounds(pieces, field, count = 10, random = Math.random) {
  const pool = imagePieces(pieces).filter((p) => known(p[field]));
  const labels = [...new Set(pool.map((p) => p[field]))];
  if (labels.length < 4) return [];
  return shuffle(pool, random).slice(0, count).map((piece) => ({
    piece,
    answer: piece[field],
    options: shuffle([piece[field], ...shuffle(labels.filter((label) => label !== piece[field]), random).slice(0, 3)], random),
  }));
}

export const BOARD_SIZE = 8;
export const areNeighbors = (a, b, size = BOARD_SIZE) =>
  Math.abs(Math.floor(a / size) - Math.floor(b / size)) + Math.abs(a % size - b % size) === 1;

export function swapCells(board, a, b) {
  const next = [...board];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function findMatches(board, size = BOARD_SIZE) {
  const matches = new Set();
  for (let axis = 0; axis < 2; axis++) for (let line = 0; line < size; line++) {
    const at = (position) => axis === 0 ? line * size + position : position * size + line;
    let start = 0;
    for (let end = 1; end <= size; end++) {
      if (end < size && board[at(start)] != null && board[at(start)] === board[at(end)]) continue;
      if (end - start >= 3 && board[at(start)] != null) {
        for (let p = start; p < end; p++) matches.add(at(p));
      }
      start = end;
    }
  }
  return [...matches];
}

export function legalMove(board, size = BOARD_SIZE) {
  for (let a = 0; a < board.length; a++) for (const b of [a + 1, a + size]) {
    if (b >= board.length || !areNeighbors(a, b, size) || board[a] === board[b]) continue;
    if (findMatches(swapCells(board, a, b), size).length) return [a, b];
  }
  return null;
}

export function createBoard(types = 6, size = BOARD_SIZE, random = Math.random) {
  if (types < 3) throw new Error('Museum Match needs at least three tile types');
  for (let attempt = 0; attempt < 50; attempt++) {
    const board = [];
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      const choices = Array.from({ length: types }, (_, i) => i).filter((type) =>
        !(c >= 2 && board[r * size + c - 1] === type && board[r * size + c - 2] === type) &&
        !(r >= 2 && board[(r - 1) * size + c] === type && board[(r - 2) * size + c] === type));
      board.push(choices[Math.floor(random() * choices.length)]);
    }
    if (legalMove(board, size)) return board;
  }
  // Tablero de respaldo jugable, incluso con una fuente aleatoria degenerada.
  const board = Array.from({ length: size * size }, (_, i) => (Math.floor(i / size) * 2 + i % size) % types);
  board[0] = 0; board[1] = 1; board[2] = 0; board[size + 1] = 0;
  return board;
}

export function collapseBoard(board, types = 6, size = BOARD_SIZE, random = Math.random) {
  const next = Array(board.length);
  for (let c = 0; c < size; c++) {
    const column = [];
    for (let r = 0; r < size; r++) if (board[r * size + c] != null) column.push(board[r * size + c]);
    const missing = size - column.length;
    for (let r = 0; r < size; r++) next[r * size + c] = r < missing ? Math.floor(random() * types) : column[r - missing];
  }
  return next;
}

export function resolveBoard(board, types = 6, size = BOARD_SIZE, random = Math.random) {
  let current = [...board], removed = 0, reshuffled = false;
  const frames = [];
  for (let cascade = 0; cascade < 32; cascade++) {
    const matches = findMatches(current, size);
    if (!matches.length) break;
    removed += matches.length;
    const cleared = [...current];
    matches.forEach((index) => { cleared[index] = null; });
    frames.push(cleared);
    current = collapseBoard(cleared, types, size, random);
    frames.push(current);
  }
  if (findMatches(current, size).length || !legalMove(current, size)) {
    current = createBoard(types, size, random);
    frames.push(current);
    reshuffled = true;
  }
  return { board: current, frames, removed, reshuffled };
}
