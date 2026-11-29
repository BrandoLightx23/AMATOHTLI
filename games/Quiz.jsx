import React, { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { useI18n } from "../i18n/index.jsx";
import { quizRounds } from "./engine.js";
import { GameImage, Result, Stat, Stats } from "./shared.jsx";

export default function Quiz({ pieces, field, onBack }) {
  const { t } = useI18n();
  const [rounds, setRounds] = useState([]), [index, setIndex] = useState(0), [answer, setAnswer] = useState(null), [score, setScore] = useState(0), [finished, setFinished] = useState(false);
  const type = field === "culture" ? "guess" : "where";
  const canPlay = useMemo(() => quizRounds(pieces, field).length > 0, [pieces, field]);
  const localized = (value) => field === "country" ? t(`country.${value}`) === `country.${value}` ? value : t(`country.${value}`) : value;
  const start = () => {
    setRounds(quizRounds(pieces, field)); setIndex(0); setAnswer(null); setScore(0); setFinished(false);
  };
  if (!rounds.length) return <div className="game-setup">
    <p className="eyebrow">{t("games.quizFormat")}</p><h3>{t(`hub.${type}.title`)}</h3><p>{t(`hub.${type}.desc`)}</p>
    <button className="button terracotta" disabled={!canPlay} onClick={start}>{t("game.play")}</button>
    {!canPlay && <p role="status">{t(`game.${type}.noData`)}</p>}
  </div>;
  const current = rounds[index];
  return <>
    <Stats onRestart={start}><Stat label={t("mp.round")} value={`${index + 1} / ${rounds.length}`} name="round" /><Stat label={t("games.hits")} value={score} name="score" /></Stats>
    {finished ? <Result title={t("game.finished")} text={t("game.score", { score, total: rounds.length })} score={`${score} / ${rounds.length}`} onAgain={start} onChange={onBack} changeLabel={t("game.back")} /> :
      <div className="quiz-layout" data-piece-id={current.piece.id}>
        <div className="quiz-image"><GameImage piece={current.piece} alt={answer !== null ? current.piece.title : t("games.quizImage", { n: index + 1 })} /></div>
        <div className="quiz-question">
          <p className="eyebrow">{t("game.round", { n: index + 1, total: rounds.length })}</p>
          <h3>{t(`game.${type}.question`)}</h3>
          <div className="quiz-options">
            {current.options.map((value, n) => {
              const correct = answer !== null && value === current.answer, incorrect = answer === value && value !== current.answer;
              return <button key={value} className={`quiz-option ${correct ? "correct" : ""} ${incorrect ? "incorrect" : ""}`} data-answer={value} disabled={answer !== null}
                onClick={() => { if (answer !== null) return; setAnswer(value); if (value === current.answer) setScore((n) => n + 1); }}>
                <span className="quiz-option-index" aria-hidden="true">{String.fromCharCode(65 + n)}</span>{localized(value)}{correct ? <Check size={18} /> : incorrect ? <X size={18} /> : null}
              </button>;
            })}
          </div>
          {answer !== null && <div className="quiz-feedback">
            <p className={`game-feedback ${answer === current.answer ? "correct" : "incorrect"}`} role="status">{t(answer === current.answer ? "game.correct" : "game.wrong", { value: localized(current.answer) })}</p>
            <p className="quiz-piece-title">{current.piece.title}</p><p>{current.piece.place} · {current.piece.date}</p>
            <button className="button terracotta" onClick={() => {
              if (index + 1 === rounds.length) setFinished(true);
              else { setIndex((n) => n + 1); setAnswer(null); }
            }}>{t(index + 1 === rounds.length ? "game.seeResult" : "game.next")}</button>
          </div>}
        </div>
      </div>}
  </>;
}
