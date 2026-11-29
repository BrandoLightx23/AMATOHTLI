import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense, memo } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight, ArrowRight, ArrowDown, Search, X, Menu, SlidersHorizontal, ChevronLeft,
  ChevronRight, Plus, Minus, MapPin, Box, Layers, Move, Check, Info, RotateCcw, Bookmark, ZoomIn, ZoomOut,
  Gamepad2, Compass, Clock3, LibraryBig,
} from "lucide-react";
import "./src-fonts.css";
import "./style.css";
import "./responsive.css";
import "./polish.css";
import { I18nProvider, useI18n, LANGS } from "./i18n/index.jsx";
import { loadCatalog, loadCollections, blockCenturies, catalogPins } from "./catalog.js";

const views = [
  ["inicio", "nav.home"],
  ["coleccion", "nav.collection"],
  ["tiempo", "nav.timeline"],
  ["mapa", "nav.map"],
  ["juegos", "nav.games"],
  ["acerca", "nav.about"],
];
const currentView = () => {
  const hash = window.location.hash.slice(1);
  return views.some(([id]) => id === hash) ? hash : "inicio";
};
const createRelief = () => lazy(() => import("./terrain.jsx"));
const GameHub = lazy(() => import("./games/GameHub.jsx"));
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const imgSrc = (p) => p.image;
const label = (t, prefix, value) => {
  const key = prefix + "." + value;
  const translated = t(key);
  return translated === key ? value : translated;
};
const ALL = "all";

class MapReliefBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
function MapLoading({ onFail }) {
  const { t } = useI18n();
  useEffect(() => {
    const timer = setTimeout(onFail, 12000);
    return () => clearTimeout(timer);
  }, [onFail]);
  return <span className="terrain-loading" role="status">{t("map.loading")}</span>;
}
function Mark({ small = false }) {
  return (
    <svg className={small ? "brand-mark small" : "brand-mark"} viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <path d="M6 35V7h10v18h10V7h10v28H6Z" stroke="currentColor" strokeWidth="3" />
      <path d="M16 7V3h10v14H16M2 25h14m10 0h14M16 35v5m10-5v5" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
// Imagen con respaldo: si el archivo falla, se muestra un aviso en lugar de un icono roto.
function SafeImg({ src, alt, ...rest }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (failed || !src)
    return (
      <span className="img-fallback" role="img" aria-label={alt}>
        {t("image.unavailable")}
      </span>
    );
  return <img src={src} alt={alt} onError={() => setFailed(true)} {...rest} />;
}
// Fuera de App: antes se redefinía en cada render y los botones perdían el foco al guardar.
// Nombre corto de colección para el selector y las tarjetas.
const SHORT_COLLECTIONS = [
  ["rietberg", "Rietberg"],
  ["birmingham", "Birmingham"],
  ["mayan art in the cleveland", "Cleveland · Maya"],
  ["arte maya en el museo de arte de cleveland", "Cleveland · Maya"],
  ["metalwork in the cleveland", "Cleveland · Metalurgia"],
  ["metalurgia precolombina", "Cleveland · Metalurgia"],
  ["los angeles", "LACMA"],
  ["los ángeles", "LACMA"],
  ["metropolitan", "Metropolitan"],
  ["historisches museum bern", "Bern"],
  ["historisches bern", "Bern"],
];
const shortCollectionName = (name) => {
  if (!name) return "";
  const n = String(name).toLowerCase();
  const hit = SHORT_COLLECTIONS.find(([k]) => n.includes(k));
  return hit ? hit[1] : name;
};

const PieceCard = memo(function PieceCard({ p, compact, isSaved, onOpen, onToggle, t }) {
  return (
    <article className={"piece-card " + (compact ? "compact" : "")} data-piece-id={p.id}>
      <button className="piece-image" onClick={() => onOpen(p.id)} tabIndex={-1} aria-hidden="true">
        <SafeImg src={p.thumbnail || imgSrc(p)} alt="" loading="lazy" />
        <span className="image-label">{p.culture}</span>
        {p.collection && <span className="collection-chip">{shortCollectionName(p.collection)}</span>}
        <span className="view-piece"><Plus size={20} /></span>
      </button>
      {!compact && (
        <button
          className={"save " + (isSaved ? "is-saved" : "")}
          onClick={() => onToggle(p.id)}
          aria-pressed={isSaved}
          aria-label={(isSaved ? t("card.unsave") : t("card.save")) + ": " + p.title}
        >
          <Bookmark size={16} fill={isSaved ? "currentColor" : "none"} />
        </button>
      )}
      <button className="piece-copy" onClick={() => onOpen(p.id)} aria-label={t("card.view", { title: p.title })}>
        <span className="piece-meta">{label(t, "country", p.country)} <i /> {p.date}</span>
        <h3>{p.title}</h3>
        <span className="piece-material">{p.materialText} <ArrowUpRight size={15} /></span>
      </button>
    </article>
  );
});

// Visor de examen de imagen a pantalla completa (zoom + arrastre).
function ZoomViewer({ src, alt, onClose, t }) {
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef(null);
  const zoomIn = () => setZoom((z) => Math.min(z + 0.5, 5));
  const zoomOut = () => setZoom((z) => {
    const n = Math.max(z - 0.5, 1);
    if (n === 1) setPos({ x: 0, y: 0 });
    return n;
  });
  const reset = () => { setZoom(1); setPos({ x: 0, y: 0 }); };
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const onWheel = (e) => {
    e.preventDefault();
    setZoom((z) => Math.min(5, Math.max(1, z + (e.deltaY < 0 ? 0.25 : -0.25))));
  };
  const onPointerDown = (e) => {
    drag.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current || zoom === 1) return;
    setPos({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
  };
  const onPointerUp = () => { drag.current = null; };
  return (
    <div className="zoom-overlay" role="dialog" aria-modal="true" aria-label={alt} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="zoom-stage" onWheel={onWheel} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`, cursor: zoom > 1 ? "grab" : "zoom-in" }}
          onClick={() => zoom === 1 && zoomIn()}
        />
      </div>
      <div className="zoom-controls">
        <button onClick={zoomOut} aria-label={t("zoom.out")} disabled={zoom <= 1}><ZoomOut size={18} /></button>
        <span>{Math.round(zoom * 100)}%</span>
        <button onClick={zoomIn} aria-label={t("zoom.in")} disabled={zoom >= 5}><ZoomIn size={18} /></button>
        <button onClick={reset} aria-label={t("zoom.reset")}><RotateCcw size={18} /></button>
        <button onClick={onClose} aria-label={t("zoom.close")}><X size={18} /></button>
      </div>
      <p className="zoom-hint">{t("zoom.hint")}</p>
    </div>
  );
}

function App() {
  const { t, lang, setLang } = useI18n();
  const [L, setCatalog] = useState([]);
  const [collections, setCollections] = useState([]);
  const [collectionId, setCollectionId] = useState(null);
  const [catalogStatus, setCatalogStatus] = useState("loading");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [menu, setMenu] = useState(false),
    [active, setActive] = useState(currentView),
    [query, setQuery] = useState(""),
    [culture, setCulture] = useState(ALL),
    [material, setMaterial] = useState(ALL),
    [region, setRegion] = useState(ALL),
    [selectedId, setSelectedId] = useState(null),
    [saved, setSaved] = useState(() => {
      try {
        const ids = JSON.parse(localStorage.getItem("amatohtli-saved-catalog") || "[]");
        return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
      } catch { return []; }
    }),
    [onlySaved, setOnlySaved] = useState(false),
    [filters, setFilters] = useState(false),
    [langOpen, setLangOpen] = useState(false),
    [zoom, setZoom] = useState(1),
    [period, setPeriod] = useState("all"),
    [mapMode, setMapMode] = useState("2d"),
    [mapReady, setMapReady] = useState(false),
    [mapPieceId, setMapPieceId] = useState(null),
    [mapZoom, setMapZoom] = useState(1),
    [mapError, setMapError] = useState(false),
    [mapAttempt, setMapAttempt] = useState(0),
    [toast, setToast] = useState(""),
    [zoomOpen, setZoomOpen] = useState(false);
  const Relief = useMemo(createRelief, [mapAttempt]);
  const failMap = useCallback(() => { setMapError(true); setMapMode("2d"); }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    let current = true;
    setCatalogStatus("loading");
    setCatalog([]);
    loadCatalog(lang, controller.signal)
      .then((pieces) => {
        if (!current) return;
        setCatalog(pieces);
        setCatalogStatus("ready");
        setSaved((ids) => ids.filter((id) => pieces.some((p) => p.id === id)));
      })
      .catch(() => { if (current) setCatalogStatus("error"); })
      .finally(() => clearTimeout(timeout));
    return () => { current = false; clearTimeout(timeout); controller.abort(); };
  }, [lang, catalogAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    loadCollections(lang, controller.signal)
      .then((cols) => { if (Array.isArray(cols)) setCollections(cols); })
      .catch(() => {});
    return () => controller.abort();
  }, [lang]);

  const byId = useMemo(() => Object.fromEntries(L.map((p) => [p.id, p])), [L]);
  const selected = selectedId ? byId[selectedId] : null;
  const mapPiece = mapPieceId ? byId[mapPieceId] : null;
  const collectionOptions = useMemo(() => {
    if (collections.length) return collections;
    const map = new Map();
    for (const p of L) {
      if (p.coleccionId == null) continue;
      const cur = map.get(p.coleccionId) || { id: p.coleccionId, nombre: p.collection, total: 0 };
      cur.total += 1;
      map.set(p.coleccionId, cur);
    }
    return [...map.values()];
  }, [collections, L]);
  const N = L.length;
  const countryCount = new Set(L.filter((p) => p.country !== "Desconocido").map((p) => p.country)).size;
  const cultureCount = new Set(L.filter((p) => p.culture !== "Desconocida").map((p) => p.culture)).size;

  useEffect(() => { try { localStorage.setItem("amatohtli-saved-catalog", JSON.stringify(saved)); } catch {} }, [saved]);
  const mapRef = useRef(), timeRef = useRef(), modalRef = useRef(), lastFocus = useRef(), langRef = useRef(), toastTimer = useRef();

  useEffect(() => {
    const desktop = matchMedia("(min-width:1024px)");
    const closeDesktop = () => desktop.matches && setMenu(false);
    const onKey = (e) => { if (e.key === "Escape") { setMenu(false); setLangOpen(false); } };
    const onDown = (e) => { if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false); };
    desktop.addEventListener("change", closeDesktop);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      desktop.removeEventListener("change", closeDesktop);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);
  useEffect(() => {
    const onNavigate = () => { setActive(currentView()); setMenu(false); setLangOpen(false); setSelectedId(null); };
    window.addEventListener("hashchange", onNavigate);
    return () => window.removeEventListener("hashchange", onNavigate);
  }, []);
  useEffect(() => {
    const key = views.find(([id]) => id === active)?.[1] || "nav.home";
    document.title = `AMATOHTLI — ${t(key)}`;
  }, [active, t]);
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.getElementById(active)?.focus({ preventScroll: true });
  }, [active]);
  useEffect(() => {
    let ob = new IntersectionObserver(
      (es) => {
        if (es[0].isIntersecting) {
          setMapReady(true);
          if (
            !(navigator.deviceMemory && navigator.deviceMemory <= 4) &&
            !matchMedia("(max-width:1023px)").matches &&
            !matchMedia("(pointer:coarse)").matches &&
            !navigator.connection?.saveData &&
            !matchMedia("(prefers-reduced-motion:reduce)").matches
          ) setMapMode("3d");
          ob.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    if (mapRef.current) ob.observe(mapRef.current);
    return () => ob.disconnect();
  }, []);
  useEffect(() => {
    if (!selected) return;
    lastFocus.current = document.activeElement;
    document.querySelectorAll("header,main,footer").forEach((e) => (e.inert = true));
    document.body.style.overflow = "hidden";
    modalRef.current?.focus();
    const handler = (e) => {
      if (e.key === "Escape") setSelectedId(null);
      if (e.key === "Tab" && modalRef.current) {
        const els = modalRef.current.querySelectorAll('button,a,[tabindex="0"]');
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.body.style.overflow = "";
      document.querySelectorAll("header,main,footer").forEach((e) => (e.inert = false));
      document.removeEventListener("keydown", handler);
      lastFocus.current?.focus?.();
    };
  }, [!!selected]);

  const matchText = (p) =>
    norm([p.title, p.culture, label(t, "country", p.country), p.materialText, t("region." + p.region), p.desc, p.inventory, p.place].join(" "));
  const q = norm(query.trim());
  const filtered = L.filter(
    (p) =>
      (collectionId === null || p.coleccionId === collectionId) &&
      (culture === ALL || p.culture === culture) &&
      (material === ALL || p.material === material) &&
      (region === ALL || p.region === region) &&
      (!onlySaved || saved.includes(p.id)) &&
      matchText(p).includes(q),
  );
  const filtering = !!query || collectionId !== null || culture !== ALL || material !== ALL || region !== ALL || onlySaved;
  const open = useCallback((id) => { setZoomOpen(false); setSelectedId(id); }, []);
  const toggleSaved = useCallback((id) => {
    setSaved((v) => {
      const on = !v.includes(id);
      setToast(t(on ? "toast.saved" : "toast.unsaved"));
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(""), 2200);
      return on ? [...v, id] : v.filter((x) => x !== id);
    });
  }, [t]);
  const reset = () => { setQuery(""); setCollectionId(null); setCulture(ALL); setMaterial(ALL); setRegion(ALL); setOnlySaved(false); };
  const countLabel = (n) => t(n === 1 ? "home.countOne" : "home.countMany", { n });

  const groups = [
    { id: "origins", title: t("tl.origins"), range: t("tl.originsRange"), test: (p) => p.year !== null && p.year < 100 },
    { id: "first", title: "100–500", range: t("tl.ce"), test: (p) => p.year >= 100 && p.year < 500 },
    { id: "second", title: "500–1000", range: t("tl.ce"), test: (p) => p.year >= 500 && p.year < 1000 },
    { id: "third", title: "1000–1300", range: t("tl.ce"), test: (p) => p.year >= 1000 && p.year < 1300 },
    { id: "fourth", title: "1300–1600", range: t("tl.ce"), test: (p) => p.year >= 1300 },
    { id: "undated", title: t("tl.noDateTitle"), range: t("tl.noDateRange"), test: (p) => p.year === null },
  ].map((g) => ({ ...g, items: L.filter(g.test) }));
  const maxCount = Math.max(1, ...groups.map((g) => g.items.length));
  const shown = filtered;
  const centuryLabel = (c) => (c === "unknown" ? null : `${+c}–${+c + 99} ${t("tl.ce")}`);

  const mapRegions = [...new Set(L.map((p) => p.region))].map((region) => ({
    key: "region." + region, piece: L.find((p) => p.region === region),
  }));
  const pins = useMemo(() => catalogPins(L), [L]);
  const idx = selected ? L.findIndex((p) => p.id === selected.id) : 0;
  const pad = (n) => String(n).padStart(2, "0");
  const cards = [
    { href: "#coleccion", icon: LibraryBig, title: "inicio.card.catalog.title", desc: "paths.catalog.desc" },
    { href: "#tiempo", icon: Clock3, title: "inicio.card.timeline.title", desc: "inicio.card.timeline.desc" },
    { href: "#mapa", icon: Compass, title: "inicio.card.map.title", desc: "inicio.card.map.desc" },
    { href: "#juegos", icon: Gamepad2, title: "inicio.card.games.title", desc: "paths.games.desc" },
  ];

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById(active)?.focus(); }}>
        {t("a11y.skip")}
      </a>
      <header>
        <a className="brand" href="#inicio" aria-label={t("brand.home")}>
          <Mark />
          <span>AMATOHTLI<small>{t("brand.tag")}</small></span>
        </a>
        <nav id="primary-navigation" className={menu ? "open" : ""} aria-label={t("a11y.mainNav")}>
          {views.map(([id, key]) => (
            <a key={id} href={"#" + id} className={active === id ? "active" : ""} aria-current={active === id ? "page" : undefined} onClick={() => setMenu(false)}>
              {t(key)}
            </a>
          ))}
        </nav>
        <div className="header-right">
          <div className="language" ref={langRef}>
            <button onClick={() => setLangOpen(!langOpen)} aria-expanded={langOpen} aria-haspopup="true" aria-label={`${t("lang.label")}: ${lang.toUpperCase()}`}>
              {lang.toUpperCase()} <span aria-hidden="true">⌄</span>
            </button>
            {langOpen && (
              <div className="language-pop" role="group" aria-label={t("lang.menu")}>
                {LANGS.map((l) => (
                  <button key={l} lang={l} className={l === lang ? "current" : ""} aria-pressed={l === lang} onClick={() => { setLang(l); setLangOpen(false); }}>
                    {l === "es" ? "Español" : "English"} {l === lang && <Check size={14} />}
                  </button>
                ))}
                <span className="lang-soon" lang="de" aria-disabled="true">Deutsch <small>{t("lang.soon")}</small></span>
              </div>
            )}
          </div>
          <a className="header-explore" href="#coleccion">{t("header.explore")} <ArrowUpRight size={16} /></a>
          <button className="menu-toggle" aria-controls="primary-navigation" aria-label={menu ? t("a11y.closeMenu") : t("a11y.openMenu")} aria-expanded={menu} onClick={() => setMenu(!menu)}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main id="main">
        {catalogStatus !== "ready" && (
          <div className="catalog-status" role={catalogStatus === "error" ? "alert" : "status"}>
            <p>{t(catalogStatus === "loading" ? "col.loading" : "col.loadError")}</p>
            {catalogStatus === "error" && <button className="button outline" onClick={() => setCatalogAttempt((n) => n + 1)}>{t("col.retry")}</button>}
          </div>
        )}
        <section className="hero" id="inicio" hidden={active !== "inicio"} tabIndex={-1}>
          <div className="hero-shade" />
          <div className="hero-content">
            <div className="eyebrow light"><span className="line" /> {t("hero.eyebrow")}</div>
            <h1 aria-label={t("hero.aria")}>
              {t("hero.titleA")}<br />{t("hero.titleB")} <em>{t("hero.titleEm")}</em>
            </h1>
            <p>{t("hero.text")}</p>
            <div className="hero-actions">
              <a href="#coleccion" className="button terracotta">{t("hero.cta")} <ArrowUpRight size={19} /></a>
              <a href="#mapa" className="text-link">{t("inicio.exploreMap")} <ArrowRight size={18} /></a>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true"><div className="hero-photo" /></div>
          <div className="hero-stats">
            <div><strong>{catalogStatus === "ready" ? N : "—"}</strong><span>{t("hero.stat.pieces")}</span></div>
            <div><strong>{countryCount}</strong><span>{t("hero.stat.countries")}</span></div>
            <div><strong>{cultureCount}</strong><span>{t("hero.stat.cultures")}</span></div>
          </div>
          <div className="hero-caption">
            <span className="caption-line" />
            <div>{t("hero.caption")}<small>{t("hero.captionSub")}</small></div>
            <span className="caption-number">01 / {pad(N)}</span>
          </div>
          <a href="#tiempo" className="hero-bottom">{t("hero.bottom")} <ArrowDown size={15} /></a>
          <span className="hero-side">{t("hero.side")}</span>
        </section>
        <div className="intro-strip" hidden={active !== "inicio"}>
          <span><span className="small-star">✳</span> {t("strip.left")}</span>
          <p>{t("strip.mid")}</p>
          <span className="prototype-tag">{t("strip.tag")}</span>
        </div>
        <section className="paths" aria-labelledby="paths-title" hidden={active !== "inicio"}>
          <h2 id="paths-title">{t("paths.title")}</h2>
          <div className="paths-grid">
            {cards.map(({ href, icon: Icon, title, desc }, i) => (
              <a key={href} href={href} className="path-card">
                <span className="path-num">{pad(i + 1)}</span>
                <Icon size={26} strokeWidth={1.3} aria-hidden="true" />
                <h3>{t(title)}</h3>
                <p>{t(desc)}</p>
                <span className="path-open">{t("paths.open")} <ArrowUpRight size={15} /></span>
              </a>
            ))}
          </div>
        </section>

        <section className="collection section-pad" id="coleccion" hidden={active !== "coleccion"} tabIndex={-1}>
          <div className="section-heading">
            <div>
              <div className="eyebrow">{t("col.eyebrow")}</div>
              <h2>{t("col.h2a")} <em>{t("col.h2b")}</em></h2>
            </div>
            <p>{t("col.lead1")}{" "}<br />{t("col.lead2")}</p>
          </div>
          {collectionOptions.length > 0 && (
            <div className="collection-selector" role="group" aria-label={t("col.selectCollection")}>
              <span className="collection-selector-label">{t("col.selectCollection")}</span>
              <div className="collection-pills">
                <button
                  className={"collection-pill " + (collectionId === null ? "selected" : "")}
                  aria-pressed={collectionId === null}
                  onClick={() => setCollectionId(null)}
                >{t("col.allCollections", { n: N })}</button>
                {collectionOptions.map((c) => (
                  <button
                    key={c.id}
                    className={"collection-pill " + (collectionId === c.id ? "selected" : "")}
                    aria-pressed={collectionId === c.id}
                    title={c.nombre}
                    onClick={() => setCollectionId(c.id)}
                  >{shortCollectionName(c.nombre)} ({c.total})</button>
                ))}
              </div>
            </div>
          )}
          <div className="collection-toolbar">
            <label className="search">
              <Search size={19} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search.placeholder")} aria-label={t("col.searchAria")} />
              {query && <button aria-label={t("col.clearSearch")} onClick={() => setQuery("")}><X size={15} /></button>}
            </label>
            <button className="filter-toggle" onClick={() => setFilters(!filters)} aria-expanded={filters}>
              <SlidersHorizontal size={17} /> {t("col.filters")}
            </button>
            <div className={"filter-selects " + (filters ? "show" : "")}>
              <select aria-label={t("col.filterCulture")} value={culture} onChange={(e) => setCulture(e.target.value)}>
                <option value={ALL}>{t("col.allCulturesLong")}</option>
                {[...new Set(L.map((p) => p.culture))].sort((a, b) => a.localeCompare(b, lang)).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select aria-label={t("col.filterMaterial")} value={material} onChange={(e) => setMaterial(e.target.value)}>
                <option value={ALL}>{t("col.allMaterialsLong")}</option>
                {[...new Set(L.map((p) => p.material))].map((c) => <option key={c} value={c}>{L.find((p) => p.material === c).materialText}</option>)}
              </select>
              <select aria-label={t("col.filterRegion")} value={region} onChange={(e) => setRegion(e.target.value)}>
                <option value={ALL}>{t("col.allRegions")}</option>
                {[...new Set(L.map((p) => p.region))].map((c) => <option key={c} value={c}>{t("region." + c)}</option>)}
              </select>
            </div>
          </div>
          <div className="collection-info">
            <span aria-live="polite">
              {filtered.length === 1 ? t("col.foundOne") : t("col.found", { n: filtered.length })}{" "}
              <span className="muted">/ {t("col.sample", { n: N })}</span>
            </span>
            <div>
              {filtering && <button className="clear" onClick={reset}>{t("col.clear")} <X size={12} /></button>}
              <button className={"saved-toggle " + (onlySaved ? "selected" : "")} aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>
                <Bookmark size={14} /> {t("col.saved")} {saved.length > 0 && `(${saved.length})`}
              </button>
            </div>
          </div>
          <div className="piece-grid">
            {shown.map((p) => (
              <PieceCard key={p.id} p={p} isSaved={saved.includes(p.id)} onOpen={open} onToggle={toggleSaved} t={t} />
            ))}
          </div>
          {catalogStatus === "ready" && filtered.length === 0 && (
            <div className="empty">
              <Search size={30} />
              <h3>{onlySaved && saved.length === 0 && !query && collectionId === null && culture === ALL && material === ALL && region === ALL ? t("col.emptySavedTitle") : t("col.emptyTitle")}</h3>
              <p>{onlySaved && saved.length === 0 ? t("col.emptySavedHint") : t("col.emptyHint")}</p>
              <button onClick={reset} className="button outline">{t("col.reset")}</button>
            </div>
          )}
          <div className="collection-bottom">
            <p><Info size={14} /> {t("col.disclaimer")}</p>
          </div>
        </section>

        <section className="map-section" id="mapa" hidden={active !== "mapa"} tabIndex={-1} ref={mapRef}>
          <div className="map-editorial">
            <div className="eyebrow light">{t("map.eyebrow")}</div>
            <h2>{t("map.h2a")}<br /><em>{t("map.h2b")}</em></h2>
            <p>{t("map.lead")}</p>
            <span className="map-legend-title">{t("map.legendTitle")}</span>
            <div className="map-culture-list">
              {mapRegions.map((x, i) => (
                <button key={x.key} className={mapPiece?.region === x.piece.region ? "chosen" : ""} aria-pressed={mapPiece?.region === x.piece.region} onClick={() => setMapPieceId(x.piece.id)}>
                  <span>0{i + 1}</span>{t(x.key)}<ArrowUpRight size={17} />
                </button>
              ))}
            </div>
            {!mapPiece && <p className="map-hint">{t("info.empty")}</p>}
            <span className="map-note"><MapPin size={13} /> {t("map.note")}</span>
          </div>
          <div className="map-visual">
            <div className="map-top">
              <span><span className="live-dot" /> {t("map.atlas")}</span>
              <div className="map-switch" role="group" aria-label={t("map.mode")}>
                <button className={mapMode === "2d" ? "selected" : ""} aria-pressed={mapMode === "2d"} onClick={() => setMapMode("2d")}>2D</button>
                <button className={mapMode === "3d" ? "selected" : ""} aria-pressed={mapMode === "3d"} onClick={() => { setMapError(false); setMapAttempt((n) => n + 1); setMapReady(true); setMapMode("3d"); }}>
                  3D <Layers size={12} />
                </button>
              </div>
            </div>
            <div className="map-surface" style={{ transform: `translateX(-50%) scale(${mapZoom})` }}>
              <SafeImg className="map-base" src="/images/americas.jpg" alt={t("map.baseAlt")} loading="lazy" />
              {active === "mapa" && mapReady && mapMode === "3d" && (
                <MapReliefBoundary key={mapAttempt} onFail={failMap}>
                  <Suspense fallback={<MapLoading onFail={failMap} />}>
                    <Relief onFail={failMap} />
                  </Suspense>
                </MapReliefBoundary>
              )}
              {pins.map((m) => {
                const p = byId[m.id];
                return (
                  <button
                    key={p.id}
                    data-piece-id={p.id}
                    className={"map-pin " + (mapPieceId === p.id ? "selected" : "")}
                    style={{ left: m.x + "%", top: m.y + "%", "--pin-dx": m.dx + "px", "--pin-dy": m.dy + "px", "--leader-length": Math.hypot(m.dx, m.dy) + "px", "--leader-angle": Math.atan2(-m.dy, -m.dx) + "rad" }}
                    onClick={() => setMapPieceId(p.id)}
                    aria-pressed={mapPieceId === p.id}
                    aria-label={t("map.pinAria", { culture: p.culture, country: label(t, "country", p.country) })}
                  >
                    <span />
                    <b className="pin-label">{label(t, "country", p.country)} · {m.count}</b>
                  </button>
                );
              })}
            </div>
            <div className="map-compass" aria-hidden="true">
              <span>{t("compass.north")}</span>
              <svg viewBox="0 0 30 45" width="27" height="40">
                <path d="M15 0L25 35L15 27L5 35Z" fill="none" stroke="currentColor" />
                <path d="M15 0V27L5 35Z" fill="currentColor" />
              </svg>
            </div>
            <div className="map-zoom" role="group" aria-label={t("map.zoomGroup")}>
              <button aria-label={t("zoom.in")} disabled={mapZoom >= 1.7} onClick={() => setMapZoom(Math.min(1.7, mapZoom + 0.2))}><Plus size={18} /></button>
              <button aria-label={t("zoom.out")} disabled={mapZoom <= 1} onClick={() => setMapZoom(Math.max(1, mapZoom - 0.2))}><Minus size={18} /></button>
              <button aria-label={t("zoom.reset")} onClick={() => setMapZoom(1)}><RotateCcw size={15} /></button>
            </div>
            {mapPiece && (
              <div className="map-preview">
                <SafeImg src={imgSrc(mapPiece)} alt={mapPiece.title} />
                <button className="map-preview-copy" onClick={() => setSelectedId(mapPiece.id)}>
                  <span>{mapPiece.culture} · {label(t, "country", mapPiece.country)}</span>
                  <h3>{mapPiece.title}</h3>
                  <small>{t("map.viewPiece")} <ArrowUpRight size={13} /></small>
                </button>
                <button className="close-preview" onClick={() => setMapPieceId(null)} aria-label={t("map.closeCard")}><X size={15} /></button>
              </div>
            )}
            {mapError && (
              <div className="map-error" role="status"><Info size={15} /><span>{t("map.error")}</span></div>
            )}
            <div className="map-foot">
              <span>{mapMode === "3d" ? <Box size={13} /> : <Layers size={13} />} {mapMode === "3d" ? t("map.relief3d") : t("map.relief2d")}</span>
              <span>{t("map.tapHint")}</span>
            </div>
          </div>
        </section>

        <section className="timeline-section section-pad" id="tiempo" hidden={active !== "tiempo"} tabIndex={-1}>
          <div className="section-heading">
            <div>
              <div className="eyebrow">{t("tl.eyebrow")}</div>
              <h2>{t("tl.h2a")}<br className="mobile-br" /> <em>{t("tl.h2b")}</em></h2>
            </div>
            <p>{t("tl.lead")}</p>
          </div>
          <div className="timeline-controls">
            <div className="period-tabs" role="group">
              {[["all", "tl.all"], ["origins", "tl.origins"], ["dated", "tl.dated"], ["undated", "tl.undated"]].map(([id, key]) => (
                <button key={id} className={period === id ? "active" : ""} aria-pressed={period === id} onClick={() => setPeriod(id)}>{t(key)}</button>
              ))}
            </div>
            <div className="timeline-zoom">
              <button aria-label={t("tl.zoomOut")} disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom - 0.25))}><Minus size={15} /></button>
              <span aria-live="polite">{Math.round(zoom * 100)}%</span>
              <button aria-label={t("tl.zoomIn")} disabled={zoom >= 2} onClick={() => setZoom(Math.min(2, zoom + 0.25))}><Plus size={15} /></button>
            </div>
          </div>
          <div className="histogram" role="group" aria-label={t("tl.histAria", { n: N })}>
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => {
                  setPeriod(g.id === "origins" || g.id === "undated" ? g.id : "dated");
                  setTimeout(() => document.getElementById("period-" + g.id)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" }), 50);
                }}
              >
                <div className="histogram-bars">
                  {[...Array(12)].map((_, i) => <i key={i} style={{ height: (g.items.length / maxCount) * 100 + "%" }} />)}
                </div>
                <span>{g.id === "origins" ? t("tl.originsLabel") : g.id === "undated" ? t("tl.noDateTitle") : g.title + " " + t("tl.ce")}</span>
                <small>{g.items.length} {g.items.length === 1 ? t("tl.pieceOne") : t("tl.pieceMany")}</small>
              </button>
            ))}
          </div>
          <div className="timeline-scroll" ref={timeRef} tabIndex={0} role="region" aria-label={t("nav.timeline")}>
            <div className="timeline-track" style={{ "--zoom": zoom }}>
              {groups
                .filter((g) => period === "all" || period === g.id || (period === "dated" && !["origins", "undated"].includes(g.id)))
                .map((g) => (
                  <div className={"time-group " + g.id} id={"period-" + g.id} key={g.id}>
                    <div className="time-group-heading">
                      <span className="time-dot" />
                      <h3>{g.title} <small>{g.range}</small></h3>
                      <span aria-label={countLabel(g.items.length)}>{pad(g.items.length)}</span>
                    </div>
                    <details className="time-context">
                      <summary>{t("tl.context")}</summary>
                      {blockCenturies[g.id].map((c) => (
                        <p key={c}>
                          {centuryLabel(c) && <b>{centuryLabel(c)}</b>}
                          {t("eraDesc." + c)}
                        </p>
                      ))}
                      {g.id !== "undated" && <small>{t("tl.contextNote")}</small>}
                    </details>
                    <div className="time-cards">
                      {g.items.map((p) => <PieceCard key={p.id} p={p} compact isSaved={saved.includes(p.id)} onOpen={open} onToggle={toggleSaved} t={t} />)}
                    </div>
                  </div>
                ))}
            </div>
          </div>
          <div className="timeline-bottom">
            <p>
              <Move size={15} />
              <span className="desktop-text">{t("tl.hintDesktop")}</span>
              <span className="mobile-text">{t("tl.hintMobile")}</span>
            </p>
            <div>
              <button aria-label={t("tl.prev")} onClick={() => timeRef.current.scrollBy({ left: -380, behavior: "smooth" })}><ChevronLeft size={20} /></button>
              <button aria-label={t("tl.next")} onClick={() => timeRef.current.scrollBy({ left: 380, behavior: "smooth" })}><ChevronRight size={20} /></button>
            </div>
          </div>
          <p className="timeline-disclaimer">{t("tl.disclaimer")}</p>
        </section>

        <section className="about-section section-pad" id="acerca" hidden={active !== "acerca"} tabIndex={-1}>
          <div className="about-symbol">
            <Mark />
            <span>{t("about.symbol1")}<br />{t("about.symbol2")}</span>
          </div>
          <div className="about-copy">
            <div className="eyebrow">{t("about.eyebrow")}</div>
            <h2>{t("about.h2a")}<br /><em>{t("about.h2b")}</em></h2>
            <p>{t("about.p1")}</p>
            <p>{t("about.p2")}</p>
            <details className="provenance" open>
              <summary><Info size={17} /> {t("about.provTitle")} <Plus size={16} /></summary>
              <p>{t("about.provText")}</p>
            </details>
            <div className="credits">
              <div>
                <span>{t("about.refCollection")}</span>
                <a href="https://rietberg.ch/" target="_blank" rel="noreferrer">{t("about.refMuseum")} <ArrowUpRight size={14} /></a>
              </div>
              <div>
                <span>{t("about.refResources")}</span>
                <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer">Wikimedia Commons <ArrowUpRight size={14} /></a>
              </div>
            </div>
            <p className="demo-note">{t("about.demo", { n: N, c: countryCount, k: cultureCount })}</p>
          </div>
        </section>

        <section className="games-section section-pad" id="juegos" hidden={active !== "juegos"} tabIndex={-1} aria-labelledby="games-title">
          {active === "juegos" && <Suspense fallback={<p role="status">{t("games.loading")}</p>}>
            <GameHub pieces={L} status={catalogStatus} />
          </Suspense>}
        </section>
      </main>
      <footer>
        <a className="brand" href="#inicio">
          <Mark small />
          <span>AMATOHTLI<small>{t("brand.footerTag")}</small></span>
        </a>
        <span>{t("footer.tagline")}</span>
        <a href="#inicio">{t("footer.back")} <ArrowUpRight size={16} /></a>
        <div className="footer-bottom">
          <span>{t("footer.copy")}</span>
          <span>{t("footer.made")}</span>
        </div>
      </footer>
      {zoomOpen && selected && (
        <ZoomViewer src={imgSrc(selected)} alt={t("modal.imgAlt", { title: selected.title })} onClose={() => setZoomOpen(false)} t={t} />
      )}
      <div className={"toast " + (toast ? "show" : "")} role="status" aria-live="polite">{toast}</div>
      {selected && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setSelectedId(null)}>
          <div className="piece-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} ref={modalRef}>
            <button className="modal-close" aria-label={t("detail.close")} onClick={() => setSelectedId(null)}><X size={23} /></button>
            <div className="modal-image">
              <button className="modal-image-button" onClick={() => setZoomOpen(true)} aria-label={t("zoom.open", { title: selected.title })}>
                <SafeImg key={selected.id} src={imgSrc(selected)} alt={t("modal.imgAlt", { title: selected.title })} />
                <span className="zoom-open-hint"><ZoomIn size={14} /> {t("zoom.openHint")}</span>
              </button>
              {selected.credits && <span>{selected.credits}</span>}
            </div>
            <div className="modal-content">
              <div className="eyebrow">{selected.culture} · {label(t, "country", selected.country)}</div>
              <h2 id="modal-title">{selected.title}</h2>
              <p className="modal-date">{selected.date}</p>
              <p>{selected.desc}</p>
              <dl>
                {[
                  ["modal.culture", selected.culture],
                  ["modal.date", selected.date],
                  ["modal.material", selected.materialText],
                  ["modal.size", selected.size],
                  ["modal.inv", selected.inventory],
                  ["modal.place", selected.place],
                  ["modal.author", selected.author],
                  ["modal.collection", selected.collection],
                ].map(([k, v]) => (
                  <div key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              {selected.museumUrl && <a href={selected.museumUrl} target="_blank" rel="noreferrer">{t("modal.source")} <ArrowUpRight size={14} /></a>}
              <div className="provenance-alert"><Info size={17} /><p>{t("modal.alert")}</p></div>
              <div className="modal-actions">
                <button className="button terracotta" aria-pressed={saved.includes(selected.id)} onClick={() => toggleSaved(selected.id)}>
                  <Bookmark size={16} fill={saved.includes(selected.id) ? "currentColor" : "none"} />
                  {saved.includes(selected.id) ? t("modal.saved") : t("modal.save")}
                </button>
                <button className="button outline" onClick={() => { setMapPieceId(selected.id); setSelectedId(null); location.hash = "mapa"; }}>
                  {t("modal.territory")} <MapPin size={15} />
                </button>
              </div>
              <div className="modal-pagination">
                <button onClick={() => setSelectedId(L[(idx - 1 + N) % N].id)}><ChevronLeft size={16} /> {t("modal.prev")}</button>
                <span>{pad(idx + 1)} / {pad(N)}</span>
                <button onClick={() => setSelectedId(L[(idx + 1) % N].id)}>{t("modal.next")} <ChevronRight size={16} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <I18nProvider>
    <App />
  </I18nProvider>,
);
