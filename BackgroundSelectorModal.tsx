import React, { useState } from 'react';
import {
  BackgroundConfig,
  BackgroundThemeId,
  BACKGROUND_PRESETS,
} from './BackgroundLayer';
import {
  Sparkles,
  Sliders,
  Check,
  RotateCcw,
  Eye,
  Layers,
  X,
  Palette,
  Compass,
  Monitor,
  Activity,
  Zap,
  CheckCircle2,
} from 'lucide-react';

interface BackgroundSelectorModalProps {
  config: BackgroundConfig;
  onChangeConfig: (newConfig: BackgroundConfig) => void;
  onClose: () => void;
}

export const BackgroundSelectorModal: React.FC<BackgroundSelectorModalProps> = ({
  config,
  onChangeConfig,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [savedBadge, setSavedBadge] = useState(false);

  const categories = ['All', 'Modern Tech', 'Architectural', 'Ambient & Glow', 'Minimalist'];

  const filteredPresets =
    activeCategory === 'All'
      ? BACKGROUND_PRESETS
      : BACKGROUND_PRESETS.filter((p) => p.category === activeCategory);

  const handleSelectPreset = (id: BackgroundThemeId) => {
    const updated: BackgroundConfig = {
      ...config,
      themeId: id,
    };
    onChangeConfig(updated);
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 2000);
  };

  const handleOpacityChange = (val: number) => {
    onChangeConfig({
      ...config,
      patternOpacity: val,
    });
  };

  const handleToggleGlow = () => {
    onChangeConfig({
      ...config,
      showAmbientGlow: !config.showAmbientGlow,
    });
  };

  const handleToggleAnimated = () => {
    onChangeConfig({
      ...config,
      animated: !config.animated,
    });
  };

  const handleResetDefaults = () => {
    const defaults: BackgroundConfig = {
      themeId: 'dot-grid-aurora',
      patternOpacity: 70,
      showAmbientGlow: true,
      animated: true,
    };
    onChangeConfig(defaults);
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 2000);
  };

  return (
    <div
      id="background-selector-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Dayflow Background &amp; Canvas Studio
                </h3>
                <span className="text-[10px] uppercase font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                  10 Options Available
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Explore curated architectural patterns, ambient glow meshes, and high-density textures.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {savedBadge && (
              <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 font-semibold flex items-center gap-1 animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" /> Applied Live
              </span>
            )}
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body with Scroll */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 flex-1 text-xs">
          {/* Quick Fine-Tuning Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
                <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                Live Atmosphere Controls
              </span>
              <button
                onClick={handleResetDefaults}
                className="text-[11px] text-slate-600 hover:text-indigo-600 font-semibold flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Reset Default
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {/* Pattern Opacity Slider */}
              <div className="space-y-1.5 bg-white p-2.5 rounded-lg border border-slate-200">
                <div className="flex items-center justify-between text-slate-700 font-medium">
                  <span>Pattern Opacity</span>
                  <span className="font-mono text-indigo-600 font-bold">
                    {config.patternOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={config.patternOpacity}
                  onChange={(e) => handleOpacityChange(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              {/* Ambient Glow Toggle */}
              <button
                onClick={handleToggleGlow}
                className={`p-2.5 rounded-lg border flex items-center justify-between text-left transition-all ${
                  config.showAmbientGlow
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <Sparkles
                    className={`w-4 h-4 ${
                      config.showAmbientGlow ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <p className="text-xs">Ambient Glow</p>
                    <p className="text-[10px] text-slate-500 font-normal">
                      {config.showAmbientGlow ? 'Illumination Active' : 'Disabled'}
                    </p>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    config.showAmbientGlow
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'border-slate-300'
                  }`}
                >
                  {config.showAmbientGlow && <Check className="w-3 h-3" />}
                </div>
              </button>

              {/* Dynamic Motion Toggle */}
              <button
                onClick={handleToggleAnimated}
                className={`p-2.5 rounded-lg border flex items-center justify-between text-left transition-all ${
                  config.animated
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <Activity
                    className={`w-4 h-4 ${
                      config.animated ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <p className="text-xs">Dynamic Motion</p>
                    <p className="text-[10px] text-slate-500 font-normal">
                      {config.animated ? 'Subtle Floating Pulse' : 'Static Mode'}
                    </p>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    config.animated
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'border-slate-300'
                  }`}
                >
                  {config.animated && <Check className="w-3 h-3" />}
                </div>
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  activeCategory === cat
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Background Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredPresets.map((preset) => {
              const isSelected = config.themeId === preset.id;
              return (
                <div
                  key={preset.id}
                  id={`preset-${preset.id}`}
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`cursor-pointer rounded-xl border p-3.5 transition-all relative group flex flex-col justify-between ${
                    isSelected
                      ? 'border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/15 shadow-sm'
                      : 'border-slate-200 hover:border-indigo-300 bg-white hover:bg-slate-50/70 shadow-xs'
                  }`}
                >
                  <div>
                    {/* Visual Preview Box */}
                    <div
                      className={`h-20 w-full rounded-lg border border-slate-200/80 mb-3 relative overflow-hidden flex items-center justify-center ${
                        preset.id === 'dot-grid-aurora'
                          ? 'bg-pattern-dot-grid bg-slate-50'
                          : preset.id === 'blueprint-grid'
                          ? 'bg-pattern-blueprint-grid bg-slate-50'
                          : preset.id === 'isometric-cube'
                          ? 'bg-pattern-isometric bg-slate-50'
                          : preset.id === 'geometric-hexagons'
                          ? 'bg-pattern-hexagons bg-slate-50'
                          : preset.id === 'topographic-waves'
                          ? 'bg-pattern-topography bg-slate-50'
                          : preset.id === 'diagonal-lines'
                          ? 'bg-pattern-lines-diagonal bg-slate-50'
                          : preset.id === 'warm-studio'
                          ? 'bg-[#faf8f5]'
                          : preset.id === 'obsidian-contrast'
                          ? 'bg-slate-950 text-white'
                          : 'bg-slate-50'
                      }`}
                    >
                      {/* Mini Simulation of Card Overlay */}
                      <div className="w-3/4 h-10 rounded-md bg-white/90 shadow-xs border border-slate-200/80 flex items-center justify-between px-2.5 text-[10px] text-slate-700 font-semibold">
                        <div className="flex items-center space-x-1">
                          <span className="w-2 h-2 rounded-full bg-indigo-600" />
                          <span>UI Card Element</span>
                        </div>
                        <span className="text-[9px] text-slate-400 font-mono">Sample</span>
                      </div>

                      {isSelected && (
                        <div className="absolute top-2 right-2 bg-indigo-600 text-white p-1 rounded-full shadow-xs">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {preset.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {preset.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100 text-[10px]">
                    <span className="font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      {preset.tag}
                    </span>
                    <span className="text-slate-400 font-medium">
                      {preset.category}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50/50">
          <p className="text-[11px] text-slate-500">
            Selected background automatically saves to your local browser preference.
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors"
          >
            Done &amp; Keep Background
          </button>
        </div>
      </div>
    </div>
  );
};
