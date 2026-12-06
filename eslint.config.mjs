export default [
  {
    files: ['**/*.{js,jsx}'],
    ignores: ['client/dist/**'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
];
