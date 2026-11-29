import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Brain, Check, Grid3X3, MapPin, Puzzle, Shapes } from "lucide-react";
import { useI18n } from "../i18n/index.jsx";
import { imagePieces, known, namedPieces } from "./engine.js";
import { GameImage } from "./shared.jsx";
import Memorama from "./Memorama.jsx";
import MatchPiece from "./MatchPiece.jsx";
import MuseoMatch from "./MuseoMatch.jsx";
import Quiz from "./Quiz.jsx";
import "./games.css";

const games = [
  { id: "memorama", key: "memorama", title: "mem.title", icon: Brain, meta: "games.memoryMeta" },
  { id: "match_piece", key: "match", title: "mp.title", icon: Puzzle, meta: "games.matchMeta" },
  { id: "museo_match", key: "museo", title: "mm.title", icon: Grid3X3, meta: "games.museumMeta" },
  { id: "guess_culture", key: "guess", title: "hub.guess.title", icon: Shapes, meta: "games.quizMeta" },
  { id: "where_from", key: "where", title: "hub.where.title", icon: MapPin, meta: "games.quizMeta" },
];

export default function GameHub({ pieces, status }) {
  const { t, lang } = useI18n();
  const [active, setActive] = useState(null);
  const heading = useRef(null), previous = useRef(null);
  const pool = useMemo(() => imagePieces(pieces), [pieces]);
  const canPlay = (id) => {
    if (status !== "ready") return false;
    if (id === "match_piece") return namedPieces(pool).length >= 4;
    if (id === "guess_culture" || id === "where_from") {
      const field = id === "guess_culture" ? "culture" : "country";
      return new Set(pool.filter((p) => known(p[field])).map((p) => p[field])).size >= 4;
    }
    return pool.length >= 6;
  };
  useEffect(() => {
    if (previous.current !== active) { heading.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: "instant" }); previous.current = active; }
  }, [active]);
  const current = games.find((game) => game.id === active);
  const representative = useMemo(() => {
    const withCulture = pool.filter((p) => known(p.culture));
    const seen = new Set();
    return withCulture.filter((p) => { if (seen.has(p.culture)) return false; seen.add(p.culture); return true; }).slice(0, 5);
  }, [pool]);
  if (current) return <div className="games-app wrap" data-active-game={active}>
    <div className="game-heading">
      <button className="game-back" onClick={() => setActive(null)}><ArrowLeft size={17} />{t("game.back")}</button>
      <div><p className="eyebrow">{t("games.eyebrow")}</p><h2 id="games-title" tabIndex={-1} ref={heading}>{t(current.title)}</h2></div>
    </div>
    {status === "ready" && <div key={lang} className="game-content">
      {active === "memorama" ? <Memorama pieces={pool} /> : active === "match_piece" ? <MatchPiece pieces={pool} /> : active === "museo_match" ? <MuseoMatch pieces={pool} /> :
        <Quiz pieces={pool} field={active === "guess_culture" ? "culture" : "country"} onBack={() => setActive(null)} />}
    </div>}
    {status !== "ready" && <p className="game-instructions">{t(status === "loading" ? "col.loading" : "col.loadError")}</p>}
  </div>;
  return <div className="games-app wrap" data-active-game="hub">
    <div className="games-hub-heading">
      <div><p className="eyebrow">{t("games.eyebrow")}</p><h2 id="games-title" tabIndex={-1} ref={heading}>{t("games.h2a")} <em>{t("games.h2b")}</em></h2></div>
      <p>{t("games.lead")}</p>
    </div>
    <div className="games-hub-note"><Check size={16} aria-hidden="true" /><span>{status === "ready" ? t("games.catalogCount", { n: pool.length }) : t(status === "loading" ? "col.loading" : "col.loadError")}</span></div>
    <div className="games-menu">
      {games.map((game, index) => {
        const Icon = game.icon, piece = representative[index] || pool[index];
        return <article className="game-menu-card" key={game.id}>
          <div className="game-menu-art" aria-hidden="true">{piece ? <GameImage piece={piece} alt="" loading="lazy" /> : <Icon size={56} strokeWidth={1} />}<span><Icon size={19} strokeWidth={1.5} /></span></div>
          <div className="game-menu-copy"><p className="game-menu-meta">{t(game.meta)}</p><h3>{t(`hub.${game.key}.title`)}</h3><p>{t(`hub.${game.key}.desc`)}</p>
            <button className="button outline" data-game={game.id} disabled={!canPlay(game.id)} onClick={() => setActive(game.id)}>{t(`hub.${game.key}.btn`)}<ArrowUpRight size={17} /></button>
          </div>
        </article>;
      })}
    </div>
    {status === "ready" && pool.length < 6 && <p className="game-feedback" role="status">{t("games.notEnough")}</p>}
  </div>;
}
