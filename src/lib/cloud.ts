// סנכרון לענן: התחברות עם Google ושמירת כל הנתונים ב-Firestore,
// כך שהמחשב והטלפון רואים אותה התקדמות.
import { firebaseConfig } from '../firebase-config';
import type { PageRecord, SettingRecord } from './db';
import { getState, mergePages, mergeSettings, setCloudPusher, setState } from './store';

type FB = {
  auth: import('firebase/auth').Auth;
  fs: typeof import('firebase/firestore');
  authMod: typeof import('firebase/auth');
  db: import('firebase/firestore').Firestore;
};
let fb: FB | null = null;
let unsubs: (() => void)[] = [];

export const cloudAvailable = !!firebaseConfig;

async function load(): Promise<FB> {
  if (fb) return fb;
  const [{ initializeApp }, authMod, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  const app = initializeApp(firebaseConfig!);
  const auth = authMod.getAuth(app);
  auth.languageCode = 'he';
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache() });
  fb = { auth, authMod, fs, db };
  return fb;
}

function pagesCol(uid: string) {
  return fb!.fs.collection(fb!.db, 'users', uid, 'pages');
}
function settingsCol(uid: string) {
  return fb!.fs.collection(fb!.db, 'users', uid, 'settings');
}

async function writePages(uid: string, recs: PageRecord[]) {
  const { fs, db } = fb!;
  for (let i = 0; i < recs.length; i += 400) {
    const batch = fs.writeBatch(db);
    for (const r of recs.slice(i, i + 400)) batch.set(fs.doc(pagesCol(uid), r.key), r);
    await batch.commit();
  }
}

export async function pushAll(recs: PageRecord[]) {
  const u = getState().user;
  if (!fb || !u || !recs.length) return;
  await writePages(u.uid, recs);
}

async function startSync(uid: string) {
  const { fs } = fb!;
  setState({ sync: 'connecting' });
  try {
    // 1. מיזוג ראשוני: מה שבענן ומה שבמכשיר
    const [pSnap, sSnap] = await Promise.all([fs.getDocs(pagesCol(uid)), fs.getDocs(settingsCol(uid))]);
    const remotePages = pSnap.docs.map((d) => d.data() as PageRecord);
    const { localNewer } = await mergePages(remotePages);
    await writePages(uid, localNewer);
    const localSettingsNewer = await mergeSettings(sSnap.docs.map((d) => d.data() as SettingRecord));
    for (const s of localSettingsNewer) await fs.setDoc(fs.doc(settingsCol(uid), s.key), s);

    // 2. שינויים מהמכשיר נשלחים מיד לענן
    setCloudPusher({
      page: (rec) => void fs.setDoc(fs.doc(pagesCol(uid), rec.key), rec).catch(() => setState({ sync: 'error' })),
      setting: (rec) => void fs.setDoc(fs.doc(settingsCol(uid), rec.key), rec).catch(() => setState({ sync: 'error' })),
    });

    // 3. שינויים ממכשיר אחר מגיעים בזמן אמת
    unsubs.push(
      fs.onSnapshot(pagesCol(uid), { includeMetadataChanges: true }, (snap) => {
        const changed = snap.docChanges().filter((c) => c.type !== 'removed').map((c) => c.doc.data() as PageRecord);
        if (changed.length) void mergePages(changed);
        setState({ sync: snap.metadata.fromCache && !navigator.onLine ? 'offline' : 'synced' });
      }, () => setState({ sync: 'error' })),
      fs.onSnapshot(settingsCol(uid), (snap) => {
        void mergeSettings(snap.docs.map((d) => d.data() as SettingRecord));
      }),
    );
    setState({ sync: 'synced' });
  } catch (e) {
    console.error(e);
    setState({ sync: 'error' });
  }
}

function stopSync() {
  unsubs.forEach((u) => u());
  unsubs = [];
  setCloudPusher(null);
}

export async function initCloud() {
  setState({ cloudAvailable });
  if (!cloudAvailable) return;
  const { auth, authMod } = await load();
  try {
    await authMod.getRedirectResult(auth);
  } catch (e) {
    console.error(e);
    setState({ authError: authErrorText(e) });
  } finally {
    sessionStorage.removeItem('signing-in');
    setState({ signingIn: false });
  }
  authMod.onAuthStateChanged(auth, (u) => {
    stopSync();
    if (u) {
      setState({ user: { uid: u.uid, name: u.displayName, email: u.email, photo: u.photoURL } });
      void startSync(u.uid);
    } else {
      setState({ user: null, sync: 'local' });
    }
  });
}

/** האם זה טלפון/טאבלט או אפליקציה מותקנת – שם חלון קופץ לא אמין, ולכן עוברים לדף מלא */
function preferRedirect() {
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  );
}

export function authErrorText(e: unknown): string {
  const code = (e as { code?: string }).code ?? '';
  if (code.includes('network')) return 'אין חיבור לאינטרנט. בדוק את החיבור ונסה שוב.';
  if (code.includes('unauthorized-domain')) return 'הכתובת הזאת לא מורשית להתחברות. פתח את האפליקציה בכתובת hashas-sheli-5836.web.app.';
  if (code.includes('web-storage-unsupported') || code.includes('disallowed')) return 'הדפדפן הזה חוסם התחברות. פתח את הקישור ישירות ב-Chrome (ולא מתוך וואטסאפ או מייל).';
  return `ההתחברות נכשלה (${code || (e as Error)?.message || 'שגיאה לא ידועה'}). נסה שוב.`;
}

/** התחברות עם Google. נקראת ישירות מלחיצת המשתמש. */
export function signIn(): Promise<void> {
  setState({ authError: null, signingIn: true });
  if (!fb) {
    // עוד לא נטען – טוענים ומעבירים לדף ההתחברות
    return load().then(({ auth, authMod }) => {
      sessionStorage.setItem('signing-in', '1');
      return authMod.signInWithRedirect(auth, new authMod.GoogleAuthProvider());
    });
  }
  const { auth, authMod } = fb;
  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  if (preferRedirect()) {
    sessionStorage.setItem('signing-in', '1');
    return authMod.signInWithRedirect(auth, provider).catch((e) => {
      setState({ authError: authErrorText(e), signingIn: false });
    });
  }
  // במחשב: חלון קופץ, שנפתח מיד בלחיצה (בלי המתנה לפני) כדי שהדפדפן לא יחסום אותו
  return authMod.signInWithPopup(auth, provider).then(
    () => setState({ signingIn: false }),
    (e) => {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        sessionStorage.setItem('signing-in', '1');
        return authMod.signInWithRedirect(auth, provider);
      }
      setState({ signingIn: false });
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setState({ authError: authErrorText(e) });
      }
    },
  );
}

export async function signOut() {
  if (!fb) return;
  await fb.authMod.signOut(fb.auth);
}
