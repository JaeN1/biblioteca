// Red sobre Firebase: Auth (anónima para todos, usuario y contraseña para admins) + Realtime Database.
import { initializeApp } from 'firebase/app';
import {
  getAuth, initializeAuth, browserSessionPersistence, signInAnonymously, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, connectAuthEmulator,
} from 'firebase/auth';
import {
  getDatabase, ref, get, set, update, remove, onValue, runTransaction,
  onDisconnect, serverTimestamp, connectDatabaseEmulator,
} from 'firebase/database';

export const USER_DOMAIN = 'biblioteca.local';
export const toEmail = (u) => (u.includes('@') ? u.trim() : `${u.trim().toLowerCase()}@${USER_DOMAIN}`);

export async function createFirebaseNet(config, { emulatorHost } = {}) {
  const app = initializeApp(config);
  // ?pestana → cada pestaña es un usuario distinto (útil para probar con varios jugadores en un navegador)
  const perTab = new URLSearchParams(location.search).has('pestana');
  const auth = perTab ? initializeAuth(app, { persistence: browserSessionPersistence }) : getAuth(app);
  const db = getDatabase(app);
  if (emulatorHost) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    connectDatabaseEmulator(db, emulatorHost, 9000);
  }

  const user = await new Promise((resolve, reject) => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) { unsub(); resolve(u); } else signInAnonymously(auth).catch(reject);
    }, reject);
  });

  const r = (path) => ref(db, path);
  let memberName = null;
  if (!user.isAnonymous) {
    try { memberName = (await get(r(`members/${user.uid}`))).val(); } catch { memberName = null; }
  }

  return {
    mode: emulatorHost ? 'emulator' : 'firebase',
    uid: user.uid,
    member: !!memberName,
    memberName: typeof memberName === 'string' ? memberName : '',
    stamp: () => serverTimestamp(),
    get: async (path) => (await get(r(path))).val(),
    set: (path, value) => set(r(path), value),
    update: (updates) => update(ref(db), updates),
    remove: (path) => remove(r(path)),
    subscribe(path, cb, onError) {
      return onValue(r(path), (snap) => cb(snap.val()), (err) => { console.error('[red]', path, err); onError?.(err); });
    },
    async transaction(path, fn) {
      const res = await runTransaction(r(path), (cur) => fn(cur ?? null));
      return { committed: res.committed, value: res.snapshot.val() };
    },
    // Marca `online` en un nodo existente (jugador de una sala) y lo apaga al desconectarse
    presenceOnline(path) {
      const unsub = onValue(r('.info/connected'), (snap) => {
        if (snap.val() !== true) return;
        onDisconnect(r(path)).update({ online: false })
          .then(() => update(r(path), { online: true })).catch((e) => console.warn('[presencia]', e));
      });
      return () => { unsub(); onDisconnect(r(path)).cancel().catch(() => {}); };
    },
    // Crea una entrada que desaparece al desconectarse (lista de conectados de la biblioteca)
    presenceEntry(path, value) {
      let current = value;
      const unsub = onValue(r('.info/connected'), (snap) => {
        if (snap.val() !== true) return;
        onDisconnect(r(path)).remove().then(() => set(r(path), { ...current, at: serverTimestamp() }))
          .catch((e) => console.warn('[presencia]', e));
      });
      return {
        update(patch) { current = { ...current, ...patch }; return update(r(path), patch).catch(() => {}); },
        stop() { unsub(); onDisconnect(r(path)).cancel().catch(() => {}); return remove(r(path)).catch(() => {}); },
      };
    },
    // Cambiar de identidad recarga la página para empezar limpio
    async login(userName, pass) {
      await signInWithEmailAndPassword(auth, toEmail(userName), pass);
      location.reload();
    },
    async logout() {
      await signOut(auth);
      location.reload();
    },
  };
}
