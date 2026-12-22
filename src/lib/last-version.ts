const KEY = 'shop_version';

/** Which design the customer used last. */
export const lastVersion = {
  get: () => localStorage.getItem(KEY),
  set: (version: 'v2' | 'v3') => localStorage.setItem(KEY, version),
};
