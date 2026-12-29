// Served to every installed plugin as /autocv.js. It defines window.autocv, the PluginHost
// described in src/plugins/api.ts, on top of messages exchanged with the application.
(() => {
  const pending = new Map();
  const listeners = { change: new Set(), export: new Set() };
  let lastId = 0;

  const call = (method, ...args) =>
    new Promise((resolve, reject) => {
      lastId += 1;
      pending.set(lastId, { resolve, reject });
      window.parent.postMessage({ autocv: 'call', id: lastId, method, args }, '*');
    });

  window.addEventListener('message', ({ source, data }) => {
    if (source !== window.parent || !data) return;
    if (data.autocv === 'event') listeners[data.event]?.forEach((listener) => listener(data.detail));
    const request = data.autocv === 'result' && pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error));
    else request.resolve(data.value);
  });

  window.autocv = {
    storage: { load: () => call('storage.load'), save: (value) => call('storage.save', value) },
    getResume: () => call('getResume'),
    getTargets: () => call('getTargets'),
    openView: (view) => void call('openView', view),
    on(event, listener) {
      listeners[event].add(listener);
      return () => listeners[event].delete(listener);
    },
  };
})();
