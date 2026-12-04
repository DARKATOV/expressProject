// Renders the OpenAPI contract with Scalar. Kept out of index.html so the
// API can serve this page under a Content-Security-Policy without inline scripts.
const app = document.getElementById('app')
window.Scalar.createApiReference(app, {
  url: app.dataset.specUrl,
  theme: 'deepSpace',
  darkMode: true,
  showDeveloperTools: 'never',
  agent: { disabled: true },
  metaData: { title: 'Contacts API · Reference' },
})
