/* ALL Vistorias — camada de dados local (IndexedDB). Tudo fica no próprio aparelho. */
const DB = (() => {
  let db;
  const NAME = 'all-vistorias', VER = 2;
  function open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = e => {
        const d = e.target.result;
        const ensure = (name, key, index) => {
          const store = d.objectStoreNames.contains(name)
            ? e.target.transaction.objectStore(name)
            : d.createObjectStore(name, { keyPath: key });
          if (index && !store.indexNames.contains(index)) store.createIndex(index, index);
        };
        ensure('obras', 'id');
        ensure('vistorias', 'id', 'obraId');
        ensure('fotos', 'id', 'vistoriaId');
        ensure('videos', 'id', 'vistoriaId');
        ensure('emissoes', 'id', 'vistoriaId');
        ensure('settings', 'key');
      };
      r.onblocked = () => { if (typeof window !== 'undefined') window.alert('Feche as outras abas do ALL Vistorias e recarregue esta página para atualizar o armazenamento.'); };
      r.onsuccess = () => { db = r.result; db.onversionchange = () => db.close(); res(); };
      r.onerror = () => rej(r.error);
    });
  }
  const st = (s, m = 'readonly') => db.transaction(s, m).objectStore(s);
  const w = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  return {
    open, uid,
    all: s => w(st(s).getAll()),
    get: (s, id) => w(st(s).get(id)),
    put: (s, o) => w(st(s, 'readwrite').put(o)),
    del: (s, id) => w(st(s, 'readwrite').delete(id)),
    by: (s, idx, v) => w(st(s).index(idx).getAll(v)),
    putBatch(entries) {
      return new Promise((resolve, reject) => {
        if (!entries.length) return resolve();
        const names = [...new Set(entries.map(x => x.store))];
        const tx = db.transaction(names, 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Falha na gravação.'));
        tx.onabort = () => reject(tx.error || new Error('Gravação cancelada.'));
        for (const x of entries) tx.objectStore(x.store).put(x.value);
      });
    },
    async getSetting(k, def) { const r = await w(st('settings').get(k)); return r ? r.value : def; },
    setSetting: (k, value) => w(st('settings', 'readwrite').put({ key: k, value })),
    async delVistoria(id) {
      for (const f of await this.by('fotos', 'vistoriaId', id)) await this.del('fotos', f.id);
      for (const v of await this.by('videos', 'vistoriaId', id)) await this.del('videos', v.id);
      await this.del('vistorias', id);
    },
    async delObra(id) {
      for (const v of await this.by('vistorias', 'obraId', id)) await this.delVistoria(v.id);
      await this.del('obras', id);
    },
    async nextSeq(ano) {
      const k = 'seq-' + ano; const n = (await this.getSetting(k, 0)) + 1;
      await this.setSetting(k, n); return n;
    }
  };
})();
