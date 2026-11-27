import { useEffect, useState } from 'react';

interface VegetableVisualProps {
  imageUrl?: string;
  illustrationKey?: string;
  nameBn: string;
  className?: string;
}

function BotanicalIllustration({ kind, label }: { kind: string; label: string }) {
  switch (kind) {
    case 'chili':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#F2F4F1" />
          <ellipse cx="160" cy="188" rx="88" ry="14" fill="#E3E7E2" />
          <g transform="translate(86, 62) rotate(-14)">
            <path
              d="M28 52 C68 24, 134 26, 174 52 C140 76, 72 80, 28 52 Z"
              fill="#2E7D32"
              stroke="#1B4D20"
              strokeWidth="2.5"
            />
            <path d="M28 52 C16 48, 12 36, 18 28" fill="none" stroke="#1B4D20" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M62 46 C94 38, 128 40, 150 50" fill="none" stroke="#66BB6A" strokeWidth="3" strokeLinecap="round" />
          </g>
          <g transform="translate(68, 108) rotate(8)">
            <path
              d="M26 42 C72 16, 146 20, 192 48 C152 72, 74 74, 26 42 Z"
              fill="#1B5E3A"
              stroke="#123D25"
              strokeWidth="2.5"
            />
            <path d="M26 42 C14 40, 8 30, 12 20" fill="none" stroke="#123D25" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M66 36 C104 30, 142 33, 166 44" fill="none" stroke="#4CAF50" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'coriander':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#F2F4F1" />
          <ellipse cx="160" cy="192" rx="82" ry="12" fill="#E3E7E2" />
          <path d="M160 184 C158 148, 140 112, 114 82" stroke="#2E6F40" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M160 184 C162 142, 162 104, 162 66" stroke="#1B5E3A" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M160 184 C164 148, 184 114, 210 86" stroke="#2E6F40" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="108" cy="76" r="24" fill="#3C8D52" opacity="0.92" />
          <circle cx="132" cy="96" r="20" fill="#2E7D32" opacity="0.92" />
          <circle cx="162" cy="60" r="28" fill="#1B5E3A" opacity="0.95" />
          <circle cx="192" cy="94" r="22" fill="#3C8D52" opacity="0.92" />
          <circle cx="214" cy="78" r="22" fill="#4CA163" opacity="0.9" />
          <circle cx="160" cy="106" r="24" fill="#2E7D32" opacity="0.92" />
          <rect x="144" y="152" width="32" height="10" rx="4" fill="#B58E58" stroke="#8C6A3E" strokeWidth="2" />
        </svg>
      );
    case 'lalshak':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#F2F4F1" />
          <ellipse cx="160" cy="192" rx="84" ry="12" fill="#E3E7E2" />
          <path d="M160 184 C150 144, 134 112, 110 74" stroke="#8E243B" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M160 184 C160 142, 160 100, 160 56" stroke="#78192F" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M160 184 C172 144, 190 112, 212 78" stroke="#8E243B" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M160 44 C188 64, 188 106, 160 124 C132 106, 132 64, 160 44 Z" fill="#9E2A45" />
          <path d="M108 62 C134 74, 136 112, 114 132 C88 118, 86 80, 108 62 Z" fill="#B23A56" />
          <path d="M214 66 C236 84, 232 120, 206 134 C184 114, 188 78, 214 66 Z" fill="#8C223B" />
          <path d="M160 54 L160 118" stroke="#E295A8" strokeWidth="2" strokeLinecap="round" />
          <rect x="145" y="154" width="30" height="10" rx="4" fill="#B58E58" stroke="#8C6A3E" strokeWidth="2" />
        </svg>
      );
    case 'lau':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#F2F4F1" />
          <ellipse cx="162" cy="186" rx="94" ry="14" fill="#E3E7E2" />
          <g transform="translate(54, 70) rotate(-6)">
            <path
              d="M36 46 C52 22, 92 24, 118 32 C152 42, 196 28, 212 58 C224 82, 206 114, 166 112 C122 110, 92 94, 52 88 C26 84, 22 66, 36 46 Z"
              fill="#7CB368"
              stroke="#4B7A3B"
              strokeWidth="2.5"
            />
            <path d="M34 56 C20 52, 14 42, 20 34" fill="none" stroke="#4B7A3B" strokeWidth="4" strokeLinecap="round" />
            <path d="M84 48 C126 54, 164 48, 190 62" fill="none" stroke="#A7D494" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          </g>
        </svg>
      );
    case 'masala':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#F5F3EE" />
          <ellipse cx="160" cy="184" rx="94" ry="14" fill="#E6E0D5" />
          <path d="M88 134 C88 176, 232 176, 232 134 Z" fill="#C97B2B" stroke="#8C4E12" strokeWidth="2.5" />
          <ellipse cx="160" cy="134" rx="72" ry="18" fill="#E3A328" stroke="#8C4E12" strokeWidth="2.5" />
          <path d="M112 132 C136 96, 184 96, 208 132 Z" fill="#D98A1C" />
          <circle cx="144" cy="122" r="5" fill="#B5382A" />
          <circle cx="168" cy="116" r="4.5" fill="#6E3B18" />
          <circle cx="182" cy="126" r="5" fill="#4B6E3A" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" role="img" aria-label={label}>
          <rect width="320" height="240" fill="#F2F4F1" />
          <ellipse cx="160" cy="186" rx="80" ry="12" fill="#E3E7E2" />
          <circle cx="136" cy="134" r="42" fill="#2E7D32" opacity="0.88" />
          <circle cx="186" cy="126" r="38" fill="#1B5E3A" opacity="0.92" />
          <path d="M160 88 C166 64, 184 54, 198 58" fill="none" stroke="#1B5E3A" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
  }
}

export function VegetableVisual({
  imageUrl,
  illustrationKey = 'seasonal',
  nameBn,
  className = '',
}: VegetableVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={nameBn}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return <BotanicalIllustration kind={illustrationKey} label={nameBn} />;
}
