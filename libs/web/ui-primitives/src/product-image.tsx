interface Look {
  shape: 'spirit' | 'wine' | 'can' | 'soda';
  glass: string;
  cap: string;
}

const LOOKS: Record<string, Look> = {
  ron: { shape: 'spirit', glass: '#a5561c', cap: '#3b2413' },
  whisky: { shape: 'spirit', glass: '#c98a2b', cap: '#1f1a17' },
  vodka: { shape: 'spirit', glass: '#cfe0ea', cap: '#8d9aa3' },
  seco: { shape: 'spirit', glass: '#dfe9e2', cap: '#b3261e' },
  vino: { shape: 'wine', glass: '#2c3a24', cap: '#7a1f2b' },
  cerveza: { shape: 'can', glass: '#d9a521', cap: '#c9ced2' },
  mezcladores: { shape: 'soda', glass: '#4a1d12', cap: '#c22b2b' },
};
const TONIC_LOOK: Look = { shape: 'soda', glass: '#cfe3da', cap: '#d8b400' };
const DEFAULT_LOOK: Look = { shape: 'spirit', glass: '#7d8f86', cap: '#3a322d' };

const OUTLINES: Record<Look['shape'], string> = {
  spirit: 'M33 16h14v22c0 6 13 8 13 20v48q0 6-6 6H26q-6 0-6-6V58c0-12 13-14 13-20z',
  wine: 'M34 14h12v30c0 8 11 12 11 26v36q0 6-6 6H29q-6 0-6-6V70c0-14 11-18 11-26z',
  can: 'M24 22h32l4 8v72l-4 8H24l-4-8V30z',
  soda: 'M34 18h12v10c0 8 12 12 12 24 0 8-4 10-4 16s4 8 4 16v22q0 6-6 6H28q-6 0-6-6V84c0-8 4-10 4-16s-4-8-4-16c0-12 12-16 12-24z',
};
const LABEL_COLORS = ['#7a1f2b', '#1f4e79', '#1d5230', '#5b3a8c', '#8a4b08', '#22303c'];

/** Generic first word and the size do not identify the brand. */
const brandOf = (name: string): string =>
  name.replace(/^(cerveza|ron|seco|agua)\s+/i, '').split(' ')[0]?.slice(0, 10).toUpperCase() ?? '';

const colorOf = (text: string): string => {
  const sum = [...text].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return LABEL_COLORS[sum % LABEL_COLORS.length] ?? '#7a1f2b';
};

interface ProductImageProps {
  name: string;
  category: string;
}

/** Illustration drawn from the category and the name: the catalog stores no photos. */
export const ProductImage = ({ name, category }: ProductImageProps) => {
  const look = /t[oó]nica/i.test(name) ? TONIC_LOOK : (LOOKS[category.toLowerCase()] ?? DEFAULT_LOOK);
  const brand = brandOf(name);
  const isCan = look.shape === 'can';
  const labelTop = isCan ? 44 : 66;
  return (
    <svg viewBox="0 0 80 120" className="product-image" aria-hidden="true">
      <ellipse cx="40" cy="113" rx="26" ry="4" fill="#2a1416" opacity=".14" />
      <path d={OUTLINES[look.shape]} fill={look.glass} />
      {isCan ? (
        <path d="M24 22h32l3 6H21zM21 104h38l-3 6H24z" fill={look.cap} />
      ) : (
        <rect x="32" y="8" width="16" height="13" rx="2" fill={look.cap} />
      )}
      <rect x="20" y={labelTop} width="40" height="30" fill="#fffaf0" />
      <rect x="20" y={labelTop} width="40" height="5" fill={colorOf(brand)} />
      <text
        x="40"
        y={labelTop + 20}
        textAnchor="middle"
        fontSize={brand.length > 7 ? 5.5 : 7}
        fontWeight="700"
        fontFamily="Georgia, serif"
        fill={colorOf(brand)}
      >
        {brand}
      </text>
      <path d={isCan ? 'M25 32h5v68h-5z' : 'M26 62h4v44h-4z'} fill="#fff" opacity=".38" />
    </svg>
  );
};
