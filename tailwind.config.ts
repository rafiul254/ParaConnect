import type { Config } from 'tailwindcss';

// ParaConnect palette — taken from the brand plate:
//   Emerald  #0F5C45  (brand-700)   ·   White  #FFFFFF   ·   Tangerine #F28C28 (amber-500)
// "stone" is re-tuned to a warm, green-tinted ink so greys never look generic.
const brand = {
  50: '#EEF6F2', 100: '#D6EAE0', 200: '#AED5C4', 300: '#7FBBA2', 400: '#4A9C7C',
  500: '#258062', 600: '#14694F', 700: '#0F5C45', 800: '#0B4936', 900: '#07372A', 950: '#04241B',
};

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand,
        emerald: brand,
        amber: {
          50: '#FFF5E8', 100: '#FDE6C8', 200: '#FBD0A0', 300: '#F8B56A', 400: '#F5A042',
          500: '#F28C28', 600: '#D9731A', 700: '#B35913', 800: '#8A4410', 900: '#66320D',
        },
        stone: {
          50: '#F8F6EF', 100: '#F0EDE2', 200: '#E3DFD0', 300: '#CCC8B7', 400: '#8E9B94',
          500: '#5E6F68', 600: '#4A5B54', 700: '#36463F', 800: '#22312B', 900: '#10241D',
        },
        cream: '#FAF6EC',
        paper: '#F3EEDF',
      },
      fontFamily: {
        sans: ['"Hind Siliguri"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', '"Noto Serif Bengali"', 'Georgia', 'serif'],
      },
      borderRadius: {
        xl: '0.5rem',
        '2xl': '0.75rem',
        '3xl': '1.25rem',
      },
      boxShadow: {
        soft: '0 1px 0 rgba(7,55,42,0.05), 0 2px 10px rgba(7,55,42,0.06)',
        card: '0 2px 0 rgba(7,55,42,0.06), 0 14px 30px rgba(7,55,42,0.12)',
        stamp: '4px 4px 0 0 #07372A',
        'stamp-orange': '4px 4px 0 0 #F28C28',
      },
    },
  },
  plugins: [],
};

export default config;
