// Keeps native and developer builds unchanged; the published web shell is explicitly selected.
module.exports = ({ config }) => process.env.EXPO_PUBLIC_APP_MODE === 'public-shell'
  ? { ...config, experiments: { ...config.experiments, baseUrl: '/app.student-agency' } }
  : config;
