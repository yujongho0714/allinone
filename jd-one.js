/* 정도 올인원 — 로그인 하나로 (12/31)
   도장 앱마다 로그인 칸 이름이 달라서(출석체크 · 승급심사 · 심사 기록 · 영상함 관리 …) 앱마다 따로 로그인해야 했어요.
   이제 한 앱에서 도장 계정으로 로그인했으면, 같은 브라우저의 다른 도장 앱도 저절로 로그인돼요.
   · 도장 계정(OWNER)만 이어 줘요. 학부모 · 기사님 계정은 절대 안 옮겨요.
   · 어느 앱에서든 [로그아웃]을 누르면 그 전에 한 로그인은 더 이어 주지 않아요.
   · 비밀번호는 다루지 않아요 (파이어베이스가 이 브라우저에 넣어 둔 로그인만 같은 브라우저 안에서 옮겨요).
   쓰는 법: 로그인 확인(onAuthStateChanged) 바로 앞에서  await share(APP모듈, AUTH모듈, auth)
            로그아웃 단추에서  loggedOut() */
const OWNER = 'schp2118@gmail.com', OUT = 'jd_one_out', PROJECT = 'jungdo-attend-c2f06';
const NAMES = ['[DEFAULT]', 'attend', 'exams', 'admin', 'buslist'];
const outAt = () => { try { return +localStorage.getItem(OUT) || 0; } catch (e) { return 0; } };
export function loggedOut() { try { localStorage.setItem(OUT, String(Date.now())); } catch (e) {} }
export async function share(AP, AU, auth) {
  const run = async () => {
    await auth.authStateReady();
    if (auth.currentUser || auth.app.options.projectId !== PROJECT) return false;
    const { projectId, apiKey, authDomain } = auth.app.options;
    for (const n of NAMES) {
      if (n === auth.app.name) continue;
      let app = AP.getApps().find((a) => a.name === n); const mine = !app;
      try {
        if (app && app.options.apiKey !== apiKey) continue;
        app = app || AP.initializeApp({ projectId, apiKey, authDomain }, n === '[DEFAULT]' ? undefined : n);
        const a = AU.getAuth(app); await a.authStateReady(); const u = a.currentUser;
        if (u && String(u.email || '').toLowerCase() === OWNER && +new Date(u.metadata.lastSignInTime || 0) > outAt() && !auth.currentUser) { await AU.updateCurrentUser(auth, u); return true; }
      } catch (e) { console.warn('[jd-one]', n, e && (e.code || e.message)); }
      finally { if (mine && app) AP.deleteApp(app).catch(() => {}); }
    }
    return false;
  };
  return Promise.race([run().catch(() => false), new Promise((r) => setTimeout(() => r(false), 6000))]);
}
