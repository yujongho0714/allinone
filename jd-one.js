/* 정도 올인원 — 로그인 하나로 (12/31)
   도장 앱마다 로그인 칸 이름이 달라서(출석체크 · 승급심사 · 심사 기록 · 영상함 관리 …) 앱마다 따로 로그인해야 했어요.
   이제 한 앱에서 도장 계정으로 로그인했으면, 같은 브라우저의 다른 도장 앱도 저절로 로그인돼요.
   · 도장 계정(OWNER)만 이어 줘요. 학부모 · 기사님 계정은 절대 안 옮겨요.
   · 어느 앱에서든 [로그아웃]을 누르면 그 전에 한 로그인은 더 이어 주지 않아요.
   · 비밀번호는 다루지 않아요 (파이어베이스가 이 브라우저에 넣어 둔 로그인만 같은 브라우저 안에서 옮겨요).
   쓰는 법: 로그인 확인(onAuthStateChanged) 바로 앞에서  await share(APP모듈, AUTH모듈, auth)
            로그아웃 단추에서  loggedOut() */
const OWNER = 'schp2118@gmail.com', OUT = 'jd_one_out', PROJECT = 'jungdo-attend-c2f06', DB = 'firebaseLocalStorageDb', ST = 'firebaseLocalStorage', TMP = 'jd-one-tmp';
const outAt = () => { try { return +localStorage.getItem(OUT) || 0; } catch (e) { return 0; } };
export function loggedOut() { try { localStorage.setItem(OUT, String(Date.now())); } catch (e) {} }
const open = () => new Promise((ok, no) => { const o = indexedDB.open(DB); o.onsuccess = () => o.result.objectStoreNames.contains(ST) ? ok(o.result) : (o.result.close(), no(new Error('no store'))); o.onerror = () => no(o.error); });
const act = async (mode, fn) => { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction(ST, mode), q = fn(t.objectStore(ST)); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }); } finally { db.close(); } };
const aud = (jwt) => { try { return JSON.parse(atob(String(jwt).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aud; } catch (e) { return ''; } };
/* 앱마다 연결 열쇠(apiKey)가 달라도 같은 도장 서버의 로그인이면 이어 줘요. 다른 서버(게임 · 클라우드) 로그인은 토큰의 aud 로 걸러요 */
export async function share(AP, AU, auth) {
  const run = async () => {
    await auth.authStateReady();
    const { projectId, apiKey, authDomain } = auth.app.options;
    if (auth.currentUser || projectId !== PROJECT) return false;
    const L = (await act('readonly', (s) => s.getAll())).filter((r) => /^firebase:authUser:/.test(r.fbase_key) && r.value && String(r.value.email || '').toLowerCase() === OWNER
      && aud((r.value.stsTokenManager || {}).accessToken) === PROJECT && (+r.value.lastLoginAt || 0) > outAt()).sort((a, b) => (+b.value.lastLoginAt || 0) - (+a.value.lastLoginAt || 0));
    for (const r of L) {
      const key = `firebase:authUser:${apiKey}:${TMP}`; let app = null;
      try {
        await act('readwrite', (s) => s.put({ fbase_key: key, value: { ...r.value, apiKey, appName: TMP } }));
        app = AP.initializeApp({ projectId, apiKey, authDomain }, TMP); const a = AU.getAuth(app); await a.authStateReady();
        if (a.currentUser && !auth.currentUser) { await AU.updateCurrentUser(auth, a.currentUser); return true; }
      } catch (e) { console.warn('[jd-one]', e && (e.code || e.message)); }
      finally { if (app) await AP.deleteApp(app).catch(() => {}); await act('readwrite', (s) => s.delete(key)).catch(() => {}); }
    }
    return false;
  };
  return Promise.race([run().catch(() => false), new Promise((r) => setTimeout(() => r(false), 6000))]);
}
