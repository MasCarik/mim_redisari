/* Compatibility for existing exact Supabase callbacks and old bookmarks.
   No external target, token logging, storage, or network requests. */
(() => {
  'use strict';
  const hash = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  const authKeys = ['access_token', 'refresh_token', 'error', 'error_description', 'code', 'token_hash'];
  const callback = authKeys.some(key => hash.has(key) || query.has(key));
  if (callback) {
    const target = '/portal/ppdb.html' + location.search + location.hash;
    history.replaceState(null, '', location.pathname);
    location.replace(target);
  } else {
    const target = { '#ppdb': '/portal/ppdb.html', '#panduan': '/portal/panduan.html', '#roadmap': '/edu/' }[location.hash];
    if (target) location.replace(target);
  }
})();
