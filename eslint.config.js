const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*']),
  expoConfig,
  // These run in Node, not in the app bundle, so env vars are not inlined.
  { files: ['scripts/**'], rules: { 'expo/no-env-var-destructuring': 'off' } },
]);
