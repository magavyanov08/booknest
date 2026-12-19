import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'docs/'] },
  js.configs.recommended,
  {
    files: ['js/**/*.js', 'drills/**/*.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: globals.browser,
    },
    rules: {
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: 'error',
    },
  },
  {
    files: ['js/lib/**/*.js'],
    rules: {
      'no-param-reassign': ['error', { props: true }],
      'no-restricted-globals': ['error', 'document', 'window', 'localStorage', 'location'],
    },
  },
  {
    files: ['js/theme.js'],
    languageOptions: { sourceType: 'script' },
  },
  {
    files: ['tests/**/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module',
      globals: globals.node,
    },
  },
];
