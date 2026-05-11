/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  safelist: [
    // dynamic role-color classes assembled at runtime
    { pattern: /^(bg|text|border)-(sage|amber2|slate2|brand)-(50|100|200|400|600|700)$/ },
    'shadow-clay-sage', 'shadow-clay-amber', 'shadow-clay-slate',
  ],
  theme: {
    extend: {
      colors: {
        // Refined, corporate neutrals — warm off-white background, deep ink
        canvas:  '#EEF0F5',
        paper:   '#F7F8FB',
        ink:     '#161A2C',
        muted:   '#5B617A',
        hairline:'#E2E5EE',
        // Three calm role-accent families (muted, professional)
        sage:   { 50: '#EDF3EF', 100: '#DDE8DF', 200: '#B7CDBC', 400: '#6E957C', 600: '#476B56', 700: '#345644' },
        amber2: { 50: '#F5EDDF', 100: '#EDDFC4', 200: '#D8BC8E', 400: '#B58A4C', 600: '#86622F', 700: '#65491E' },
        slate2: { 50: '#E9EDF4', 100: '#D6DDEA', 200: '#A7B5CE', 400: '#6478A0', 600: '#3F5279', 700: '#2C3B5C' },
        // Subtle data-viz accent (rare use)
        brand:  { 50: '#E7EAF5', 200: '#A4ADD2', 400: '#5B68A4', 600: '#384476', 700: '#252F58' },
      },
      fontFamily: {
        sans:    ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        clay:      '26px',
        'clay-sm': '18px',
        'clay-lg': '34px',
      },
      boxShadow: {
        // Claymorphism: outer dual-shadow (light top-left, dark bottom-right) + inset highlights
        'clay':       '10px 10px 28px rgba(74, 84, 122, 0.18), -8px -8px 22px rgba(255, 255, 255, 0.95), inset 1.5px 1.5px 3px rgba(255, 255, 255, 0.9), inset -1.5px -1.5px 4px rgba(74, 84, 122, 0.10)',
        'clay-sm':    '5px 5px 14px rgba(74, 84, 122, 0.14), -4px -4px 12px rgba(255, 255, 255, 0.9), inset 1px 1px 2px rgba(255, 255, 255, 0.85), inset -1px -1px 3px rgba(74, 84, 122, 0.08)',
        'clay-xs':    '3px 3px 8px rgba(74, 84, 122, 0.12), -2px -2px 6px rgba(255, 255, 255, 0.9)',
        'clay-press': 'inset 5px 5px 12px rgba(74, 84, 122, 0.18), inset -3px -3px 8px rgba(255, 255, 255, 0.85)',
        'clay-sage':  '10px 10px 28px rgba(71, 107, 86, 0.22), -8px -8px 22px rgba(255, 255, 255, 0.95), inset 1.5px 1.5px 3px rgba(255, 255, 255, 0.85), inset -1.5px -1.5px 4px rgba(71, 107, 86, 0.12)',
        'clay-amber': '10px 10px 28px rgba(134, 98, 47, 0.20), -8px -8px 22px rgba(255, 255, 255, 0.95), inset 1.5px 1.5px 3px rgba(255, 255, 255, 0.85), inset -1.5px -1.5px 4px rgba(134, 98, 47, 0.12)',
        'clay-slate': '10px 10px 28px rgba(63, 82, 121, 0.22), -8px -8px 22px rgba(255, 255, 255, 0.95), inset 1.5px 1.5px 3px rgba(255, 255, 255, 0.85), inset -1.5px -1.5px 4px rgba(63, 82, 121, 0.12)',
      },
      keyframes: {
        float:   { '0%, 100%': { transform: 'translateY(0) rotate(0deg)' }, '50%': { transform: 'translateY(-10px) rotate(2deg)' } },
        blob:    { '0%, 100%': { transform: 'translate(0,0) scale(1)' }, '33%': { transform: 'translate(30px,-20px) scale(1.05)' }, '66%': { transform: 'translate(-20px,20px) scale(0.97)' } },
        fadeUp:  { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        shimmer: { '0%, 100%': { opacity: '0.65' }, '50%': { opacity: '1' } },
      },
      animation: {
        float:   'float 6s ease-in-out infinite',
        blob:    'blob 22s ease-in-out infinite',
        fadeUp:  'fadeUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) both',
        shimmer: 'shimmer 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
