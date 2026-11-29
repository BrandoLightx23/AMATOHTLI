import React, { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/index.jsx";
import { BOARD_SIZE, areNeighbors, createBoard, findMatches, imagePieces, resolveBoard, shuffle, swapCells } from "./engine.js";
import { GameImage, Result, Stat, Stats, useElapsed, useJobs } from "./shared.jsx";

export default function MuseoMatch({ pieces }) {
  const { t } = useI18n();
  const [mode, setMode] = useState(null), [types, setTypes] = useState([]), [board, setBoard] = useState([]), [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0), [moves, setMoves] = useState(25), [processing, setProcessing] = useState(false), [finished, setFinished] = useState(false), [generation, setGeneration] = useState(0), [message, setMessage] = useState("");
  const { clear, later } = useJobs();
  const busy = useRef(false), boardRef = useRef(null);
  const seconds = useElapsed(mode === "timed" && !finished, generation);
  const remaining = Math.max(0, 60 - seconds);
  useEffect(() => {
    if (mode === "timed" && remaining === 0 && !finished) {
      clear(); busy.current = false; setProcessing(false); setFinished(true);
    }
  }, [remaining, mode, finished, clear]);
  const start = (value) => {
    clear(); busy.current = false;
    setMode(value); setTypes(shuffle(imagePieces(pieces)).slice(0, 6)); setBoard(createBoard());
    setScore(0); setMoves(25); setSelected(null); setProcessing(false); setFinished(false); setMessage(""); setGeneration((n) => n + 1);
  };
  const choose = (index) => {
    if (busy.current || finished || board[index] == null) return;
    if (selected === index) { setSelected(null); return; }
    if (selected === null || !areNeighbors(selected, index)) { setSelected(index); return; }
    const original = board, swapped = swapCells(board, selected, index);
    setSelected(null); busy.current = true; setProcessing(true); setBoard(swapped);
    if (!findMatches(swapped).length) {
      setMessage("games.invalidSwap");
      later(() => { setBoard(original); busy.current = false; setProcessing(false); }, 350);
      return;
    }
    const result = resolveBoard(swapped);
    setScore((n) => n + result.removed * 20);
    const nextMoves = mode === "moves" ? moves - 1 : moves;
    setMoves(nextMoves);
    setMessage(result.reshuffled ? "games.reshuffled" : "games.combo");
    let frame = 0;
    const advance = () => {
      if (frame < result.frames.length) { setBoard(result.frames[frame++]); later(advance, 140); }
      else { setBoard(result.board); busy.current = false; setProcessing(false); if (mode === "moves" && nextMoves === 0) setFinished(true); }
    };
    later(advance, 120);
  };
  const moveFocus = (event, index) => {
    const changes = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -BOARD_SIZE, ArrowDown: BOARD_SIZE };
    if (!(event.key in changes)) return;
    event.preventDefault();
    const next = index + changes[event.key];
    if (next < 0 || next >= board.length || ((event.key === "ArrowLeft" || event.key === "ArrowRight") && Math.floor(next / BOARD_SIZE) !== Math.floor(index / BOARD_SIZE))) return;
    const buttons = boardRef.current.querySelectorAll("button");
    buttons.forEach((button, n) => { button.tabIndex = n === next ? 0 : -1; });
    buttons[next]?.focus();
  };
  if (!mode) return <div className="game-setup">
    <p className="eyebrow">{t("games.chooseMode")}</p><h3>{t("mm.selectMode")}</h3><p>{t("mm.intro")}</p>
    <div className="game-choice-list">
      {[["timed", "mm.modeTimed", "games.sixtySeconds"], ["moves", "mm.modeMoves", "games.twentyFiveMoves"], ["infinite", "mm.modeInfinite", "games.noLimit"]].map(([value, title, detail]) =>
        <button key={value} className="game-choice" disabled={imagePieces(pieces).length < 6} onClick={() => start(value)}><strong>{t(title)}</strong><span>{t(detail)}</span></button>)}
    </div>
  </div>;
  return <>
    <Stats onRestart={() => start(mode)}>
      <Stat label={t("mm.mode")} value={t(mode === "timed" ? "mm.modeTimed" : mode === "moves" ? "mm.modeMoves" : "mm.modeInfinite")} />
      {mode === "timed" && <Stat label={t("games.remaining")} value={`${remaining} s`} name="remaining" />}
      {mode === "moves" && <Stat label={t("game.moves")} value={moves} name="moves" />}
      <Stat label={t("games.score")} value={score} name="score" />
    </Stats>
    {finished ? <Result title={t("mm.over")} text={t("mm.overText")} score={score} onAgain={() => start(mode)} onChange={() => { clear(); setMode(null); }} changeLabel={t("mm.changeMode")} /> : <>
      <p className="game-instructions">{t("games.museumHelp")}</p>
      <div className="museum-board" ref={boardRef} role="group" aria-label={t("mm.title")} aria-busy={processing}>
        {board.map((type, index) => <button key={index} className={`museum-tile ${selected === index ? "selected" : ""} ${type === null ? "cleared" : ""}`} data-cell={index} data-type={type}
          tabIndex={index === 0 ? 0 : -1} aria-label={t("games.tile", { r: Math.floor(index / BOARD_SIZE) + 1, c: index % BOARD_SIZE + 1, title: type === null ? t("games.emptyTile") : types[type]?.title })}
          aria-pressed={selected === index} aria-disabled={processing} onKeyDown={(event) => moveFocus(event, index)} onClick={() => choose(index)}>
          {type !== null && <GameImage piece={types[type]} alt="" />}
        </button>)}
      </div>
      <p className="game-feedback" role="status">{message ? t(message) : t("games.museumKeyboard")}</p>
      {mode === "infinite" && <div className="game-actions"><button className="button outline" onClick={() => { clear(); busy.current = false; setProcessing(false); setFinished(true); }}>{t("games.finishPractice")}</button></div>}
    </>}
  </>;
}
