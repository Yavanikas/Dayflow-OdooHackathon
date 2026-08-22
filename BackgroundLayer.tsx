import React from 'react';

export type BackgroundThemeId =
  | 'dot-grid-aurora'
  | 'blueprint-grid'
  | 'aurora-mesh'
  | 'isometric-cube'
  | 'topographic-waves'
  | 'geometric-hexagons'
  | 'diagonal-lines'
  | 'warm-studio'
  | 'obsidian-contrast'
  | 'minimal-slate';

export interface BackgroundConfig {
  themeId: BackgroundThemeId;
  patternOpacity: number; // 0 to 100
  showAmbientGlow: boolean;
  animated: boolean;
}

export const BACKGROUND_PRESETS: {
  id: BackgroundThemeId;
  name: string;
  category: 'Modern Tech' | 'Architectural' | 'Ambient & Glow' | 'Minimalist';
  description: string;
  tag: string;
  previewBg: string;
}[] = [
  {
    id: 'dot-grid-aurora',
    name: 'Executive Dot Grid & Aurora',
    category: 'Modern Tech',
    description: 'Precision micro-dot matrix paired with soft indigo-lavender radial lighting.',
    tag: 'Recommended Default',
    previewBg: 'radial-gradient(#6366f1 1.5px, transparent 1.5px), linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
  },
  {
    id: 'blueprint-grid',
    name: 'Technical Blueprint Grid',
    category: 'Architectural',
    description: 'Crisp 32px CAD drafting grid with structural cross-hatch accents.',
    tag: 'Engineering Focus',
    previewBg: 'linear-gradient(to right, rgba(99,102,241,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.2) 1px, transparent 1px)',
  },
  {
    id: 'aurora-mesh',
    name: 'Ambient Aurora Flow',
    category: 'Ambient & Glow',
    description: 'Dynamic multi-point atmospheric glow orbs creating deep spatial dimension.',
    tag: 'Visual Polish',
    previewBg: 'radial-gradient(circle at 20% 20%, rgba(99,102,241,0.25) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(14,165,233,0.25) 0%, transparent 50%)',
  },
  {
    id: 'isometric-cube',
    name: 'Isometric Architecture',
    category: 'Architectural',
    description: 'Calculated 30° / 60° polygonal perspective mesh for clean structural elegance.',
    tag: 'Structured Design',
    previewBg: 'linear-gradient(30deg, rgba(99,102,241,0.15) 12%, transparent 12.5%)',
  },
  {
    id: 'topographic-waves',
    name: 'Topographic Contour Curves',
    category: 'Ambient & Glow',
    description: 'Organic concentric vector ripples inspired by geological elevations.',
    tag: 'Natural Flow',
    previewBg: 'radial-gradient(circle, transparent 15px, rgba(99,102,241,0.2) 16px, transparent 18px)',
  },
  {
    id: 'geometric-hexagons',
    name: 'Cyber Hex Grid Matrix',
    category: 'Modern Tech',
    description: 'High-tech hexagonal node cluster with ambient center spotlighting.',
    tag: 'Cyber Tech',
    previewBg: 'linear-gradient(rgba(99,102,241,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.2) 1px, transparent 1px)',
  },
  {
    id: 'diagonal-lines',
    name: 'Corporate Precision Hatch',
    category: 'Minimalist',
    description: 'Subtle 45-degree angled pinstripes delivering understated executive texture.',
    tag: 'Subtle Corporate',
    previewBg: 'repeating-linear-gradient(-45deg, rgba(99,102,241,0.15), rgba(99,102,241,0.15) 1px, transparent 1px, transparent 10px)',
  },
  {
    id: 'warm-studio',
    name: 'Warm Studio Paper & Linen',
    category: 'Minimalist',
    description: 'Mellow warm off-white canvas with gentle neutral amber-slate undertones.',
    tag: 'Calm Ergonomics',
    previewBg: 'linear-gradient(to bottom, #fafaf9, #f5f5f4)',
  },
  {
    id: 'obsidian-contrast',
    name: 'Obsidian High-Contrast Stage',
    category: 'Modern Tech',
    description: 'Deep midnight obsidian framing that makes white data cards visually pop.',
    tag: 'High Contrast',
    previewBg: 'linear-gradient(135deg, #090d16 0%, #111827 100%)',
  },
  {
    id: 'minimal-slate',
    name: 'Pure Minimalist Slate',
    category: 'Minimalist',
    description: 'Flat, distraction-free neutral canvas prioritizing 100% data focus.',
    tag: 'Distraction Free',
    previewBg: '#f8fafc',
  },
];

interface BackgroundLayerProps {
  config: BackgroundConfig;
}

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({ config }) => {
  const { themeId, patternOpacity, showAmbientGlow, animated } = config;
  const opacityFactor = patternOpacity / 100;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden transition-all duration-700"
    >
      {/* 1. Base Canvas Tone */}
      {themeId === 'obsidian-contrast' ? (
        <div className="absolute inset-0 bg-slate-950 transition-colors duration-700" />
      ) : themeId === 'warm-studio' ? (
        <div className="absolute inset-0 bg-[#faf8f5] transition-colors duration-700" />
      ) : (
        <div className="absolute inset-0 bg-slate-50 transition-colors duration-700" />
      )}

      {/* 2. Ambient Lighting Glow Orbs */}
      {showAmbientGlow && themeId !== 'minimal-slate' && (
        <>
          {themeId === 'obsidian-contrast' ? (
            <>
              <div
                className={`absolute -top-40 left-1/4 w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none ${
                  animated ? 'animate-pulse-slow' : ''
                }`}
              />
              <div
                className={`absolute top-1/2 -right-32 w-[550px] h-[550px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none ${
                  animated ? 'animate-float-slow' : ''
                }`}
              />
              <div
                className={`absolute -bottom-40 left-10 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-3xl pointer-events-none ${
                  animated ? 'animate-pulse-slow' : ''
                }`}
              />
            </>
          ) : themeId === 'warm-studio' ? (
            <>
              <div
                className={`absolute -top-40 left-1/3 w-[600px] h-[600px] bg-amber-200/40 rounded-full blur-3xl pointer-events-none ${
                  animated ? 'animate-pulse-slow' : ''
                }`}
              />
              <div
                className={`absolute top-1/3 -right-20 w-[500px] h-[500px] bg-stone-300/30 rounded-full blur-3xl pointer-events-none ${
                  animated ? 'animate-float-slow' : ''
                }`}
              />
            </>
          ) : (
            <>
              {/* Top Center Spotlight */}
              <div
                className={`absolute -top-32 left-1/2 -translate-x-1/2 w-[850px] h-[550px] bg-gradient-to-b from-indigo-200/45 via-blue-100/30 to-transparent rounded-full blur-3xl pointer-events-none ${
                  animated ? 'animate-pulse-slow' : ''
                }`}
              />
              {/* Secondary Corner Highlights */}
              <div
                className={`absolute top-1/4 -left-32 w-[500px] h-[500px] bg-indigo-200/35 rounded-full blur-3xl pointer-events-none ${
                  animated ? 'animate-float-slow' : ''
                }`}
              />
              <div
                className={`absolute bottom-10 -right-32 w-[550px] h-[550px] bg-cyan-200/30 rounded-full blur-3xl pointer-events-none ${
                  animated ? 'animate-pulse-slow' : ''
                }`}
              />
            </>
          )}
        </>
      )}

      {/* 3. Pattern Overlay */}
      {themeId !== 'minimal-slate' && (
        <div
          style={{ opacity: opacityFactor }}
          className={`absolute inset-0 transition-opacity duration-300 ${
            themeId === 'dot-grid-aurora'
              ? 'bg-pattern-dot-grid'
              : themeId === 'blueprint-grid'
              ? 'bg-pattern-blueprint-grid'
              : themeId === 'isometric-cube'
              ? 'bg-pattern-isometric'
              : themeId === 'geometric-hexagons'
              ? 'bg-pattern-hexagons'
              : themeId === 'topographic-waves'
              ? 'bg-pattern-topography'
              : themeId === 'diagonal-lines'
              ? 'bg-pattern-lines-diagonal'
              : ''
          }`}
        />
      )}

      {/* 4. Vignette / Subtle Gradient Depth Veil */}
      {themeId !== 'minimal-slate' && (
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-slate-100/40 pointer-events-none" />
      )}
    </div>
  );
};
