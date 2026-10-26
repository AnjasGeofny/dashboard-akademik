import { UserRound, Venus, Mars } from 'lucide-react';

// Warna avatar per gender, dari palet resmi sekolah di src/index.css
const toneByGender = {
  L: 'bg-primary-50 text-primary border-primary-100',
  P: 'bg-gold-100 text-amber-800 border-amber-200',
  N: 'bg-primary-50 text-text-secondary border-border',
};

// Warna simbol gender pada badge pojok (badge selalu latar putih kartu)
const symbolTone = { L: 'text-primary', P: 'text-amber-800' };
const genderSymbol = { L: Mars, P: Venus };

const sizeStyle = {
  sm: { box: 'h-9 w-9', icon: 17, badge: false },
  md: { box: 'h-11 w-11', icon: 24, badge: { box: 'h-5 w-5', icon: 11 } },
  lg: { box: 'h-14 w-14', icon: 30, badge: { box: 'h-6 w-6', icon: 13 } },
};

/**
 * Avatar placeholder siswa. Siluet orang sama untuk semua, dibedakan lewat
 * `student.gender` ('L'/'P'): laki-laki bernuansa biru primary dengan simbol
 * Mars, perempuan bernuansa gold dengan simbol Venus. Data tanpa gender
 * tampil netral abu-abu tanpa simbol, jadi tidak salah diasumsikan.
 */
export default function StudentAvatar({ student, size = 'md' }) {
  const gender = student?.gender === 'P' ? 'P' : student?.gender === 'L' ? 'L' : null;
  const tone = toneByGender[gender || 'N'];
  const { box, icon, badge } = sizeStyle[size];
  const Symbol = gender ? genderSymbol[gender] : null;

  return (
    <span className={`relative flex ${box} shrink-0 items-center justify-center rounded-full border ${tone}`}>
      <UserRound size={icon} strokeWidth={2} aria-hidden="true" />
      {badge && Symbol && (
        <span
          className={`absolute -right-1 -top-1 flex ${badge.box} items-center justify-center rounded-full bg-card border border-border`}
        >
          <Symbol size={badge.icon} strokeWidth={2.5} className={symbolTone[gender]} aria-hidden="true" />
        </span>
      )}
      {gender && <span className="sr-only">{gender === 'P' ? 'Perempuan' : 'Laki-laki'}</span>}
    </span>
  );
}
