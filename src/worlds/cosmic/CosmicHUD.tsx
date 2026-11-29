import { AlertTriangle, ChevronRight, Database, Eye, EyeOff, RotateCcw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PLANETS_DATA, SUN_DATA } from '../solar/solarData';
import {
  COSMIC_CATALOG,
  COSMIC_SCALES,
  DATA_SOURCE_REGISTRY,
  type CosmicObjectEntry,
  type CosmicScaleId,
} from './cosmicCatalog';

interface CosmicHUDProps {
  currentScale: CosmicScaleId;
  selectedObject: CosmicObjectEntry | null;
  onSelectScale: (scale: CosmicScaleId) => void;
  onSelectCatalogObject: (entry: CosmicObjectEntry) => void;
  onSelectSolarBody: (id: string) => void;
  onResetCamera: () => void;
}

export function CosmicHUD({
  currentScale,
  selectedObject,
  onSelectScale,
  onSelectCatalogObject,
  onSelectSolarBody,
  onResetCamera,
}: CosmicHUDProps) {
  const [hidden, setHidden] = useState(false);
  const [query, setQuery] = useState('');
  const [showSources, setShowSources] = useState(false);

  const scaleInfo = COSMIC_SCALES.find((s) => s.id === currentScale) ?? COSMIC_SCALES[3];

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const cosmicMatches = COSMIC_CATALOG.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.catalogId.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    ).map((item) => ({ kind: 'cosmic' as const, item }));

    const solarMatches = [SUN_DATA, ...PLANETS_DATA]
      .filter((b) => b.name.toLowerCase().includes(q) || b.category.toLowerCase().includes(q))
      .map((b) => ({ kind: 'solar' as const, body: b }));

    return [...solarMatches, ...cosmicMatches].slice(0, 8);
  }, [query]);

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => setHidden(false)}
        className="fixed top-4 right-4 z-30 p-2.5 rounded-full bg-black/50 backdrop-blur-xl border border-white/15 text-white/75 hover:text-white cursor-pointer"
        title="Show Cosmic Explorer UI"
      >
        <Eye className="w-4 h-4" />
      </button>
    );
  }

  return (
    <>
      {/* Top Bar: 9-Level Breadcrumbs + Universal Cosmic Search */}
      <div className="fixed top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Hierarchical Breadcrumb Navigator */}
        <div className="pointer-events-auto flex items-center gap-0.5 overflow-x-auto max-w-full xl:max-w-3xl rounded-2xl bg-black/60 backdrop-blur-xl border border-white/12 px-2.5 py-1.5 aura-scroll">
          {COSMIC_SCALES.map((s, idx) => {
            const active = s.id === currentScale;
            return (
              <div key={s.id} className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectScale(s.id)}
                  title={`${s.name} (${s.spanLabel})`}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? s.isSpeculative
                        ? 'bg-fuchsia-400 text-black'
                        : 'bg-white text-black'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {s.shortName}
                </button>
                {idx < COSMIC_SCALES.length - 1 && (
                  <ChevronRight className="w-3 h-3 text-white/30 mx-0.5 shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {/* Universal Cosmic Search & Controls */}
        <div className="pointer-events-auto relative flex items-center gap-1.5 rounded-2xl bg-black/60 backdrop-blur-xl border border-white/12 px-3 py-1.5 text-xs text-white">
          <Search className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stars, galaxies, black holes…"
            className="w-44 sm:w-56 bg-transparent text-xs text-white placeholder:text-white/40 outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-white/50 hover:text-white cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSources((v) => !v)}
            className={`p-1.5 rounded-full cursor-pointer ${showSources ? 'bg-white text-black' : 'bg-white/10 text-white/75 hover:bg-white/20'}`}
            title="Astronomical Data Source Registry"
          >
            <Database className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetCamera}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            title="Reset Camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setHidden(true)}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            title="Hide Cosmic UI"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>

          {/* Search Dropdown */}
          {searchResults.length > 0 && (
            <div className="absolute top-12 left-0 right-0 rounded-2xl bg-black/90 backdrop-blur-2xl border border-white/15 p-2 shadow-2xl z-30 space-y-1">
              {searchResults.map((res) =>
                res.kind === 'solar' ? (
                  <button
                    key={res.body.id}
                    type="button"
                    onClick={() => {
                      onSelectSolarBody(res.body.id);
                      setQuery('');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/12 flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-medium text-white">{res.body.name}</span>
                    <span className="text-[10px] text-cyan-300">{res.body.category}</span>
                  </button>
                ) : (
                  <button
                    key={res.item.id}
                    type="button"
                    onClick={() => {
                      onSelectCatalogObject(res.item);
                      setQuery('');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/12 flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="font-medium text-white">{res.item.name}</div>
                      <div className="text-[10px] text-white/45">{res.item.catalogId}</div>
                    </div>
                    <span className="text-[10px] text-cyan-300">{res.item.category}</span>
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* Speculative Multiverse Permanent Banner */}
      {scaleInfo.isSpeculative && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 backdrop-blur-xl text-[11px] font-medium text-fuchsia-200 pointer-events-none">
          <AlertTriangle className="w-3.5 h-3.5 text-fuchsia-300" />
          <span>SPECULATIVE / THEORETICAL — NOT OBSERVATIONALLY CONFIRMED</span>
        </div>
      )}

      {/* Selected Cosmic Object Provenance & Info Panel */}
      {selectedObject && (
        <div className="fixed top-20 left-4 z-20 w-80 max-h-[calc(100vh-12rem)] overflow-y-auto aura-scroll rounded-2xl bg-black/70 backdrop-blur-2xl border border-white/15 p-4 text-xs text-white/85 shadow-2xl">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <span
                className={`inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 ${
                  selectedObject.representation === 'OBSERVATIONAL DATA'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : selectedObject.representation === 'SCIENTIFIC MODEL'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'bg-fuchsia-500/20 text-fuchsia-300'
                }`}
              >
                {selectedObject.representation}
              </span>
              <h3 className="text-base font-medium text-white">{selectedObject.name}</h3>
              <p className="text-[10px] font-mono text-white/50">{selectedObject.catalogId}</p>
            </div>
            <button
              type="button"
              onClick={onResetCamera}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/75 cursor-pointer"
              title="Reset view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[11px] text-white/80 leading-relaxed mb-3">{selectedObject.description}</p>

          <div className="space-y-1.5 text-[11px] border-t border-white/10 pt-2.5">
            <div className="flex justify-between gap-2"><span className="text-white/50">Category</span><span className="text-right text-white">{selectedObject.category}</span></div>
            <div className="flex justify-between gap-2"><span className="text-white/50">Distance</span><span className="text-right text-white">{selectedObject.distance}</span></div>
            <div className="flex justify-between gap-2"><span className="text-white/50">Uncertainty</span><span className="text-right text-white/80">{selectedObject.uncertainty}</span></div>
            <div className="flex justify-between gap-2"><span className="text-white/50">Type / Class</span><span className="text-right text-white">{selectedObject.spectralOrType}</span></div>
            <div className="flex justify-between gap-2"><span className="text-white/50">Mass / Size</span><span className="text-right text-white">{selectedObject.massOrSize}</span></div>
            <div className="flex justify-between gap-2"><span className="text-white/50">Temperature</span><span className="text-right text-white">{selectedObject.temperature}</span></div>
          </div>

          <div className="mt-3 pt-2 border-t border-white/10 text-[10px] text-white/55 space-y-1">
            <div><span className="text-white/40">Coordinates:</span> {selectedObject.coordinates}</div>
            <div><span className="text-white/40">Provenance:</span> {selectedObject.provenance}</div>
          </div>
        </div>
      )}

      {/* Data Source Registry Modal */}
      {showSources && (
        <div className="fixed top-20 right-4 z-30 w-80 rounded-2xl bg-black/85 backdrop-blur-2xl border border-white/15 p-4 text-xs text-white/85 shadow-2xl">
          <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-white/10">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
              Data Source Registry
            </span>
            <button type="button" onClick={() => setShowSources(false)} className="text-white/60 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 text-[11px]">
            {DATA_SOURCE_REGISTRY.map((src) => (
              <div key={src.provider} className="pb-1.5 border-b border-white/8 last:border-0">
                <div className="font-medium text-white">{src.provider}</div>
                <div className="text-white/60">{src.dataset}</div>
                <div className="text-[10px] text-white/40">License: {src.license}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
