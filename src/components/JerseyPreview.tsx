import React, { useState } from 'react';
import { RotateCw, Shirt } from 'lucide-react';
import {
  COLLAR_OPTIONS,
  FABRIC_OPTIONS,
  SLEEVE_OPTIONS,
  type CollarType,
  type FabricType,
  type SleeveType,
} from '../shared/types.ts';

interface JerseyPreviewProps {
  collarType: CollarType;
  sleeveType: SleeveType;
  fabricType: FabricType;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  teamName: string;
  logoDataUrl?: string;
  customDesignDataUrl?: string;
  samplePlayerName?: string;
  samplePlayerNumber?: string;
}

export const JerseyPreview: React.FC<JerseyPreviewProps> = ({
  collarType,
  sleeveType,
  fabricType,
  primaryColor,
  secondaryColor,
  accentColor,
  teamName,
  logoDataUrl,
  customDesignDataUrl,
  samplePlayerName,
  samplePlayerNumber,
}) => {
  const [view, setView] = useState<'front' | 'back' | 'custom'>('front');

  const isLightBody = (() => {
    const hex = primaryColor.replace('#', '');
    if (hex.length !== 6) return false;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 180;
  })();

  const textOnBody = isLightBody ? '#0F172A' : '#FFFFFF';
  const collarLabel = COLLAR_OPTIONS.find((c) => c.id === collarType)?.labelBn ?? '';
  const sleeveLabel = SLEEVE_OPTIONS.find((s) => s.id === sleeveType)?.labelBn ?? '';
  const fabricLabel = FABRIC_OPTIONS.find((f) => f.id === fabricType)?.labelBn ?? '';

  const showCustomTab = Boolean(customDesignDataUrl);
  const activeView = view === 'custom' && !showCustomTab ? 'front' : view;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
      {/* Segmented View Toggle */}
      <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setView('front')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'front'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            সামনের দিক
          </button>
          <button
            type="button"
            onClick={() => setView('back')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'back'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            পেছনের দিক
          </button>
          {showCustomTab && (
            <button
              type="button"
              onClick={() => setView('custom')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'custom'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              আপলোড ডিজাইন
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setView(activeView === 'front' ? 'back' : 'front')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="ঘুরিয়ে দেখুন"
        >
          <RotateCw className="w-3.5 h-3.5" />
          ঘুরিয়ে দেখুন
        </button>
      </div>

      {/* Interactive Canvas */}
      <div className="relative bg-slate-50 px-6 py-8 flex items-center justify-center min-h-[380px]">
        {activeView === 'custom' && customDesignDataUrl ? (
          <div className="w-full max-w-[340px] aspect-[4/4] bg-white rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center p-3">
            <img
              src={customDesignDataUrl}
              alt="কাস্টমারের আপলোড করা জার্সি ডিজাইন"
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
        ) : (
          <svg
            viewBox="0 0 360 390"
            className="w-full max-w-[320px] h-auto drop-shadow-md transition-all duration-200"
            role="img"
            aria-label={activeView === 'front' ? 'জার্সির সামনের লাইভ প্রিভিউ' : 'জার্সির পেছনের লাইভ প্রিভিউ'}
          >
            <defs>
              <pattern id="jersey-knit" width="8" height="8" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="0.6" fill={isLightBody ? '#00000010' : '#ffffff14'} />
                <circle cx="6" cy="6" r="0.6" fill={isLightBody ? '#00000010' : '#ffffff14'} />
              </pattern>
            </defs>

            {/* Sleeves */}
            {sleeveType === 'half' && (
              <g>
                {/* Left half sleeve */}
                <path
                  d="M92,72 L30,132 L64,174 L98,136 Z"
                  fill={primaryColor}
                  stroke={accentColor}
                  strokeWidth="1.5"
                />
                <path d="M30,132 L64,174 L72,165 L39,124 Z" fill={secondaryColor} />
                {/* Right half sleeve */}
                <path
                  d="M268,72 L330,132 L296,174 L262,136 Z"
                  fill={primaryColor}
                  stroke={accentColor}
                  strokeWidth="1.5"
                />
                <path d="M330,132 L296,174 L288,165 L321,124 Z" fill={secondaryColor} />
              </g>
            )}

            {sleeveType === 'full' && (
              <g>
                {/* Left full sleeve */}
                <path
                  d="M94,72 L24,142 L14,274 L52,276 L68,162 L98,136 Z"
                  fill={primaryColor}
                  stroke={accentColor}
                  strokeWidth="1.5"
                />
                <path d="M14,264 L52,266 L52,276 L14,274 Z" fill={secondaryColor} />
                <path d="M94,72 L24,142 L34,150 L98,88 Z" fill={secondaryColor} opacity="0.85" />
                {/* Right full sleeve */}
                <path
                  d="M266,72 L336,142 L346,274 L308,276 L292,162 L262,136 Z"
                  fill={primaryColor}
                  stroke={accentColor}
                  strokeWidth="1.5"
                />
                <path d="M346,264 L308,266 L308,276 L346,274 Z" fill={secondaryColor} />
                <path d="M266,72 L336,142 L326,150 L262,88 Z" fill={secondaryColor} opacity="0.85" />
              </g>
            )}

            {/* Torso */}
            <path
              d={
                sleeveType === 'sleeveless'
                  ? 'M116,58 L142,50 Q180,68 218,50 L244,58 L254,126 L264,344 Q180,356 96,344 L106,126 Z'
                  : 'M92,72 L142,50 Q180,68 218,50 L268,72 L262,136 L268,344 Q180,356 92,344 L98,136 Z'
              }
              fill={primaryColor}
              stroke={accentColor}
              strokeWidth="1.5"
            />

            {/* Breathable fabric texture overlay */}
            <path
              d={
                sleeveType === 'sleeveless'
                  ? 'M116,58 L142,50 Q180,68 218,50 L244,58 L254,126 L264,344 Q180,356 96,344 L106,126 Z'
                  : 'M92,72 L142,50 Q180,68 218,50 L268,72 L262,136 L268,344 Q180,356 92,344 L98,136 Z'
              }
              fill="url(#jersey-knit)"
            />

            {/* Side Athletic Stripes */}
            <path
              d="M96,150 L112,150 L108,344 L93,343 Z"
              fill={secondaryColor}
              opacity="0.9"
            />
            <path
              d="M264,150 L248,150 L252,344 L267,343 Z"
              fill={secondaryColor}
              opacity="0.9"
            />

            {/* Bottom hem accent */}
            <path
              d="M92,334 Q180,346 268,334 L268,344 Q180,356 92,344 Z"
              fill={accentColor}
              opacity="0.45"
            />

            {/* Subtle diagonal sheen band on front */}
            {activeView === 'front' && (
              <polygon
                points="100,200 264,110 264,145 98,236"
                fill={secondaryColor}
                opacity="0.16"
              />
            )}

            {/* Collar styles */}
            {collarType === 'round_neck' && (
              <path
                d="M142,50 Q180,86 218,50 L210,46 Q180,74 150,46 Z"
                fill={secondaryColor}
                stroke={accentColor}
                strokeWidth="1"
              />
            )}
            {collarType === 'v_neck' && (
              <path
                d="M140,50 L180,104 L220,50 L210,46 L180,88 L150,46 Z"
                fill={secondaryColor}
                stroke={accentColor}
                strokeWidth="1"
              />
            )}
            {collarType === 'polo' && (
              <g>
                <path
                  d="M140,48 L126,74 L164,84 L180,68 L196,84 L234,74 L220,48 Q180,62 140,48 Z"
                  fill={secondaryColor}
                  stroke={accentColor}
                  strokeWidth="1.2"
                />
                {activeView === 'front' && (
                  <g>
                    <rect x="174" y="70" width="12" height="44" rx="2" fill={secondaryColor} stroke={accentColor} strokeWidth="0.8" />
                    <circle cx="180" cy="82" r="2.2" fill={accentColor} />
                    <circle cx="180" cy="96" r="2.2" fill={accentColor} />
                  </g>
                )}
              </g>
            )}
            {collarType === 'mandarin' && (
              <g>
                <path
                  d="M144,44 Q180,58 216,44 L218,62 Q180,76 142,62 Z"
                  fill={secondaryColor}
                  stroke={accentColor}
                  strokeWidth="1.2"
                />
                {activeView === 'front' && (
                  <line x1="180" y1="68" x2="180" y2="112" stroke={secondaryColor} strokeWidth="2.5" strokeLinecap="round" />
                )}
              </g>
            )}

            {/* Inner neck backing */}
            <path d="M148,49 Q180,66 212,49 Q180,58 148,49 Z" fill="#0F172A" opacity="0.28" />

            {/* Front Details: Crest Logo + Team Name */}
            {activeView === 'front' && (
              <g>
                {/* Left chest crest logo */}
                {logoDataUrl ? (
                  <g>
                    <circle cx="220" cy="140" r="22" fill="#FFFFFF" opacity="0.92" />
                    <image
                      href={logoDataUrl}
                      x="202"
                      y="122"
                      width="36"
                      height="36"
                      preserveAspectRatio="xMidYMid slice"
                    />
                  </g>
                ) : (
                  <g opacity="0.85">
                    <circle cx="220" cy="140" r="16" fill="none" stroke={secondaryColor} strokeWidth="1.5" strokeDasharray="3 2" />
                    <text x="220" y="143" textAnchor="middle" fill={textOnBody} fontSize="8" fontWeight="600">
                      LOGO
                    </text>
                  </g>
                )}

                {/* Team Name / Sponsor Across Chest */}
                <text
                  x="180"
                  y="214"
                  textAnchor="middle"
                  fill={textOnBody}
                  fontSize={teamName.length > 14 ? '16' : '22'}
                  fontWeight="700"
                  style={{ fontFamily: 'Outfit, Hind Siliguri, sans-serif', letterSpacing: '0.04em' }}
                >
                  {teamName.trim() || 'TEAM NAME'}
                </text>
                <rect x="136" y="226" width="88" height="3" rx="1.5" fill={secondaryColor} opacity="0.85" />
                <text
                  x="180"
                  y="246"
                  textAnchor="middle"
                  fill={textOnBody}
                  opacity="0.72"
                  fontSize="10"
                  fontWeight="600"
                >
                  {fabricLabel.split(' ')[0]}
                </text>
              </g>
            )}

            {/* Back Details: Player Name + Number */}
            {activeView === 'back' && (
              <g>
                <text
                  x="180"
                  y="140"
                  textAnchor="middle"
                  fill={textOnBody}
                  fontSize="20"
                  fontWeight="700"
                  style={{ fontFamily: 'Outfit, Hind Siliguri, sans-serif', letterSpacing: '0.08em' }}
                >
                  {(samplePlayerName || teamName || 'PLAYER').toUpperCase().slice(0, 14)}
                </text>
                <text
                  x="180"
                  y="256"
                  textAnchor="middle"
                  fill={textOnBody}
                  fontSize="112"
                  fontWeight="800"
                  style={{ fontFamily: 'Outfit, sans-serif' }}
                >
                  {samplePlayerNumber || '10'}
                </text>
              </g>
            )}
          </svg>
        )}

        {/* Small Uploaded Logo Badge Preview in Corner */}
        {logoDataUrl && activeView !== 'custom' && (
          <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
            <img
              src={logoDataUrl}
              alt="আপলোড করা লোগো"
              className="w-7 h-7 object-contain rounded"
              referrerPolicy="no-referrer"
            />
            <span className="text-[11px] font-medium text-slate-600">লোগো যুক্ত হয়েছে</span>
          </div>
        )}
      </div>

      {/* Clean Unboxed Specs Strip */}
      <div className="px-5 py-3.5 border-t border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
        <Shirt className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
        <span>{collarLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{sleeveLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{fabricLabel}</span>
      </div>
    </div>
  );
};
