// ESLint (flat config) на базе официального eslint-config-expo.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', '.expo/*', 'src/theme/tokens.generated.ts'] },
  {
    rules: {
      // Без ПДн в логах: console в коде приложения запрещён полностью.
      'no-console': 'error',
    },
  },
]);
