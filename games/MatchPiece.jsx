import React, { useState } from "react";
import { Check } from "lucide-react";
import { useI18n } from "../i18n/index.jsx";
import { namedPieces, shuffle } from "./engine.js";
import { Difficulty, GameImage, Result, Stat, Stats, formatTime, useElapsed, useJobs } from "./shared.jsx";

const counts = { facil: 4, medio: 6, dificil: 8 };
const TOTAL_ROUNDS = 3;

export default function MatchPiece({ pieces }) {
  const { t } = useI18n();
  const [level, setLevel] = useState(null), [round, setRound] = useState(1), [objects, setObjects] = useState([]), [names, setNames] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null), [selectedName, setSelectedName] = useState(null);
  const [matched, setMatched] = useState([]), [score, setScore] = useState(0), [wrong, setWrong] = useState(false), [finished, setFinished] = useState(false), [generation, setGeneration] = useState(0);
  const { clear, later } = useJobs();
  const roundDone = objects.length > 0 && matched.length === objects.length;
  const seconds = useElapsed(!!level && !roundDone && !finished, generation);
  const startRound = (n, difficulty) => {
    clear();
    const selected = shuffle(namedPieces(pieces)).slice(0, counts[difficulty]);
    setObjects(selected); setNames(shuffle(selected)); setRound(n); setMatched([]);
    setSelectedImage(null); setSelectedName(null); setWrong(false);
  };
  const start = (difficulty) => {
    setLevel(difficulty); setScore(0); setFinished(false); setGeneration((n) => n + 1); startRound(1, difficulty);
  };
  const match = (imageId, nameId) => {
    if (!imageId || !nameId) return;
    if (imageId === nameId) {
      setMatched((ids) => [...ids, imageId]); setScore((n) => n + 100);
      setSelectedImage(null); setSelectedName(null);
    } else {
      setWrong(true); setScore((n) => Math.max(0, n - 25));
      later(() => { setWrong(false); setSelectedImage(null); setSelectedName(null); }, 800);
    }
  };
  if (!level) return <Difficulty kind="mp" counts={[4, 6, 8]} available={namedPieces(pieces).length} onChoose={start} />;
  return <>
    <Stats onRestart={() => start(level)}>
      <Stat label={t("mp.round")} value={`${round} / ${TOTAL_ROUNDS}`} name="round" />
      <Stat label={t("mem.difficulty")} value={t(`diff.${level}`)} />
      <Stat label={t("games.time")} value={formatTime(seconds)} name="time" />
      <Stat label={t("games.score")} value={score} name="score" />
    </Stats>
    {finished ? <Result title={t("mp.excellent")} text={t("mp.excellentText")} score={score} seconds={seconds} onAgain={() => start(level)} onChange={() => setLevel(null)} /> : roundDone ?
      <div className="game-result" role="status"><Check size={36} /><h3>{t("mp.roundDone", { round })}</h3><p>{t("mp.roundDoneText")}</p>
        <button className="button terracotta" onClick={() => round === TOTAL_ROUNDS ? setFinished(true) : startRound(round + 1, level)}>{t(round === TOTAL_ROUNDS ? "mp.viewResults" : "mp.nextRound")}</button>
      </div> : <>
        <p className="game-instructions">{t("games.matchHelp")}</p>
        <div className="matching-board">
          <div className="matching-column"><h3>{t("mp.imageColumn")}</h3>
            {objects.map((piece, index) => {
              const done = matched.includes(piece.id), selected = selectedImage === piece.id;
              return <button key={piece.id} className={`matching-image ${done ? "matched" : ""} ${selected ? "selected" : ""} ${wrong && selected ? "incorrect" : ""}`}
                data-image-id={piece.id} aria-label={t("games.matchImage", { n: index + 1 })} aria-pressed={selected} disabled={done || wrong}
                onClick={() => { setSelectedImage(piece.id); match(piece.id, selectedName); }}>
                <GameImage piece={piece} alt="" /><span className="matching-letter">{String.fromCharCode(65 + index)}</span>{done && <Check size={20} className="matching-check" />}
              </button>;
            })}
          </div>
          <div className="matching-column"><h3>{t("mp.namesColumn")}</h3>
            {names.map((piece) => {
              const done = matched.includes(piece.id), selected = selectedName === piece.id;
              return <button key={piece.id} className={`matching-name ${done ? "matched" : ""} ${selected ? "selected" : ""} ${wrong && selected ? "incorrect" : ""}`}
                data-name-id={piece.id} aria-pressed={selected} disabled={done || wrong} onClick={() => { setSelectedName(piece.id); match(selectedImage, piece.id); }}>
                <span>{piece.title}<small>{piece.culture}</small></span>{done && <Check size={20} />}
              </button>;
            })}
          </div>
        </div>
        <p className={`game-feedback ${wrong ? "incorrect" : ""}`} role="status">{wrong ? t("games.matchMiss") : t("games.memoryProgress", { n: matched.length, total: objects.length })}</p>
      </>}
  </>;
}
