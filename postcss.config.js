// Vite runs PostCSS on every CSS file. postcss-custom-media turns the breakpoint names
// from src/styles/media.css (generated from tokens.json) into plain media queries:
//   @media (--desktop) { ... }  ->  @media (min-width: 1024px) { ... }
import customMedia from 'postcss-custom-media';

export default {
  plugins: [customMedia()],
};
