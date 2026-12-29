import plugin from 'tailwindcss/plugin';

// Where the page has its side panels. Everywhere else it has the phone layout: the body on top and one panel
// below, which also suits a tablet held upright. src/index.css and src/lib/layout.ts use the same sizes.
const RAILS = '(min-width: 1024px), (min-width: 768px) and (orientation: landscape)';
const PHONE = '(max-width: 767.98px), (max-width: 1023.98px) and (orientation: portrait)';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        atlas: {
          paper: '#F4F0E6',
          canvasTop: '#F8F5EE',
          canvasBot: '#EAE3D4',
          panel: '#FBF9F4',
          panelSoft: '#EFEAE0',
          border: '#D9D1C1',
          ink: '#1E1C18',
          muted: '#5D574C',
          ochre: '#B47409',
          ochreLink: '#9C5E05',
          teal: '#0F766E',
          artery: '#C53644',
          vein: '#2F65AA',
          muscle: '#B05B5C',
          bone: '#DFD5C2',
          nerve: '#C98508',
        },
      },
      fontFamily: {
        serif: ['"Iowan Old Style"', '"Palatino Linotype"', 'Georgia', 'Cambria', 'serif'],
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [
    plugin(({ addVariant }) => {
      addVariant('rails', `@media ${RAILS}`);
      addVariant('phone', `@media ${PHONE}`);
    }),
  ],
};
