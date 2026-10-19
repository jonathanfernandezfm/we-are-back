// Lets views request a re-render for local UI state without importing main.js.
let renderFn = () => {};
export const setRender = (fn) => { renderFn = fn; };
export const refresh = (opts) => renderFn(opts);
