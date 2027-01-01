
import plugin from 'tailwindcss/plugin';

// Where the page has its side panels.
const RAILS = '(min-width: 1024px), (min-width: 768px) and (orientation: landscape)';
const PHONE = '(max-width: 767.98px), (max-width: 1023.98px) and (orientation: portrait)';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        atlas: {
          // StudyHub Zim interface palette
          paper: '#FFFFFF',
          canvasTop: '#FFFFFF',
          canvasBot: '#F1F3F5',
          panel: '#FFFFFF',
          panelSoft: '#F5F6F7',
          border: '#E1E4E8',
          ink: '#111827',
          muted: '#6B7280',
          ochre: '#1F2937',
          ochreLink: '#111827',

          // Anatomical colours: preserved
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
