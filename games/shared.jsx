import React, { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Trophy } from "lucide-react";
import { useI18n } from "../i18n/index.jsx";

export const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export function useElapsed(running, generation) {
  const [seconds, setSeconds] = useState(0);
  const elapsed = useRef(0);
  useEffect(() => { elapsed.current = 0; setSeconds(0); }, [generation]);
  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const update = () => setSeconds(Math.floor((elapsed.current + Date.now() - start) / 1000));
    update();
    const timer = setInterval(update, 200);
    return () => { clearInterval(timer); elapsed.current += Date.now() - start; };
  }, [running, generation]);
  return seconds;
}

export function useJobs() {
  const timers = useRef(new Set());
  const clear = useCallback(() => { timers.current.forEach(clearTimeout); timers.current.clear(); }, []);
  const later = useCallback((callback, delay) => {
    const timer = setTimeout(() => { timers.current.delete(timer); callback(); }, delay);
    timers.current.add(timer);
    return timer;
  }, []);
  useEffect(() => clear, [clear]);
  return { clear, later };
}

export function GameImage({ piece, alt, ...props }) {
  const { t } = useI18n();
  const primary = piece.thumbnail || piece.image;
  const [failed, setFailed] = useState(false), [source, setSource] = useState(primary);
  useEffect(() => { setSource(primary); setFailed(false); }, [primary]);
  if (failed || !source) return <span className="game-image-fallback" role="img" aria-label={alt || t("image.unavailable")}>{t("image.unavailable")}</span>;
  return <img src={source} alt={alt} draggable="false" onError={() => {
    if (piece.image && source !== piece.image) setSource(piece.image);
    else setFailed(true);
  }} {...props} />;
}

export function Difficulty({ kind, counts, available, onChoose }) {
  const { t } = useI18n();
  return <div className="game-setup">
    <p className="eyebrow">{t("games.chooseDifficulty")}</p>
    <h3>{t(kind === "mem" ? "mem.selectDifficulty" : "mp.heading")}</h3>
    <p>{t(`${kind}.intro`)}</p>
    <div className="game-choice-list">
      {["facil", "medio", "dificil"].map((level, i) => <button key={level} className="game-choice" disabled={available < counts[i]} onClick={() => onChoose(level)}>
        <strong>{t(`diff.${level}`)}</strong>
        <span>{t(kind === "mem" ? "games.pairs" : "games.perRound", { n: counts[i] })}</span>
      </button>)}
    </div>
    {available < counts[0] && <p role="status">{t("games.notEnough")}</p>}
  </div>;
}

export function Stats({ children, onRestart }) {
  const { t } = useI18n();
  return <div className="game-stats">
    <dl>{children}</dl>
    {onRestart && <button className="button outline" onClick={onRestart}><RotateCcw size={16} />{t("game.restart")}</button>}
  </div>;
}

export function Stat({ label, value, name }) {
  return <div><dt>{label}</dt><dd data-stat={name}>{value}</dd></div>;
}

export function Result({ title, text, score, seconds, moves, onAgain, onChange, changeLabel }) {
  const { t } = useI18n();
  return <div className="game-result" role="status">
    <Trophy size={36} strokeWidth={1.3} aria-hidden="true" />
    <h3>{title}</h3><p>{text}</p>
    <dl className="game-result-stats">
      <Stat label={t("game.finalScore")} value={score} name="final-score" />
      {seconds !== undefined && <Stat label={t("game.totalTime")} value={formatTime(seconds)} />}
      {moves !== undefined && <Stat label={t("game.moves")} value={moves} />}
    </dl>
    <div className="game-actions">
      <button className="button terracotta" onClick={onAgain}>{t("game.playAgain")}</button>
      <button className="button outline" onClick={onChange}>{changeLabel || t("game.changeDifficulty")}</button>
    </div>
  </div>;
}
