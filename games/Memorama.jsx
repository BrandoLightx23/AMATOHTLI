import React, { useState } from "react";
import { Check, Plus } from "lucide-react";
import { useI18n } from "../i18n/index.jsx";
import { imagePieces, memoryDeck } from "./engine.js";
import { Difficulty, GameImage, Result, Stat, Stats, formatTime, useElapsed, useJobs } from "./shared.jsx";

const pairs = { facil: 6, medio: 10, dificil: 15 };

export default function Memorama({ pieces }) {
  const { t } = useI18n();
  const [level, setLevel] = useState(null), [cards, setCards] = useState([]);
  const [selected, setSelected] = useState([]), [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0), [score, setScore] = useState(0), [generation, setGeneration] = useState(0);
  const { clear, later } = useJobs();
  const won = cards.length > 0 && matched.length * 2 === cards.length;
  const seconds = useElapsed(!!level && !won, generation);
  const start = (difficulty) => {
    clear(); setLevel(difficulty); setCards(memoryDeck(pieces, pairs[difficulty]));
    setSelected([]); setMatched([]); setMoves(0); setScore(0); setGeneration((n) => n + 1);
  };
  const flip = (index) => {
    const card = cards[index];
    if (won || selected.length === 2 || selected.includes(index) || matched.includes(card.piece.id)) return;
    const next = [...selected, index];
    setSelected(next);
    if (next.length < 2) return;
    setMoves((n) => n + 1);
    if (cards[next[0]].piece.id === card.piece.id) {
      const completed = matched.length + 1 === cards.length / 2;
      setMatched((ids) => [...ids, card.piece.id]);
      setScore((n) => n + 150 + (completed ? 200 + Math.max(0, 1000 - seconds * 5) : 0));
      setSelected([]);
    } else {
      later(() => { setSelected([]); setScore((n) => Math.max(0, n - 20)); }, 1000);
    }
  };
  if (!level) return <Difficulty kind="mem" counts={[6, 10, 15]} available={imagePieces(pieces).length} onChoose={start} />;
  return <>
    <Stats onRestart={() => start(level)}>
      <Stat label={t("mem.difficulty")} value={t(`diff.${level}`)} />
      <Stat label={t("games.time")} value={formatTime(seconds)} name="time" />
      <Stat label={t("game.moves")} value={moves} name="moves" />
      <Stat label={t("games.score")} value={score} name="score" />
      <Stat label={t("games.matched")} value={`${matched.length} / ${cards.length / 2}`} name="matched" />
    </Stats>
    {won ? <Result title={t("mem.winTitle")} text={t("mem.winText")} score={score} seconds={seconds} moves={moves} onAgain={() => start(level)} onChange={() => setLevel(null)} /> : <>
      <p className="game-instructions">{t("games.memoryHelp")}</p>
      <div className={`memory-board level-${level}`} aria-label={t("mem.title")}>
        {cards.map((card, index) => {
          const done = matched.includes(card.piece.id), revealed = done || selected.includes(index);
          return <button key={card.key} className={`memory-card ${revealed ? "revealed" : ""} ${done ? "matched" : ""}`} data-card-index={index} data-piece-id={card.piece.id}
            aria-label={revealed ? t("games.revealedCard", { n: index + 1, title: card.piece.title }) : t("games.hiddenCard", { n: index + 1 })}
            aria-pressed={revealed} disabled={done || selected.includes(index) || selected.length === 2} onClick={() => flip(index)}>
            {revealed ? <><GameImage piece={card.piece} alt="" /><span>{card.piece.title}</span>{done && <Check className="memory-check" size={20} aria-hidden="true" />}</> : <><span className="memory-back" aria-hidden="true"><Plus size={32} strokeWidth={1} /></span><span className="memory-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span></>}
          </button>;
        })}
      </div>
      <p className="game-feedback" role="status">{selected.length === 2 ? t("games.memoryMiss") : t("games.memoryProgress", { n: matched.length, total: cards.length / 2 })}</p>
    </>}
  </>;
}
