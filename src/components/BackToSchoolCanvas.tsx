import React from 'react';
import type { HostTier, PaperConfig, ThemeId } from '../types/print';
import { POSTER_THEMES, THEME_OPTIONS, type PosterThemePalette } from './posterThemes';

export interface BackToSchoolCanvasProps {
  headlineTop: string;
  badgeText: string;
  headlineBottom: string;
  tagline: string;
  description: string;
  eventDate: string;
  schoolName: string;
  eventTime: string;
  infoLabel: string;
  contactInfo: string;
  showGrid: boolean;
  showDoodles: boolean;
  showIllustration: boolean;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

/**
 * Generate a scalloped starburst circle path using pure cubic Bezier arcs.
 */
function buildScallopedCirclePath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  lobes = 16
): string {
  const pts: string[] = [];
  const totalSteps = lobes * 2;
  for (let i = 0; i < totalSteps; i++) {
    const angle = (i * Math.PI * 2) / totalSteps - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) {
      pts.push(`M ${x.toFixed(2)} ${y.toFixed(2)}`);
    } else {
      const prevAngle = ((i - 1) * Math.PI * 2) / totalSteps - Math.PI / 2;
      const midAngle = (prevAngle + angle) / 2;
      const ctrlR = i % 2 === 1 ? outerR * 1.03 : innerR * 0.99;
      const qx = cx + Math.cos(midAngle) * ctrlR;
      const qy = cy + Math.sin(midAngle) * ctrlR;
      pts.push(`Q ${qx.toFixed(2)} ${qy.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
  const lastAngle = ((totalSteps - 1) * Math.PI * 2) / totalSteps - Math.PI / 2;
  const firstAngle = -Math.PI / 2;
  const wrapMid = (lastAngle + (firstAngle + Math.PI * 2)) / 2;
  const wx = cx + Math.cos(wrapMid) * innerR;
  const wy = cy + Math.sin(wrapMid) * innerR;
  const sx = cx + Math.cos(firstAngle) * outerR;
  const sy = cy + Math.sin(firstAngle) * outerR;
  pts.push(`Q ${wx.toFixed(2)} ${wy.toFixed(2)} ${sx.toFixed(2)} ${sy.toFixed(2)} Z`);
  return pts.join(' ');
}

/**
 * Generate a 5-point star polygon points string.
 */
function buildStarPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const coords: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    coords.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return coords.join(' ');
}

/**
 * Deterministic word wrapper for clean 1-2 line SVG body copy.
 */
function wrapTextLines(raw: string, maxCharsPerLine: number, maxLines = 2): string[] {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        break;
      }
    }
  }

  const remainingStart = lines.reduce((acc, l) => acc + l.split(' ').length, 0);
  if (lines.length < maxLines && current) {
    const remainingWords = words.slice(remainingStart);
    const tail = remainingWords.join(' ');
    if (tail.length > maxCharsPerLine + 4) {
      lines.push(`${tail.slice(0, maxCharsPerLine + 1).trimEnd()}…`);
    } else {
      lines.push(tail);
    }
  }

  return lines.slice(0, maxLines);
}

/**
 * Estimate uppercase advance width in em units for Helvetica/Arial bold/black faces.
 * Accounts for wide glyphs (W, M, O, G, D) so strings like "WELCOME" never exceed bounds.
 */
function estimateUpperTextWidthEm(text: string, weightCushion = 0.03): number {
  const cleaned = text.trim().toUpperCase();
  if (!cleaned) return 1;
  let total = 0;
  for (const ch of cleaned) {
    if (ch === 'W') {
      total += 0.98;
    } else if (ch === 'M') {
      total += 0.88;
    } else if ('OQGD'.includes(ch)) {
      total += 0.78;
    } else if ('HNURBKACVXY'.includes(ch)) {
      total += 0.74;
    } else if ('EFPSTZ'.includes(ch)) {
      total += 0.68;
    } else if ('LJ'.includes(ch)) {
      total += 0.60;
    } else if (ch === 'I') {
      total += 0.34;
    } else if (' -!.:/\'|'.includes(ch)) {
      total += 0.36;
    } else if (ch >= '0' && ch <= '9') {
      total += 0.60;
    } else {
      total += 0.74;
    }
    total += weightCushion;
  }
  return Math.max(0.8, total);
}

/**
 * Compute responsive SVG font size so uppercase strings always stay inside their target width,
 * factoring in per-character widths and letterSpacing.
 */
function fitFontSize(
  text: string,
  maxWidthPt: number,
  maxSize: number,
  minSize: number,
  letterSpacing = 0,
  weightCushion = 0.03
): number {
  const cleaned = text.trim();
  const len = Math.max(1, cleaned.length);
  const emWidth = estimateUpperTextWidthEm(cleaned, weightCushion);
  const availableForGlyphs = Math.max(24, maxWidthPt - Math.max(0, len - 1) * letterSpacing);
  const ideal = availableForGlyphs / emWidth;
  return Math.max(minSize, Math.min(maxSize, Math.round(ideal * 10) / 10));
}

interface BottomSceneProps {
  palette: PosterThemePalette;
  widthPt: number;
  heightPt: number;
}

/**
 * Pure vector bottom scene inspired by the reference Back to School poster:
 * billowing layered clouds, ringing alarm clock, stacked spiral notebooks,
 * giant diagonal pencil, two cheerful waving students with backpacks, and stars.
 */
function BottomClassroomScene({ palette, widthPt, heightPt }: BottomSceneProps) {
  const scale = widthPt / 612;
  const sceneHeight = 278;
  const translateY = heightPt - sceneHeight * scale;
  const strokeW = palette.isLineArt ? 1.5 : 1.3;

  // Notebook spiral ring offsets
  const frontSpiralYs = [132, 144, 156, 168, 180, 192, 204, 216];

  return (
    <g transform={`translate(0, ${translateY.toFixed(2)}) scale(${scale.toFixed(5)})`}>
      {/* Back Cloud Layer */}
      <path
        d="M -10 282 L -10 172 Q 16 146 52 154 Q 82 114 134 128 Q 168 96 218 118 Q 260 98 302 126 Q 348 106 392 134 Q 434 94 484 114 Q 528 96 566 132 Q 594 122 622 146 L 622 282 Z"
        fill={palette.cloudBackFill}
        stroke={palette.isLineArt ? palette.cloudStroke : 'none'}
        strokeWidth={palette.isLineArt ? 1.2 : 0}
      />

      {/* Mid Cloud Layer */}
      <path
        d="M -10 282 L -10 198 Q 22 174 62 184 Q 100 148 152 166 Q 194 140 242 162 Q 290 144 338 172 Q 388 148 438 174 Q 486 144 538 168 Q 578 158 622 184 L 622 282 Z"
        fill={palette.cloudMidFill}
        stroke={palette.isLineArt ? palette.cloudStroke : 'none'}
        strokeWidth={palette.isLineArt ? 1.2 : 0}
      />

      {/* Front Cloud Swell */}
      <path
        d="M -10 282 L -10 232 Q 34 214 82 228 Q 134 202 192 224 Q 252 204 312 228 Q 372 206 436 228 Q 496 204 556 226 Q 590 218 622 232 L 622 282 Z"
        fill={palette.cloudFrontFill}
        stroke={palette.isLineArt ? palette.cloudStroke : 'none'}
        strokeWidth={palette.isLineArt ? 1 : 0}
      />

      {/* Soft Floating Accent Cloud Puffs */}
      <g>
        {/* Left Puff */}
        <path
          d="M 102 178 Q 102 168 112 168 Q 116 158 128 160 Q 138 158 142 168 Q 150 169 150 178 Z"
          fill={palette.puffFill}
          stroke={palette.isLineArt ? palette.cloudStroke : 'none'}
          strokeWidth={palette.isLineArt ? 0.9 : 0}
        />
        {/* Upper-Right Puff */}
        <path
          d="M 416 124 Q 416 116 425 116 Q 430 106 442 108 Q 452 108 456 116 Q 464 117 464 124 Z"
          fill={palette.puffFill}
          stroke={palette.isLineArt ? palette.cloudStroke : 'none'}
          strokeWidth={palette.isLineArt ? 0.9 : 0}
        />
        {/* Bottom-Center Puff */}
        <path
          d="M 306 254 Q 306 242 320 242 Q 326 230 342 232 Q 354 232 360 242 Q 372 243 372 254 Z"
          fill={palette.puffFill}
          stroke={palette.isLineArt ? palette.cloudStroke : 'none'}
          strokeWidth={palette.isLineArt ? 0.9 : 0}
        />
      </g>

      {/* Scattered Stars & Sparkle Dots */}
      <g>
        <polygon
          points={buildStarPoints(182, 160, 8, 3.6)}
          fill={palette.starFill}
          stroke={palette.starStroke}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        <polygon
          points={buildStarPoints(126, 250, 12, 5.4)}
          fill={palette.starFill}
          stroke={palette.starStroke}
          strokeWidth={1}
          strokeLinejoin="round"
        />
        <polygon
          points={buildStarPoints(486, 178, 10, 4.5)}
          fill={palette.starFill}
          stroke={palette.starStroke}
          strokeWidth={0.95}
          strokeLinejoin="round"
        />
        <circle cx={216} cy={244} r={2.2} fill={palette.starFill} />
        <circle cx={386} cy={236} r={2.4} fill={palette.starFill} />
        <circle cx={522} cy={146} r={2.3} fill={palette.starFill} />
        <circle cx={154} cy={144} r={2} fill={palette.starFill} />
      </g>

      {/* Ringing Classic Alarm Clock (Left, cleanly framed inside safe margin) */}
      <g transform="translate(80, 178) rotate(8)">
        {/* Top Handle Arch */}
        <path
          d="M -24 -36 Q 0 -54 24 -36"
          fill="none"
          stroke={palette.clockBell}
          strokeWidth={5.5}
          strokeLinecap="round"
        />
        <path
          d="M -24 -36 Q 0 -54 24 -36"
          fill="none"
          stroke={palette.clockInk}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
        {/* Left & Right Bells */}
        <path
          d="M -38 -22 A 16 14 0 0 1 -10 -34 Z"
          fill={palette.clockBell}
          stroke={palette.clockInk}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <path
          d="M 10 -34 A 16 14 0 0 1 38 -22 Z"
          fill={palette.clockBell}
          stroke={palette.clockInk}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        {/* Bell Clapper */}
        <line
          x1={0}
          y1={-37}
          x2={0}
          y2={-44}
          stroke={palette.clockInk}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx={0} cy={-45} r={3} fill={palette.clockBell} stroke={palette.clockInk} strokeWidth={1.2} />
        {/* Little Feet */}
        <line
          x1={-22}
          y1={30}
          x2={-30}
          y2={42}
          stroke={palette.clockInk}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <line
          x1={22}
          y1={30}
          x2={30}
          y2={42}
          stroke={palette.clockInk}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        {/* Clock Outer Body */}
        <circle
          cx={0}
          cy={0}
          r={37}
          fill={palette.clockBody}
          stroke={palette.clockInk}
          strokeWidth={1.8}
        />
        {/* Inner Dial Face */}
        <circle
          cx={0}
          cy={0}
          r={29}
          fill={palette.clockFace}
          stroke={palette.clockInk}
          strokeWidth={1.4}
        />
        {/* Hour Tick Marks */}
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const inner = deg % 90 === 0 ? 21 : 23.5;
          const outer = 26.5;
          return (
            <line
              key={deg}
              x1={(Math.cos(rad) * inner).toFixed(1)}
              y1={(Math.sin(rad) * inner).toFixed(1)}
              x2={(Math.cos(rad) * outer).toFixed(1)}
              y2={(Math.sin(rad) * outer).toFixed(1)}
              stroke={palette.clockInk}
              strokeWidth={deg % 90 === 0 ? 1.8 : 1}
              strokeLinecap="round"
            />
          );
        })}
        {/* Clock Hands (9:00 / 8:55 energetic angle) */}
        <line
          x1={0}
          y1={0}
          x2={-1}
          y2={-18}
          stroke={palette.clockHands}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        <line
          x1={0}
          y1={0}
          x2={-1}
          y2={-18}
          stroke={palette.clockInk}
          strokeWidth={0.9}
          strokeLinecap="round"
        />
        <line
          x1={0}
          y1={0}
          x2={14}
          y2={11}
          stroke={palette.clockHands}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <line
          x1={0}
          y1={0}
          x2={14}
          y2={11}
          stroke={palette.clockInk}
          strokeWidth={0.8}
          strokeLinecap="round"
        />
        <circle
          cx={0}
          cy={0}
          r={4}
          fill={palette.clockBell}
          stroke={palette.clockInk}
          strokeWidth={1.3}
        />
        {/* Ringing Vibration Lines */}
        <path
          d="M 41 -36 Q 48 -28 45 -18"
          fill="none"
          stroke={palette.clockInk}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
        <path
          d="M 47 -32 Q 52 -25 50 -16"
          fill="none"
          stroke={palette.clockInk}
          strokeWidth={1.1}
          strokeLinecap="round"
        />
        <path
          d="M -41 -36 Q -48 -28 -45 -18"
          fill="none"
          stroke={palette.clockInk}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
      </g>

      {/* Stacked Spiral Notebooks (Right, cleanly inside safe margin) */}
      <g transform="translate(10, 6)">
        {/* Back Golden Notebook */}
        <g transform="translate(534, 174) rotate(-22)">
          <rect
            x={-34}
            y={-42}
            width={68}
            height={88}
            rx={6}
            fill={palette.notebookBack}
            stroke={palette.notebookInk}
            strokeWidth={1.4}
          />
          {[-30, -18, -6, 6, 18, 30].map((ry) => (
            <ellipse
              key={ry}
              cx={-34}
              cy={ry}
              rx={5.5}
              ry={2.8}
              fill="none"
              stroke={palette.notebookSpiral}
              strokeWidth={1.6}
            />
          ))}
        </g>

        {/* Front Coral/Pink Notebook */}
        <g transform="translate(546, 152) rotate(-14)">
          <rect
            x={-35}
            y={-46}
            width={70}
            height={94}
            rx={6}
            fill={palette.notebookFront}
            stroke={palette.notebookInk}
            strokeWidth={1.5}
          />
          {/* Subtle Inner Cover Trim */}
          <rect
            x={-26}
            y={-39}
            width={54}
            height={80}
            rx={3}
            fill="none"
            stroke={palette.notebookInk}
            strokeWidth={0.6}
            strokeDasharray="3 3"
          />
          {/* Title Label Patch */}
          <rect
            x={-17}
            y={-26}
            width={38}
            height={22}
            rx={3}
            fill={palette.notebookLabel}
            stroke={palette.notebookInk}
            strokeWidth={1}
          />
          <line x1={-11} y1={-18} x2={15} y2={-18} stroke={palette.notebookInk} strokeWidth={0.9} />
          <line x1={-11} y1={-11} x2={10} y2={-11} stroke={palette.notebookInk} strokeWidth={0.9} />
          {/* Spiral Wire Rings */}
          {frontSpiralYs.map((absY, idx) => {
            const ry = -38 + idx * 11;
            return (
              <g key={absY}>
                <circle cx={-30} cy={ry} r={2} fill={palette.notebookSpiral} />
                <path
                  d={`M -39 ${ry - 2} C -42 ${ry - 2}, -42 ${ry + 2.5}, -30 ${ry + 1.5}`}
                  fill="none"
                  stroke={palette.notebookSpiral}
                  strokeWidth={1.7}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>
      </g>

      {/* Giant Diagonal Flying Pencil */}
      <g transform="translate(310, 194) rotate(-9.5)">
        {/* Rounded Eraser Tail */}
        <path
          d="M -172 -32 L -138 -32 L -138 32 L -172 32 C -192 32, -196 18, -196 0 C -196 -18, -192 -32, -172 -32 Z"
          fill={palette.bigPencilEraser}
          stroke={palette.bigPencilStroke}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
        {/* Metallic Ferrule Collar */}
        <rect
          x={-144}
          y={-32}
          width={24}
          height={64}
          fill={palette.bigPencilFerrule}
          stroke={palette.bigPencilStroke}
          strokeWidth={strokeW}
        />
        <line
          x1={-136}
          y1={-32}
          x2={-136}
          y2={32}
          stroke={palette.bigPencilStroke}
          strokeWidth={1}
        />
        <line
          x1={-128}
          y1={-32}
          x2={-128}
          y2={32}
          stroke={palette.bigPencilStroke}
          strokeWidth={1}
        />

        {/* Hexagonal Pencil Body — 3 Clean Flat Facets */}
        <rect
          x={-120}
          y={-32}
          width={236}
          height={20}
          fill={palette.bigPencilTop}
          stroke={palette.bigPencilStroke}
          strokeWidth={strokeW}
        />
        <rect
          x={-120}
          y={-12}
          width={236}
          height={24}
          fill={palette.bigPencilMid}
          stroke={palette.bigPencilStroke}
          strokeWidth={strokeW}
        />
        <rect
          x={-120}
          y={12}
          width={236}
          height={20}
          fill={palette.bigPencilBottom}
          stroke={palette.bigPencilStroke}
          strokeWidth={strokeW}
        />

        {/* Sharpened Wood Cone */}
        <path
          d="M 116 -32 Q 123 -22 116 -12 Q 123 0 116 12 Q 123 22 116 32 L 198 0 Z"
          fill={palette.bigPencilWood}
          stroke={palette.bigPencilStroke}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />

        {/* Graphite Tip */}
        <path
          d="M 164 -13.5 Q 168 0 164 13.5 L 198 0 Z"
          fill={palette.bigPencilTip}
          stroke={palette.bigPencilStroke}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
      </g>

      {/* Cheerful Student 1 (Girl Riding Left-Center of Giant Pencil) */}
      <g transform="translate(242, 126)">
        {/* Back Pigtails */}
        <ellipse
          cx={-26}
          cy={-10}
          rx={12}
          ry={17}
          transform="rotate(24, -26, -10)"
          fill={palette.girlHair}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />
        <ellipse
          cx={24}
          cy={-12}
          rx={11}
          ry={16}
          transform="rotate(-24, 24, -12)"
          fill={palette.girlHair}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />
        {/* Backpack Peeking Behind Left */}
        <rect
          x={-34}
          y={20}
          width={22}
          height={32}
          rx={9}
          transform="rotate(14, -23, 36)"
          fill={palette.girlBag}
          stroke={palette.kidInk}
          strokeWidth={1.4}
        />
        {/* Left & Right Waving Arms */}
        <path
          d="M -18 28 L -48 -4 L -40 -12 L -10 18 Z"
          fill={palette.girlShirt}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <circle
          cx={-48}
          cy={-10}
          r={7.5}
          fill={palette.girlSkin}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />
        <path
          d="M 14 24 L 44 -8 L 52 0 L 22 32 Z"
          fill={palette.girlShirt}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <circle
          cx={50}
          cy={-6}
          r={7.5}
          fill={palette.girlSkin}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />

        {/* Dangling Legs & Sneakers (Seated on Pencil) */}
        <path
          d="M -2 68 L 26 92 L 19 100 L -9 76 Z"
          fill={palette.girlSkin}
          stroke={palette.kidInk}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <path
          d="M 12 64 L 38 84 L 32 92 L 6 72 Z"
          fill={palette.girlSkin}
          stroke={palette.kidInk}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        {/* Sneakers */}
        <ellipse
          cx={28}
          cy={98}
          rx={10}
          ry={5.5}
          transform="rotate(-24, 28, 98)"
          fill={palette.girlShoe}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />
        <ellipse
          cx={40}
          cy={89}
          rx={10}
          ry={5.5}
          transform="rotate(-24, 40, 89)"
          fill={palette.girlShoe}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />

        {/* Torso Shirt */}
        <path
          d="M -19 20 Q 0 14 19 20 L 21 50 L -21 50 Z"
          fill={palette.girlShirt}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        {/* Backpack Straps */}
        <path
          d="M -13 20 Q -16 34 -12 48"
          fill="none"
          stroke={palette.girlBag}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d="M 12 20 Q 15 34 11 48"
          fill="none"
          stroke={palette.girlBag}
          strokeWidth={4}
          strokeLinecap="round"
        />
        {/* Pleated Skirt */}
        <path
          d="M -21 48 L 21 48 L 31 74 Q 15 80 0 76 Q -15 80 -31 74 Z"
          fill={palette.girlSkirt}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <line x1={-9} y1={50} x2={-14} y2={75} stroke={palette.kidInk} strokeWidth={0.8} />
        <line x1={2} y1={50} x2={2} y2={75} stroke={palette.kidInk} strokeWidth={0.8} />
        <line x1={12} y1={50} x2={17} y2={74} stroke={palette.kidInk} strokeWidth={0.8} />

        {/* Ears */}
        <circle cx={-26} cy={-4} r={5.5} fill={palette.girlSkin} stroke={palette.kidInk} strokeWidth={1.2} />
        <circle cx={26} cy={-4} r={5.5} fill={palette.girlSkin} stroke={palette.kidInk} strokeWidth={1.2} />
        {/* Head */}
        <ellipse
          cx={0}
          cy={-6}
          rx={25}
          ry={24}
          fill={palette.girlSkin}
          stroke={palette.kidInk}
          strokeWidth={1.5}
        />
        {/* Hair Crown & Scalloped Bangs */}
        <path
          d="M -25 -10 C -25 -32, 25 -32, 25 -10 C 20 -18, 12 -18, 8 -12 C 4 -20, -4 -20, -8 -12 C -12 -18, -20 -18, -25 -10 Z"
          fill={palette.girlHair}
          stroke={palette.kidInk}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        {/* Joyful Curved Eyes */}
        <path
          d="M -13 -4 Q -9 -9 -5 -4"
          fill="none"
          stroke={palette.kidInk}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <path
          d="M 5 -4 Q 9 -9 13 -4"
          fill="none"
          stroke={palette.kidInk}
          strokeWidth={2}
          strokeLinecap="round"
        />
        {/* Rosy Cheeks */}
        <ellipse cx={-15} cy={3} rx={4.5} ry={2.8} fill={palette.cheekFill} />
        <ellipse cx={15} cy={3} rx={4.5} ry={2.8} fill={palette.cheekFill} />
        {/* Big Happy Smile */}
        <path
          d="M -8 4 Q 0 15 8 4 Z"
          fill={palette.mouthFill}
          stroke={palette.kidInk}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      </g>

      {/* Cheerful Student 2 (Boy Riding Center-Right of Giant Pencil) */}
      <g transform="translate(348, 108)">
        {/* Yellow Backpack Behind Left */}
        <rect
          x={-37}
          y={20}
          width={24}
          height={36}
          rx={10}
          transform="rotate(10, -25, 38)"
          fill={palette.boyBag}
          stroke={palette.kidInk}
          strokeWidth={1.4}
        />
        {/* Right Waving Arm Up High */}
        <path
          d="M 14 20 L 42 -18 L 51 -11 L 23 28 Z"
          fill={palette.boySkin}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <circle
          cx={49}
          cy={-17}
          r={7.5}
          fill={palette.boySkin}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />
        {/* Sleeve for Right Arm */}
        <path
          d="M 12 18 L 28 0 L 36 8 L 20 26 Z"
          fill={palette.boyShirt}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />

        {/* Seated Legs & Trousers */}
        <path
          d="M -18 58 L 24 88 L 15 99 L -26 69 Z"
          fill={palette.boyPants}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <path
          d="M 4 56 L 34 78 L 26 88 L -4 66 Z"
          fill={palette.boyPants}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        {/* Sneakers */}
        <ellipse
          cx={27}
          cy={97}
          rx={11}
          ry={5.8}
          transform="rotate(-22, 27, 97)"
          fill={palette.boyShoe}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />
        <ellipse
          cx={38}
          cy={86}
          rx={10.5}
          ry={5.5}
          transform="rotate(-22, 38, 86)"
          fill={palette.boyShoe}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />

        {/* Torso Shirt */}
        <path
          d="M -21 20 Q 0 14 21 20 L 22 60 L -22 60 Z"
          fill={palette.boyShirt}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        {/* Backpack Straps */}
        <path
          d="M -14 20 Q -18 38 -14 55"
          fill="none"
          stroke={palette.boyBag}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <path
          d="M 13 20 Q 17 38 13 55"
          fill="none"
          stroke={palette.boyBag}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        {/* Left Stabilizing Arm Reaching Down to Pencil */}
        <path
          d="M -14 30 L 12 66 L 20 60 L -4 24 Z"
          fill={palette.boySkin}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <circle
          cx={17}
          cy={65}
          r={6}
          fill={palette.boySkin}
          stroke={palette.kidInk}
          strokeWidth={1.3}
        />
        {/* Short Left Sleeve */}
        <path
          d="M -20 22 L -4 20 L -2 36 L -18 40 Z"
          fill={palette.boyShirt}
          stroke={palette.kidInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />

        {/* Curly Hair Cloud */}
        <g fill={palette.boyHair} stroke={palette.kidInk} strokeWidth={1.2}>
          <circle cx={-20} cy={-20} r={10} />
          <circle cx={-8} cy={-28} r={11} />
          <circle cx={8} cy={-28} r={11} />
          <circle cx={20} cy={-20} r={10} />
          <circle cx={-25} cy={-8} r={8} />
          <circle cx={25} cy={-8} r={8} />
        </g>

        {/* Ears */}
        <circle cx={-25} cy={-2} r={5.5} fill={palette.boySkin} stroke={palette.kidInk} strokeWidth={1.2} />
        <circle cx={25} cy={-2} r={5.5} fill={palette.boySkin} stroke={palette.kidInk} strokeWidth={1.2} />
        {/* Head */}
        <ellipse
          cx={0}
          cy={-4}
          rx={24}
          ry={23}
          fill={palette.boySkin}
          stroke={palette.kidInk}
          strokeWidth={1.5}
        />
        {/* Top Curl Overlap */}
        <path
          d="M -22 -14 Q -14 -24 -4 -17 Q 4 -26 14 -18 Q 22 -22 23 -11 Q 12 -14 0 -13 Q -12 -14 -22 -14 Z"
          fill={palette.boyHair}
        />
        {/* Bright Expressive Eyes */}
        <circle cx={-8.5} cy={-4} r={2.8} fill={palette.kidInk} />
        <circle cx={9.5} cy={-4} r={2.8} fill={palette.kidInk} />
        <circle cx={-7.5} cy={-5} r={0.9} fill="#FFFFFF" />
        <circle cx={10.5} cy={-5} r={0.9} fill="#FFFFFF" />
        {/* Eyebrows */}
        <path d="M -13 -11 Q -8.5 -14 -4 -11" fill="none" stroke={palette.kidInk} strokeWidth={1.5} strokeLinecap="round" />
        <path d="M 5 -11 Q 9.5 -14 14 -11" fill="none" stroke={palette.kidInk} strokeWidth={1.5} strokeLinecap="round" />
        {/* Rosy Cheeks */}
        <ellipse cx={-15} cy={4} rx={4.2} ry={2.6} fill={palette.cheekFill} />
        <ellipse cx={16} cy={4} rx={4.2} ry={2.6} fill={palette.cheekFill} />
        {/* Cheerful Open Smile */}
        <path
          d="M -7 5 Q 1 16 9 5 Z"
          fill={palette.mouthFill}
          stroke={palette.kidInk}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

export function BackToSchoolCanvas({
  headlineTop,
  badgeText,
  headlineBottom,
  tagline,
  description,
  eventDate,
  schoolName,
  eventTime,
  infoLabel,
  contactInfo,
  showGrid,
  showDoodles,
  showIllustration,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: BackToSchoolCanvasProps) {
  const palette = POSTER_THEMES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const centerX = widthPt / 2;
  const safeW = widthPt - marginPt * 2;
  const isA4 = paper.id === 'a4';

  // Clean vertical composition anchors (auto-centers cleanly when illustration is hidden)
  const verticalLift = showIllustration ? (isA4 ? 18 : 0) : isA4 ? 112 : 92;
  const row1Y = 148 + verticalLift;
  const row2Y = 264 + verticalLift;
  const taglineY = 336 + verticalLift;
  const descStartY = 364 + verticalLift;
  const pillY = 398 + verticalLift;
  const infoY = pillY + 60;

  // Sanitized display strings
  const topWord = (headlineTop.trim() || 'BACK').toUpperCase();
  const badgeWord = badgeText.trim().toUpperCase();
  const bottomWord = (headlineBottom.trim() || 'SCHOOL').toUpperCase();
  const displayTagline = (tagline.trim() || 'GET READY FOR A FRESH START!').toUpperCase();
  const descLines = wrapTextLines(
    description || 'New adventures, new friends, and endless learning opportunities await!',
    isA4 ? 62 : 66,
    2
  );
  const displayDate = (eventDate.trim() || 'SEP 02').toUpperCase();
  const displaySchool = (schoolName.trim() || 'OAKRIDGE ELEMENTARY SCHOOL').toUpperCase();
  const displayTime = (eventTime.trim() || '9:00 AM').toUpperCase();
  const displayInfoLabel = infoLabel.trim();
  const displayContact = contactInfo.trim();

  // Dynamic headline sizing with generous clearance from safe margins & side doodles
  const hasBadge = badgeWord.length > 0;
  const row1MaxTotalW = safeW - 104;
  const badgeGap = 18;
  // Two-pass sizing so badge diameter scales proportionally with the top headline height
  const provisionalTopSize = fitFontSize(
    topWord,
    hasBadge ? row1MaxTotalW - 92 : safeW - 84,
    90,
    34,
    1.5,
    0.04
  );
  const badgeRadius = hasBadge
    ? Math.round(Math.max(30, Math.min(39, provisionalTopSize * 0.45)))
    : 0;
  const topMaxWidth = hasBadge
    ? row1MaxTotalW - (badgeRadius * 2 + badgeGap)
    : safeW - 84;
  const topFontSize = fitFontSize(topWord, topMaxWidth, 90, 32, 1.5, 0.04);
  const estimatedTopTextW = Math.min(
    topMaxWidth,
    estimateUpperTextWidthEm(topWord, 0.04) * topFontSize +
      Math.max(0, topWord.length - 1) * 1.5
  );
  const row1TotalW = hasBadge
    ? estimatedTopTextW + badgeGap + badgeRadius * 2
    : estimatedTopTextW;
  const topWordCenterX = hasBadge
    ? centerX - row1TotalW / 2 + estimatedTopTextW / 2
    : centerX;
  const row1DisplayY = row1Y + Math.round((90 - topFontSize) * 0.25);
  const badgeCx = centerX + row1TotalW / 2 - badgeRadius;
  const badgeCy = row1DisplayY - topFontSize * 0.35;
  const badgeFontSize = fitFontSize(
    badgeWord || 'TO',
    badgeRadius * 1.38,
    Math.min(28, Math.round(badgeRadius * 0.76)),
    12,
    0.5,
    0.04
  );
  const badgePath = buildScallopedCirclePath(
    badgeCx,
    badgeCy,
    badgeRadius,
    badgeRadius - Math.max(3.4, badgeRadius * 0.115),
    16
  );

  const bottomFontSize = fitFontSize(bottomWord, safeW - 96, 90, 34, 2, 0.04);
  const taglineFontSize = fitFontSize(displayTagline, safeW - 28, 21, 11.5, 0.9, 0.02);

  // 3-Pill Event Details Strip geometry (strictly inside 36pt safe margins)
  const stripX = marginPt + 6;
  const stripW = safeW - 12;
  const pillGap = isA4 ? 12 : 14;
  const sidePillW = isA4 ? 108 : 114;
  const centerPillW = stripW - sidePillW * 2 - pillGap * 2;
  const pillH = 34;
  const pillRx = pillH / 2;

  const leftPillX = stripX;
  const centerPillX = leftPillX + sidePillW + pillGap;
  const rightPillX = centerPillX + centerPillW + pillGap;

  const leftPillFont = fitFontSize(displayDate, sidePillW - 22, 13, 8.5, 0.6, 0.02);
  const centerPillFont = fitFontSize(displaySchool, centerPillW - 28, 13.5, 8.5, 0.6, 0.02);
  const rightPillFont = fitFontSize(displayTime, sidePillW - 22, 13, 8.5, 0.6, 0.02);

  // Graph grid coordinates
  const gridSpacing = 24;
  const verticalGridXs: number[] = [];
  for (let gx = gridSpacing; gx < widthPt; gx += gridSpacing) {
    verticalGridXs.push(gx);
  }
  const horizontalGridYs: number[] = [];
  for (let gy = gridSpacing; gy < heightPt; gy += gridSpacing) {
    horizontalGridYs.push(gy);
  }

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  return (
    <div
      className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
    >
      <svg
        ref={(el) => onRegisterSvg(0, el)}
        xmlns="http://www.w3.org/2000/svg"
        width={widthPt}
        height={heightPt}
        viewBox={`0 0 ${widthPt} ${heightPt}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        role="img"
        aria-label={`${topWord} ${badgeWord} ${bottomWord} poster preview`}
      >
        {/* Full-bleed flat sheet background */}
        <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

        {/* Optional Subtle Graph Grid Background */}
        {showGrid ? (
          <g>
            {verticalGridXs.map((gx) => (
              <line
                key={`vx-${gx}`}
                x1={gx}
                y1={0}
                x2={gx}
                y2={heightPt}
                stroke={palette.gridStroke}
                strokeWidth={0.65}
              />
            ))}
            {horizontalGridYs.map((gy) => (
              <line
                key={`hy-${gy}`}
                x1={0}
                y1={gy}
                x2={widthPt}
                y2={gy}
                stroke={palette.gridStroke}
                strokeWidth={0.65}
              />
            ))}
          </g>
        ) : null}

        {/* Optional Floating Classroom Doodles */}
        {showDoodles ? (
          <g>
            {/* Top-Right Paper Airplane + Dashed Trail & Tiny Heart */}
            <g transform={`translate(${(widthPt - 102).toFixed(1)}, ${(row1Y - 94).toFixed(1)})`}>
              <polygon
                points="0,0 56,16 32,25"
                fill={palette.planeLight}
                stroke={palette.planeStroke}
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
              <polygon
                points="0,0 32,25 40,40 24,27"
                fill={palette.planeDark}
                stroke={palette.planeStroke}
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
              <polygon
                points="0,0 40,40 44,24"
                fill={palette.planeLight}
                stroke={palette.planeStroke}
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
              <path
                d="M 52 24 C 70 30, 74 52, 62 66 C 54 74, 42 70, 42 62"
                fill="none"
                stroke={palette.trailStroke}
                strokeWidth={1.1}
                strokeDasharray="3.2 3.2"
                strokeLinecap="round"
              />
              {/* Tiny Trail Heart */}
              <path
                d="M 38 62 C 35 58, 30 61, 34 65 L 38 69 L 42 65 C 46 61, 41 58, 38 62 Z"
                fill="none"
                stroke={palette.trailStroke}
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
            </g>

            {/* Left-Upper 8-Ray Golden Starburst */}
            <g transform={`translate(${(marginPt + 24).toFixed(1)}, ${(row1Y + 12).toFixed(1)})`}>
              <line x1={-16} y1={0} x2={16} y2={0} stroke={palette.starburstStroke} strokeWidth={5.2} strokeLinecap="round" />
              <line x1={0} y1={-16} x2={0} y2={16} stroke={palette.starburstStroke} strokeWidth={5.2} strokeLinecap="round" />
              <line x1={-11.5} y1={-11.5} x2={11.5} y2={11.5} stroke={palette.starburstStroke} strokeWidth={5.2} strokeLinecap="round" />
              <line x1={-11.5} y1={11.5} x2={11.5} y2={-11.5} stroke={palette.starburstStroke} strokeWidth={5.2} strokeLinecap="round" />
            </g>

            {/* Right-Mid Playful Loop Swirl */}
            <path
              d={`M ${(widthPt - 88).toFixed(1)} ${(row1Y + 26).toFixed(1)} C ${(widthPt - 54).toFixed(1)} ${(row1Y + 24).toFixed(1)}, ${(widthPt - 48).toFixed(1)} ${(row1Y + 62).toFixed(1)}, ${(widthPt - 64).toFixed(1)} ${(row1Y + 72).toFixed(1)} C ${(widthPt - 78).toFixed(1)} ${(row1Y + 80).toFixed(1)}, ${(widthPt - 82).toFixed(1)} ${(row1Y + 46).toFixed(1)}, ${(widthPt - 34).toFixed(1)} ${(row1Y + 42).toFixed(1)}`}
              fill="none"
              stroke={palette.swirlStroke}
              strokeWidth={4.2}
              strokeLinecap="round"
            />

            {/* Left-Mid Paper Airplane + Loop Trail */}
            <g transform={`translate(${(marginPt + 12).toFixed(1)}, ${(row2Y - 34).toFixed(1)})`}>
              <polygon
                points="10,0 38,44 18,36"
                fill={palette.planeLight}
                stroke={palette.planeStroke}
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
              <polygon
                points="10,0 18,36 12,48 0,34"
                fill={palette.planeDark}
                stroke={palette.planeStroke}
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
              <path
                d="M 12 52 C 16 74, 52 74, 62 56"
                fill="none"
                stroke={palette.trailStroke}
                strokeWidth={1.1}
                strokeDasharray="3.2 3.2"
                strokeLinecap="round"
              />
              <path
                d="M 62 50 C 59 46, 54 49, 58 53 L 62 57 L 66 53 C 70 49, 65 46, 62 50 Z"
                fill="none"
                stroke={palette.trailStroke}
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
            </g>

            {/* Lower-Right Cute Smiling Miniature Pencil + Graphite Doodle */}
            <g transform={`translate(${(widthPt - 66).toFixed(1)}, ${(row2Y + 26).toFixed(1)})`}>
              <g transform="rotate(30)">
                {/* Eraser */}
                <rect
                  x={-11}
                  y={-34}
                  width={22}
                  height={14}
                  rx={5}
                  fill={palette.miniPencilEraser}
                  stroke={palette.planeStroke}
                  strokeWidth={1.1}
                />
                {/* Cute Face on Eraser */}
                <circle cx={-3.5} cy={-27.5} r={1.1} fill={palette.planeStroke} />
                <circle cx={3.5} cy={-27.5} r={1.1} fill={palette.planeStroke} />
                <path
                  d="M -2.2 -25 Q 0 -23 2.2 -25"
                  fill="none"
                  stroke={palette.planeStroke}
                  strokeWidth={1}
                  strokeLinecap="round"
                />
                {/* Ferrule */}
                <rect
                  x={-11}
                  y={-22}
                  width={22}
                  height={6}
                  fill={palette.miniPencilFerrule}
                  stroke={palette.planeStroke}
                  strokeWidth={1}
                />
                {/* Pencil Body */}
                <rect
                  x={-11}
                  y={-16}
                  width={22}
                  height={36}
                  fill={palette.miniPencilBody}
                  stroke={palette.planeStroke}
                  strokeWidth={1.1}
                />
                <line x1={-3.5} y1={-16} x2={-3.5} y2={20} stroke={palette.miniPencilStripe} strokeWidth={1.2} />
                <line x1={3.5} y1={-16} x2={3.5} y2={20} stroke={palette.miniPencilStripe} strokeWidth={1.2} />
                {/* Wood Cone & Graphite Tip */}
                <polygon
                  points="-11,20 11,20 0,38"
                  fill={palette.miniPencilWood}
                  stroke={palette.planeStroke}
                  strokeWidth={1.1}
                  strokeLinejoin="round"
                />
                <polygon points="-4,31 4,31 0,38" fill={palette.miniPencilTip} />
              </g>
              {/* Curly Graphite Doodle Trail */}
              <path
                d="M -24 34 C -32 42, -44 38, -40 30 C -36 24, -29 29, -35 37 C -41 44, -52 40, -50 32"
                fill="none"
                stroke={palette.miniPencilTrail}
                strokeWidth={1.4}
                strokeLinecap="round"
              />
            </g>
          </g>
        ) : null}

        {/* Hero Title Lockup — Row 1: Top Headline + Optional Scalloped Badge */}
        <g>
          {/* Crisp Offset Shadow (Flat Vector — Zero SVG Filter) */}
          <text
            x={topWordCenterX + Math.max(2.8, topFontSize * 0.048)}
            y={row1DisplayY + Math.max(3, topFontSize * 0.052)}
            fill={palette.headlineTopShadow}
            fontFamily={palette.displayFont}
            fontSize={topFontSize}
            fontWeight={900}
            letterSpacing={1.5}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {topWord}
          </text>
          {/* Main Top Headline */}
          <text
            x={topWordCenterX}
            y={row1DisplayY}
            fill={palette.headlineTopFill}
            stroke={palette.headlineTopStroke}
            strokeWidth={palette.isLineArt ? 2.4 : 2}
            strokeLinejoin="round"
            fontFamily={palette.displayFont}
            fontSize={topFontSize}
            fontWeight={900}
            letterSpacing={1.5}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {topWord}
          </text>

          {/* Scalloped Circular Badge ("TO") */}
          {hasBadge ? (
            <g>
              <path
                d={badgePath}
                fill={palette.badgeFill}
                stroke={palette.badgeStroke}
                strokeWidth={palette.isLineArt ? 1.8 : 1.2}
                strokeLinejoin="round"
              />
              <text
                x={badgeCx}
                y={badgeCy + badgeFontSize * 0.36}
                transform={`rotate(-8, ${badgeCx.toFixed(1)}, ${badgeCy.toFixed(1)})`}
                fill={palette.badgeTextFill}
                fontFamily={palette.displayFont}
                fontSize={badgeFontSize}
                fontWeight={900}
                letterSpacing={0.5}
                textAnchor="middle"
                dominantBaseline="alphabetic"
              >
                {badgeWord}
              </text>
            </g>
          ) : null}
        </g>

        {/* Hero Title Lockup — Row 2: Bottom Headline */}
        <g>
          <text
            x={centerX + 4.5}
            y={row2Y + 5}
            fill={palette.headlineBottomShadow}
            fontFamily={palette.displayFont}
            fontSize={bottomFontSize}
            fontWeight={900}
            letterSpacing={2}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {bottomWord}
          </text>
          <text
            x={centerX}
            y={row2Y}
            fill={palette.headlineBottomFill}
            stroke={palette.headlineBottomStroke}
            strokeWidth={palette.isLineArt ? 2.6 : 2.1}
            strokeLinejoin="round"
            fontFamily={palette.displayFont}
            fontSize={bottomFontSize}
            fontWeight={900}
            letterSpacing={2}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {bottomWord}
          </text>
        </g>

        {/* Bold Tagline & Supporting Copy */}
        <text
          x={centerX}
          y={taglineY}
          fill={palette.taglineFill}
          fontFamily={palette.displayFont}
          fontSize={taglineFontSize}
          fontWeight={800}
          letterSpacing={0.9}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {displayTagline}
        </text>

        {descLines.map((line, index) => (
          <text
            key={index}
            x={centerX}
            y={descStartY + index * 17}
            fill={palette.descriptionFill}
            fontFamily={palette.bodyFont}
            fontSize={12.5}
            fontWeight={400}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {line}
          </text>
        ))}

        {/* 3-Pill Event Details Strip (Date · School/Venue · Time) */}
        <g>
          {/* Left Pill — Date */}
          <rect
            x={leftPillX}
            y={pillY}
            width={sidePillW}
            height={pillH}
            rx={pillRx}
            fill={palette.pillLeftFill}
            stroke={palette.pillStroke}
            strokeWidth={1.35}
          />
          <text
            x={leftPillX + sidePillW / 2}
            y={pillY + pillH / 2 + leftPillFont * 0.36}
            fill={palette.pillLeftText}
            fontFamily={palette.displayFont}
            fontSize={leftPillFont}
            fontWeight={700}
            letterSpacing={0.6}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {displayDate}
          </text>

          {/* Center Wide Pill — School / Event Venue */}
          <rect
            x={centerPillX}
            y={pillY}
            width={centerPillW}
            height={pillH}
            rx={pillRx}
            fill={palette.pillCenterFill}
            stroke={palette.pillStroke}
            strokeWidth={1.35}
          />
          <text
            x={centerPillX + centerPillW / 2}
            y={pillY + pillH / 2 + centerPillFont * 0.36}
            fill={palette.pillCenterText}
            fontFamily={palette.displayFont}
            fontSize={centerPillFont}
            fontWeight={700}
            letterSpacing={0.6}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {displaySchool}
          </text>

          {/* Right Pill — Start Time */}
          <rect
            x={rightPillX}
            y={pillY}
            width={sidePillW}
            height={pillH}
            rx={pillRx}
            fill={palette.pillRightFill}
            stroke={palette.pillStroke}
            strokeWidth={1.35}
          />
          <text
            x={rightPillX + sidePillW / 2}
            y={pillY + pillH / 2 + rightPillFont * 0.36}
            fill={palette.pillRightText}
            fontFamily={palette.displayFont}
            fontSize={rightPillFont}
            fontWeight={700}
            letterSpacing={0.6}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            {displayTime}
          </text>
        </g>

        {/* Contact / More Information Line */}
        {displayInfoLabel || displayContact ? (
          <g>
            {displayInfoLabel ? (
              <text
                x={stripX + 4}
                y={infoY}
                fill={palette.infoLabelFill}
                fontFamily={palette.bodyFont}
                fontSize={12}
                fontWeight={500}
                textAnchor="start"
                dominantBaseline="alphabetic"
              >
                {displayInfoLabel}
              </text>
            ) : null}
            {displayContact ? (
              <text
                x={stripX + stripW - 4}
                y={infoY}
                fill={palette.contactFill}
                fontFamily={palette.metaFont}
                fontSize={12}
                fontWeight={600}
                textAnchor="end"
                dominantBaseline="alphabetic"
              >
                {displayContact}
              </text>
            ) : null}
          </g>
        ) : null}

        {/* Optional Bottom Classroom Scene Illustration */}
        {showIllustration ? (
          <BottomClassroomScene palette={palette} widthPt={widthPt} heightPt={heightPt} />
        ) : (
          /* Minimal clean accent divider when bottom illustration is toggled off */
          <g>
            <line
              x1={centerX - 64}
              y1={infoY + 40}
              x2={centerX + 64}
              y2={infoY + 40}
              stroke={palette.pillStroke}
              strokeWidth={1.2}
              strokeDasharray="4 4"
            />
            <polygon
              points={buildStarPoints(centerX, infoY + 40, 6.5, 3)}
              fill={palette.starFill}
              stroke={palette.starStroke}
              strokeWidth={1}
            />
          </g>
        )}

        {/* Conditional Free-Tier Footer Watermark (ONLY Free theme when host tier !== 'pro') */}
        {showFreeWatermark ? (
          <text
            x={centerX}
            y={heightPt - 13}
            fill={palette.watermarkFill}
            fontFamily={palette.bodyFont}
            fontSize={8}
            fontWeight={400}
            letterSpacing={0.45}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            PrintReadyTool.com
          </text>
        ) : null}
      </svg>
    </div>
  );
}
