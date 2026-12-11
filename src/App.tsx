import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Compass,
  Github,
  Globe2,
  LogOut,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  getRedirectResult,
  GithubAuthProvider,
  RecaptchaVerifier,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithPhoneNumber,
  signInWithRedirect,
  signOut,
  type ConfirmationResult,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query as firestoreQuery,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db, GoogleAuthProvider, isFirebaseConfigured } from "./firebase";

const suggestions = ["오늘의 날씨", "서울 가볼 만한 곳", "여행 준비 체크리스트"];

function App() {
  const [query, setQuery] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"email" | "phone">("email");
  const [emailMode, setEmailMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [recentSearches, setRecentSearches] = useState<{ id: string; query: string }[]>([]);
  const recaptcha = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, setUser, (error) => {
      setAuthMessage(`로그인 상태를 확인하지 못했어요: ${error.message}`);
    });
  }, []);

  useEffect(() => {
    if (!auth) return;
    getRedirectResult(auth).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      setAuthMessage(`GitHub 로그인에 실패했어요: ${message}`);
    });
  }, []);

  useEffect(() => {
    if (!user || !db) {
      setRecentSearches([]);
      return;
    }
    const searches = firestoreQuery(
      collection(db, "users", user.uid, "searches"),
      orderBy("createdAt", "desc"),
      limit(5),
    );
    return onSnapshot(searches, (snapshot) => {
      const entries: { id: string; query: string }[] = [];
      snapshot.forEach((item) => {
        const savedQuery = item.get("query");
        if (typeof savedQuery === "string") {
          entries.push({ id: item.id, query: savedQuery });
        }
      });
      setRecentSearches(entries);
    }, (error) => {
      setAuthMessage(`검색 기록을 불러오지 못했어요: ${error.message}`);
    });
  }, [user]);

  const performSearch = async (value: string) => {
    const term = value.trim();
    if (!term) return;
    if (user && db) {
      try {
        await addDoc(collection(db, "users", user.uid, "searches"), {
          query: term,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "알 수 없는 오류";
        setAuthMessage(`검색 기록을 저장하지 못했어요: ${message}`);
        return;
      }
    }
    window.location.assign(`https://www.google.com/search?q=${encodeURIComponent(term)}`);
  };

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void performSearch(query);
  };

  const closeAuth = () => {
    recaptcha.current?.clear();
    recaptcha.current = null;
    setConfirmation(null);
    setAuthOpen(false);
  };

  const submitEmailAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!auth) return;
    setAuthBusy(true);
    setAuthMessage("");
    try {
      if (emailMode === "signup") {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      setPassword("");
      closeAuth();
    } catch (error) {
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      setAuthMessage(`이메일 로그인에 실패했어요: ${message}`);
    } finally {
      setAuthBusy(false);
    }
  };

  const submitPhoneAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!auth) return;
    setAuthBusy(true);
    setAuthMessage("");
    try {
      if (confirmation) {
        await confirmation.confirm(verificationCode.trim());
        setVerificationCode("");
        closeAuth();
      } else {
        recaptcha.current?.clear();
        recaptcha.current = new RecaptchaVerifier(auth, "recaptcha-container", {
          size: "normal",
        });
        const result = await signInWithPhoneNumber(auth, phone.trim(), recaptcha.current);
        setConfirmation(result);
      }
    } catch (error) {
      recaptcha.current?.clear();
      recaptcha.current = null;
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      setAuthMessage(`전화번호 인증에 실패했어요: ${message}`);
    } finally {
      setAuthBusy(false);
    }
  };

  const signIn = async () => {
    if (!auth) {
      setAuthMessage("로그인을 사용하려면 Firebase 설정을 먼저 입력해 주세요.");
      return;
    }

    setAuthBusy(true);
    setAuthMessage("");
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      setAuthMessage(`Google 로그인에 실패했어요: ${message}`);
    } finally {
      setAuthBusy(false);
    }
  };

  const signInWithGithub = async () => {
    if (!auth) {
      setAuthMessage("로그인을 사용하려면 Firebase 설정을 먼저 입력해 주세요.");
      return;
    }
    setAuthMessage("");
    try {
      await signInWithRedirect(auth, new GithubAuthProvider());
    } catch (error) {
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      setAuthMessage(`GitHub 로그인에 실패했어요: ${message}`);
    }
  };

  const signOutUser = async () => {
    if (!auth) return;
    setAuthMessage("");
    try {
      await signOut(auth);
    } catch (error) {
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      setAuthMessage(`로그아웃에 실패했어요: ${message}`);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="mini-brand" href="/" aria-label="무무버 홈">
          <span className="brand-mark small"><span /></span>
          <span>무무버</span>
        </a>
        <div className="topbar-actions">
          <a
            className="icon-link"
            href="https://github.com/s26gjj5615user-blip/mumubeo-search"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub 저장소"
          >
            <Github size={19} />
          </a>
          {user ? (
            <div className="signed-in">
              <span className="user-name">{user.displayName || user.email}</span>
              <button className="account-button" onClick={signOutUser} aria-label="로그아웃">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="login-actions">
              <button className="login-button" onClick={() => setAuthOpen(true)}>
                로그인
              </button>
              <button className="google-login-button" onClick={signIn} disabled={authBusy}>
                <GoogleMark />
                <span>Google</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="main-content">
        <div className="hero">
          <div className="eyebrow"><span className="eyebrow-dot" /> 당신의 새로운 검색 습관</div>
          <div className="brand-lockup" aria-label="무무버">
            <span className="brand-mark"><span /></span>
            <h1>무무버<span className="brand-period">.</span></h1>
          </div>
          <p className="hero-copy">궁금한 모든 것, 가볍게 찾아보세요.</p>

          <form className="search-form" onSubmit={search}>
            <Search size={21} className="search-icon" aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="무엇이 궁금하세요?"
              aria-label="검색어"
            />
            {query && (
              <button
                type="button"
                className="clear-button"
                onClick={() => setQuery("")}
                aria-label="검색어 지우기"
              >
                <X size={17} />
              </button>
            )}
            <button className="search-button" type="submit" aria-label="검색">
              <Search size={19} />
              <span>검색</span>
            </button>
          </form>

          <div className="search-hint"><kbd>Enter</kbd> 를 눌러 검색하기</div>

          <div className="suggestions">
            <span className="suggestion-label"><Sparkles size={14} /> 지금 많이 찾는 검색</span>
            <div className="suggestion-list">
              {suggestions.map((item) => (
                <button
                  className="suggestion-chip"
                  key={item}
                  onClick={() => void performSearch(item)}
                >
                  {item}<ArrowUpRight size={13} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="feature-grid" aria-label="무무버 안내">
          <article className="feature-card">
            <div className="feature-icon blue"><Globe2 size={19} /></div>
            <div><h2>넓은 세상을 한 번에</h2><p>검색어를 입력하면 Google 검색 결과로 바로 이동해요.</p></div>
            <ArrowUpRight size={16} className="feature-arrow" />
          </article>
          <article className="feature-card">
            <div className="feature-icon violet"><Compass size={19} /></div>
            <div><h2>심플하게, 무무버답게</h2><p>복잡한 건 덜고, 찾고 싶은 것에만 집중해요.</p></div>
            <ArrowUpRight size={16} className="feature-arrow" />
          </article>
        </section>

        {recentSearches.length > 0 && (
          <section className="history-section" aria-label="최근 검색 기록">
            <div className="history-heading"><span>최근 검색</span><span>내 기기에 안전하게 저장돼요</span></div>
            <div className="history-list">
              {recentSearches.map((item) => (
                <button key={item.id} onClick={() => void performSearch(item.query)}>
                  <Search size={14} />{item.query}<ArrowUpRight size={13} />
                </button>
              ))}
            </div>
          </section>
        )}

        {authMessage && (
          <div className="status-message" role="status">
            <span>{authMessage}</span>
            <button onClick={() => setAuthMessage("")} aria-label="메시지 닫기"><X size={15} /></button>
          </div>
        )}
      </main>

      {authOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeAuth();
        }}>
          <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <button className="modal-close" onClick={closeAuth} aria-label="닫기"><X size={18} /></button>
            <div className="modal-brand"><span className="brand-mark small"><span /></span></div>
            <h2 id="auth-title">무무버에 로그인</h2>
            <p className="modal-copy">로그인하면 최근 검색을 저장할 수 있어요.</p>
            <div className="auth-tabs">
              <button className={authMode === "email" ? "active" : ""} onClick={() => setAuthMode("email")}>이메일</button>
              <button className={authMode === "phone" ? "active" : ""} onClick={() => setAuthMode("phone")}>전화번호</button>
            </div>
            {authMode === "email" ? (
              <>
                <div className="auth-switch">
                  <button className={emailMode === "signin" ? "active" : ""} onClick={() => setEmailMode("signin")}>로그인</button>
                  <span>/</span>
                  <button className={emailMode === "signup" ? "active" : ""} onClick={() => setEmailMode("signup")}>회원가입</button>
                </div>
                <form className="auth-form" onSubmit={submitEmailAuth}>
                  <label htmlFor="email">이메일</label>
                  <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
                  <label htmlFor="password">비밀번호</label>
                  <input id="password" type="password" autoComplete={emailMode === "signup" ? "new-password" : "current-password"} minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="6자 이상 입력해 주세요" />
                  <button className="auth-submit" type="submit" disabled={authBusy || !isFirebaseConfigured}>{authBusy ? "처리 중..." : emailMode === "signup" ? "계정 만들기" : "이메일로 로그인"}</button>
                </form>
              </>
            ) : (
              <form className="auth-form phone-form" onSubmit={submitPhoneAuth}>
                <label htmlFor="phone">{confirmation ? "인증번호" : "전화번호"}</label>
                {confirmation ? (
                  <input id="phone" inputMode="numeric" autoComplete="one-time-code" required value={verificationCode} onChange={(event) => setVerificationCode(event.target.value)} placeholder="문자로 받은 인증번호" />
                ) : (
                  <input id="phone" type="tel" autoComplete="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+821012345678" />
                )}
                <div id="recaptcha-container" />
                <button className="auth-submit" type="submit" disabled={authBusy || !isFirebaseConfigured}>{authBusy ? "처리 중..." : confirmation ? "인증하고 로그인" : "인증번호 받기"}</button>
              </form>
            )}
            <button className="google-modal-button" onClick={() => void signIn()} disabled={authBusy}>
              <GoogleMark /> Google 계정으로 계속하기
            </button>
            <button className="github-modal-button" onClick={() => void signInWithGithub()}>
              <Github size={16} /> GitHub 계정으로 계속하기
            </button>
            {!isFirebaseConfigured && <p className="config-note">로그인을 사용하려면 `.env.local`에 Firebase 설정을 추가해 주세요.</p>}
          </section>
        </div>
      )}

      <footer className="footer">
        <span>© 2026 무무버</span>
        <span className="footer-note"><span className="footer-dot" /> 가벼운 호기심이 좋은 발견으로</span>
        <span className="footer-location">MADE FOR THE CURIOUS</span>
      </footer>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 18" className="google-mark">
      <path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.798 2.715v2.258h2.91c1.702-1.567 2.684-3.875 2.684-6.613Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.182l-2.91-2.258c-.806.54-1.835.86-3.046.86-2.344 0-4.328-1.583-5.04-3.711H.952v2.332A8.997 8.997 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.96 10.709A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.169.278-1.709V4.959H.952A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.952 4.041l3.008-2.332Z" />
      <path fill="#EA4335" d="M9 3.58c1.322 0 2.508.454 3.444 1.346l2.583-2.583C13.463.892 11.426 0 9 0A8.997 8.997 0 0 0 .952 4.959L3.96 7.291C4.672 5.163 6.656 3.58 9 3.58Z" />
    </svg>
  );
}

export default App;
