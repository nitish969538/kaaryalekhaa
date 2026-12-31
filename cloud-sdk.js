/* The parts of Firebase this app uses, from Google's own address. sw.js keeps a copy for offline use. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, onSnapshot, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

export function connect(config) {
  // A name of its own keeps this app's sign-in and saved copy apart from other apps on the same github.io address
  const app = initializeApp(config, 'kaaryalekhaa'), auth = getAuth(app);
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  return {
    user: () => new Promise((ok, no) => { const stop = onAuthStateChanged(auth, u => { setTimeout(() => stop()); ok(u); }, no); }),
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    // Everything must have reached Firebase before the copy in this browser is removed
    async signOut() {
      await Promise.race([waitForPendingWrites(db), new Promise((_, no) => setTimeout(() => no({ code: 'unsaved' }), 5000))]);
      await signOut(auth); await terminate(db); await clearIndexedDbPersistence(db).catch(() => {});
    },
    list(uid, kind) {
      const all = collection(db, 'kaarya', uid, kind);
      return {
        put: (id, v) => v ? setDoc(doc(all, id), v) : deleteDoc(doc(all, id)),
        watch: (next, fail) => onSnapshot(all, { includeMetadataChanges: true }, next, fail)
      };
    }
  };
}
