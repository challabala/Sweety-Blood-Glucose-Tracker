export function normalizeApiBaseUrl(url) {
  const apiRoot = url.replace(/\/+$/, '').replace(/(?:\/api)+$/i, '');
  return `${apiRoot}/api`;
}
