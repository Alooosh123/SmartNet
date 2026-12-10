import assistantAvatar from "./asaas-ui/assets/assistant/face-smile.webp";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, Wifi, Users, CreditCard, Layers3, LogOut, RefreshCw,
  Router, ShieldCheck, FileDown, Plus, Power, CheckCircle2, XCircle,
  Menu, X, AlertTriangle, Search, Eye, CalendarClock, MessageCircle, LockKeyhole, Sun, Moon
} from "lucide-react";

const API = (import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? "" : "http://127.0.0.1:8000")).replace(/\/$/, "");

async function api(path, token, options = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API}${path}`, { ...options, headers });
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      message = body.detail || body.message || message;
    } catch { /* response was not JSON */ }
    throw new Error(message);
  }
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json") ? response.json() : response.blob();
}

const nav = [
  { id: "overview", label: "نظرة عامة", icon: Activity },
  { id: "router", label: "الراوتر والمستخدمون", icon: Router },
  { id: "cards", label: "كروت الهوت سبوت", icon: Layers3 },
  { id: "clients", label: "المشتركون", icon: Users },
  { id: "payments", label: "طلبات الاشتراك", icon: CreditCard },
];
const clientNav = [
  { id: "overview", label: "حسابي", icon: Activity },
  { id: "chat", label: "المساعد والدعم", icon: MessageCircle },
  { id: "network", label: "شبكتي والراوتر", icon: Router },
];

function BrandMark({ small = false }) {
  return <div className={small ? "brand-mark small" : "brand-mark"}><img className="logo-dark" src="/logo-dark.png" alt="أساس"/><img className="logo-light" src="/logo-light.png" alt="أساس"/></div>;
}
function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");
  function toggle() {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try { localStorage.setItem("smartnet-theme", next ? "dark" : "light"); } catch {}
    setDark(next);
  }
  return <button type="button" className="theme-toggle" onClick={toggle} aria-label={dark ? "تفعيل المظهر الفاتح" : "تفعيل المظهر الداكن"} aria-pressed={dark}>{dark ? <Sun size={17}/> : <Moon size={17}/>}<span>{dark ? "فاتح" : "داكن"}</span></button>;
}
function Registration({ onBack }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [plan, setPlan] = useState("monthly");
  const [request, setRequest] = useState(null);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const data = await api("/auth/register", "", {
        method: "POST",
        body: JSON.stringify({ username, password, plan }),
      });
      setRequest(data);
      setMessage((data.message || "تم إنشاء طلب الاشتراك.") + " أُرسل طلبك إلى لوحة الإدارة للمراجعة.");
      if (data.payment_url) window.open(data.payment_url, "_blank", "noopener");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function checkStatus() {
    if (!request?.registration_token) return;
    setBusy(true); setError("");
    try {
      const data = await api(`/auth/registrations/${request.registration_id}/status`, "", {
        headers: { "X-Registration-Token": request.registration_token },
      });
      setStatus(data);
      setMessage(data.processed ? "تم اعتماد الاشتراك. يمكنك الآن تسجيل الدخول." :
        data.paid ? (data.demo_payment ? "تم تسجيل الدفع التجريبي، والطلب بانتظار اعتماد الإدارة." : "تم تسجيل الدفع، والطلب بانتظار اعتماد الإدارة.") :
        data.receipt_uploaded ? "تم رفع الإيصال، والطلب بانتظار المراجعة." : "الطلب بانتظار إكمال الدفع.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function demoPay() {
    if (!request?.registration_token) return;
    setBusy(true); setError("");
    try {
      await api(`/auth/registrations/${request.registration_id}/demo-pay`, "", {
        method: "POST",
        headers: { "X-Registration-Token": request.registration_token },
      });
      await checkStatus();
    } catch (err) { setError(err.message); setBusy(false); }
  }

  async function uploadReceipt(event) {
    const file = event.target.files?.[0];
    if (!file || !request?.registration_token) return;
    setBusy(true); setError("");
    try {
      const form = new FormData(); form.append("file", file);
      await api(`/auth/registrations/${request.registration_id}/receipt`, "", {
        method: "POST",
        headers: { "X-Registration-Token": request.registration_token },
        body: form,
      });
      setMessage("تم رفع الإيصال. انتظر مراجعة الإدارة ولا تغلق هذه الجلسة قبل حفظ رقم الطلب.");
      await checkStatus();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); event.target.value = ""; }
  }

  return <main className="login-shell"><div className="login-card glass">
    <BrandMark/><ThemeToggle/>
    <p className="eyebrow">SMARTNET SUBSCRIPTIONS</p>
    <h1>إنشاء اشتراك جديد</h1>
    <p className="muted">أنشئ طلبك، ثم أكمل الدفع وانتظر مراجعة الإدارة.</p>
    {!request ? <form onSubmit={submit} className="form-stack">
      <label>اسم المستخدم<input value={username} onChange={e=>setUsername(e.target.value)} minLength={3} required /></label>
      <label>كلمة المرور<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={10} required /><small className="muted">10 أحرف على الأقل.</small></label>
      <label>الباقة<select value={plan} onChange={e=>setPlan(e.target.value)}><option value="monthly">شهري — 20 USD</option><option value="semi_annual">نصف سنة — 60 USD</option><option value="annual">سنوي — 100 USD</option></select></label>
      {error && <div className="alert error"><AlertTriangle size={17}/>{error}</div>}
      <button className="primary full" disabled={busy}>{busy ? "جارٍ إنشاء الطلب..." : "إنشاء طلب الاشتراك"}</button>
    </form> : <div className="form-stack">
      <div className="registration-info">
        <b>رقم الطلب: #{request.registration_id}</b>
        <span>الباقة: {request.plan_name}</span>
        <span>المبلغ: {request.price} USD</span>
        <span>اسم المستخدم: {username}</span>
        <small className="muted">احتفظ بهذه الجلسة ورقم الطلب ورمز الوصول الخاص بها لمتابعة حالة الطلب.</small>
      </div>
      {request.payment_url && <a className="primary full external-payment" href={request.payment_url} target="_blank" rel="noreferrer">فتح بوابة الدفع</a>}
      {request.payment_demo_available && <button className="secondary full" onClick={demoPay} disabled={busy}>تأكيد دفع تجريبي (للتطوير فقط)</button>}
      {!request.payment_url && !request.payment_demo_available && <p className="muted">حوّل المبلغ عبر قناة الدفع المتفق عليها، ثم ارفع صورة الحوالة. ستراجع الإدارة وصول المبلغ قبل تفعيل الحساب.</p>}
      <label>رفع صورة الحوالة (JPG / PNG / WEBP)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadReceipt} disabled={busy}/></label>
      <button className="secondary full" onClick={checkStatus} disabled={busy}><RefreshCw size={16}/> تحديث حالة الطلب</button>
      {status && <div className="registration-info"><b>حالة الطلب</b><span>الدفع: {status.demo_payment ? "دفع تجريبي" : status.paid ? "مسجل كمدفوع" : "غير مؤكد"}</span><span>المعالجة: {status.processed ? "تم الاعتماد" : "بانتظار الإدارة"}</span></div>}
      <p className="muted">{message}</p>
      {status?.processed && <button className="primary full" onClick={onBack}>العودة لتسجيل الدخول</button>}
    </div>}
    {error && <div className="alert error"><AlertTriangle size={17}/>{error}</div>}
    <button className="text-btn full" onClick={onBack}>العودة إلى تسجيل الدخول</button>
  </div></main>;
}

function Login({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const body = new URLSearchParams({ username, password });
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "تعذر تسجيل الدخول");
      if (!["admin", "client"].includes(data.role)) throw new Error("نوع الحساب غير مدعوم.");
      onLogin(data.access_token, data.username, data.role);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  if (mode === "register") return <Registration onBack={() => setMode("login")} />;
  return <main className="login-shell">
    <div className="login-card glass">
      <BrandMark/><ThemeToggle/>
      <p className="eyebrow">SMARTNET CONTROL CENTER</p>
      <h1>إدارة الشبكة بوضوح</h1>
      <p className="muted">سجّل الدخول بحساب المدير أو حساب المشترك.</p>
      <form onSubmit={submit} className="form-stack">
        <label>اسم المستخدم<input value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" required /></label>
        <label>كلمة المرور<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required /></label>
        {error && <div className="alert error"><AlertTriangle size={17}/>{error}</div>}
        <button className="primary full" disabled={busy}>{busy ? "جارٍ الدخول..." : "تسجيل الدخول"}</button>
      </form>
      <button className="text-btn full" onClick={() => setMode("register")}>إنشاء اشتراك عميل جديد</button>
      <p className="tiny muted">تأكد من ضبط VITE_API_BASE_URL وتشغيل خادم SmartNet.</p>
    </div>
  </main>;
}

function Stat({ icon: Icon, label, value, note }) {
  return <div className="stat-card glass">
    <div className="stat-icon"><Icon size={20}/></div>
    <div><span className="muted">{label}</span><strong>{value ?? "—"}</strong><small className="muted">{note}</small></div>
  </div>;
}

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem("smartnet_token") || "");
  const [username, setUsername] = useState(() => sessionStorage.getItem("smartnet_user") || "");
  const [role, setRole] = useState(() => sessionStorage.getItem("smartnet_role") || "");
  const [page, setPage] = useState("overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [health, setHealth] = useState(null);
  const [router, setRouter] = useState(null);
  const [users, setUsers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [clients, setClients] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [registrationLoading, setRegistrationLoading] = useState(false);
  const [registrationError, setRegistrationError] = useState("");
  const [registrationUpdatedAt, setRegistrationUpdatedAt] = useState(null);
  const registrationRequest = useRef(null);
  const [networkActionRequests, setNetworkActionRequests] = useState([]);
  const [networkObservations, setNetworkObservations] = useState([]);
  const [paymentReconciliation, setPaymentReconciliation] = useState(null);
  const [statementResult, setStatementResult] = useState(null);
  const [diagnosticResult, setDiagnosticResult] = useState(null);
  const [statementUploading, setStatementUploading] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [chatQuota, setChatQuota] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatDraft, setChatDraft] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const [search, setSearch] = useState("");
  const [count, setCount] = useState(20);
  const [profile, setProfile] = useState("1 Day");
  const [artwork, setArtwork] = useState(null);
  const [layout, setLayout] = useState({user_x:.10,user_y:.70,pass_x:.10,pass_y:.84});
  const [categories, setCategories] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [categoryProfile, setCategoryProfile] = useState("");
  const [routerInfo, setRouterInfo] = useState(null);
  const [routerHost, setRouterHost] = useState("");
  const [routerUser, setRouterUser] = useState("");
  const [routerPassword, setRouterPassword] = useState("");
  const [routerProfiles, setRouterProfiles] = useState([]);
  const [networkBusy, setNetworkBusy] = useState(false);
  const [generating, setGenerating] = useState(false);

  const logout = useCallback(() => {
    registrationRequest.current?.abort();
    registrationRequest.current = null;
    setRegistrations([]);
    setRegistrationUpdatedAt(null);
    setRegistrationError("");
    setRegistrationLoading(false);
    sessionStorage.removeItem("smartnet_token");
    sessionStorage.removeItem("smartnet_user");
    sessionStorage.removeItem("smartnet_role");
    setToken(""); setUsername(""); setRole("");
  }, []);

  // Registration review must not depend on RouterOS, reports or other dashboard calls.
  const refreshRegistrations = useCallback(async ({ force = false } = {}) => {
    if (!token || role !== "admin") return;
    if (registrationRequest.current && !force) return;
    registrationRequest.current?.abort();
    const controller = new AbortController();
    registrationRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 12000);
    setRegistrationLoading(true);
    try {
      const rows = await api("/auth/registrations", token, {
        cache: "no-store", signal: controller.signal,
      });
      if (!Array.isArray(rows)) throw new Error("Invalid registrations response");
      if (registrationRequest.current !== controller || controller.signal.aborted) return;
      setRegistrations(rows);
      setRegistrationUpdatedAt(new Date());
      setRegistrationError("");
    } catch (err) {
      if (registrationRequest.current === controller) {
        setRegistrationError(controller.signal.aborted ? "انتهت مهلة جلب الطلبات. ستتم إعادة المحاولة تلقائياً." : "تعذر جلب طلبات الاشتراك. تحقق من الاتصال أو أعد تسجيل الدخول.");
      }
    } finally {
      clearTimeout(timeout);
      if (registrationRequest.current === controller) {
        registrationRequest.current = null;
        setRegistrationLoading(false);
      }
    }
  }, [token, role]);

  useEffect(() => {
    setRegistrations([]);
    setRegistrationUpdatedAt(null);
    setRegistrationError("");
    setRegistrationLoading(false);
    if (!token || role !== "admin") return;
    const refresh = () => { void refreshRegistrations(); };
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      registrationRequest.current?.abort();
      registrationRequest.current = null;
    };
  }, [token, role, refreshRegistrations]);

  const loadAll = useCallback(async () => {
    if (!token || !role) return;
    setBusy(true); setError("");
    if (role === "admin") {
      void refreshRegistrations({ force: true });
      const results = await Promise.allSettled([
        api("/api/health/ready", token),
        api("/mikrotik/status", token),
        api("/mikrotik/users", token),
        api("/cards/batches", token),
        api("/auth/clients", token),
        api("/mikrotik/action-requests", token),
        api("/mikrotik/observations", token),
        api("/auth/reconciliation/report", token),
      ]);
      if (results[0].status === "fulfilled") setHealth(results[0].value);
      if (results[1].status === "fulfilled") setRouter(results[1].value);
      if (results[2].status === "fulfilled") setUsers(results[2].value);
      if (results[3].status === "fulfilled") setBatches(results[3].value);
      if (results[4].status === "fulfilled") setClients(results[4].value);
      if (results[5].status === "fulfilled") setNetworkActionRequests(results[5].value);
      if (results[6].status === "fulfilled") setNetworkObservations(results[6].value);
      if (results[7].status === "fulfilled") setPaymentReconciliation(results[7].value);
      const failed = results.filter(x => x.status === "rejected");
      if (failed.length) setError(failed.map(x => x.reason?.message).join(" — "));
    } else {
      const results = await Promise.allSettled([
        api("/auth/me", token),
        api("/client/chat/quota", token),
        api(`/client/chat?username=${encodeURIComponent(username)}`, token),
        api("/mikrotik/status", token),
      ]);
      if (results[0].status === "fulfilled") {
        setUserProfile(results[0].value);
        if (results[0].value.can_manage_cards) {
          try {
            setBatches(await api("/cards/batches", token));
          } catch (err) {
            setError(err.message);
          }
        } else {
          setBatches([]);
        }
      }
      if (results[1].status === "fulfilled") setChatQuota(results[1].value);
      if (results[2].status === "fulfilled") setChatMessages(results[2].value);
      if (results[3].status === "fulfilled") setRouter(results[3].value); else setRouter(null);
      setHealth(null); setUsers([]); setClients([]);
      setNetworkActionRequests([]); setNetworkObservations([]); setPaymentReconciliation(null);
      const failed = results.filter(x => x.status === "rejected");
      if (failed.length) setError(failed.map(x => x.reason?.message).join(" — "));
    }
    setBusy(false);
  }, [token, role, username, refreshRegistrations]);

  useEffect(() => { if (token) loadAll(); }, [token, loadAll]);
  useEffect(() => { if (!notice) return; const id = setTimeout(()=>setNotice(""), 4500); return ()=>clearTimeout(id); }, [notice]);

  function handleLogin(newToken, newUser, newRole) {
    sessionStorage.setItem("smartnet_token", newToken);
    sessionStorage.setItem("smartnet_user", newUser);
    sessionStorage.setItem("smartnet_role", newRole);
    setToken(newToken); setUsername(newUser); setRole(newRole); setPage("overview");
  }

  async function action(fn, success) {
    setError(""); setNotice("");
    try { await fn(); setNotice(success); await loadAll(); }
    catch (err) { setError(err.message); }
  }

  useEffect(()=>{
    setArtwork(null); setCategories([]); setRouterInfo(null); setRouterProfiles([]); setRouterPassword(""); setRouterHost(""); setRouterUser(""); setCategoryName(""); setCategoryProfile(""); setProfile("1 Day");
    if (!token || role !== "client") return;
    let active=true;
    api("/client/network/router",token).then(data=>{if(active)setRouterInfo(data)}).catch(()=>{});
    api("/client/network/categories",token).then(data=>{if(active)setCategories(data)}).catch(()=>{});
    return ()=>{active=false};
  },[token,role]);
  async function loadProfiles() {
    try { const data=await api("/client/network/profiles",token); setRouterProfiles(data.profiles); } catch(err){setError(err.message);}
  }
  async function connectRouter(event) {
    event.preventDefault(); setNetworkBusy(true); setError("");
    try {
      const result=await api("/client/network/router",token,{method:"POST",body:JSON.stringify({host:routerHost,username:routerUser,password:routerPassword})});
      setRouterInfo(result);setRouterProfiles(result.profiles);setRouter(result.status);if(result.profiles.length)setProfile(result.profiles[0]);setNotice("تم التحقق من الاتصال براوتر شبكتك.");
    }catch(err){setError(err.message)}finally{setRouterPassword("");setNetworkBusy(false)}
  }
  async function removeRouter() {
    await action(async()=>{await api("/client/network/router",token,{method:"DELETE"});setRouterInfo({connected:false});setRouterProfiles([]);setRouter(null);},"تم فصل الربط.");
  }
  async function addCategory(event) {
    event.preventDefault();
    await action(async()=>{const result=await api("/client/network/categories",token,{method:"POST",body:JSON.stringify({name:categoryName,profile:categoryProfile})});setCategories(old=>[...old,result]);setProfile(result.profile);setCategoryName("");setCategoryProfile("");},"تم حفظ الفئة لحسابك.");
  }
  async function readArtwork(event) {
    const file=event.target.files?.[0]; if(!file)return;
    setError("");
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>5*1024*1024){setError("اختر صورة JPG أو PNG أو WEBP بحجم لا يتجاوز 5 ميجابايت.");return;}
    const reader=new FileReader();
    reader.onload=()=>setArtwork(String(reader.result)); reader.onerror=()=>setError("تعذر قراءة الصورة."); reader.readAsDataURL(file);
  }
  async function generateCards(event) {
    event.preventDefault(); setGenerating(true);
    await action(async () => {
      const batch = await api("/cards/generate", token, {
        method: "POST",
        body: JSON.stringify({ count: Number(count), profile, length: 8, hide_password: false, card_image: artwork, card_layout: artwork ? layout : null }),
      });
      const blob = await api(`/cards/${batch.id}/pdf`, token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = `smartnet_batch_${batch.id}.pdf`; a.click();
      URL.revokeObjectURL(url);
    }, "تم إنشاء الدفعة وتنزيل ملف PDF.");
    setGenerating(false);
  }

  async function downloadReceipt(regId) {
    try {
      const blob = await api(`/auth/registrations/${regId}/receipt`, token);
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener");
      setTimeout(()=>URL.revokeObjectURL(url), 60000);
    } catch (err) { setError(err.message); }
  }

  async function verifyManualPayment(registration) {
    const reference = window.prompt("أدخل رقم الحوالة/مرجع العملية الذي تحققّت منه:");
    if (!reference || !reference.trim()) return;
    const amount = window.prompt("أدخل المبلغ المستلم كما يظهر في كشف الحساب:", String(registration.price));
    if (!amount || !/^\d+(\.\d{1,2})?$/.test(amount.trim())) {
      setError("المبلغ المدخل غير صالح.");
      return;
    }
    const note = window.prompt("اكتب ملاحظة المراجعة المالية (مصدر التحقق/اسم القناة):");
    if (!note || note.trim().length < 6) {
      setError("أدخل ملاحظة مراجعة من 6 أحرف على الأقل.");
      return;
    }
    if (!window.confirm("تأكيد توثيق وصول " + amount + " USD للمرجع " + reference + "؟")) return;
    await action(() => api(`/auth/registrations/${registration.id}/verify-manual`, token, {
      method: "POST",
      body: JSON.stringify({
        payment_reference: reference.trim(),
        amount: amount.trim(),
        currency: "USD",
        note: note.trim(),
      }),
    }), "تم توثيق الحوالة. أصبح الطلب جاهزاً لاعتماد الاشتراك بصورة منفصلة.");
  }

  async function reboot() {
    const isClientRequest = role !== "admin";
    const promptText = isClientRequest
      ? "سيتم إرسال طلب إعادة تشغيل الراوتر للإدارة للمراجعة، ولن ينفذ مباشرة. متابعة؟"
      : "هل أنت متأكد من إعادة تشغيل الراوتر؟ ستنقطع الشبكة مؤقتاً.";
    if (!window.confirm(promptText)) return;
    await action(
      () => api("/mikrotik/reboot", token, { method: "POST" }),
      isClientRequest ? "تم إرسال طلب إعادة التشغيل إلى الإدارة للموافقة." : "تم إرسال أمر إعادة التشغيل."
    );
  }

  async function reviewNetworkRequest(requestId, approve) {
    if (approve) {
      if (!window.confirm("اعتماد وتنفيذ العملية على الراوتر الآن؟")) return;
      await action(
        () => api("/mikrotik/action-requests/" + requestId + "/approve", token, { method: "POST" }),
        "تم اعتماد العملية وتنفيذها."
      );
    } else {
      const reason = window.prompt("أدخل سبب رفض الطلب:");
      if (!reason || reason.trim().length < 6) return;
      await action(
        () => api("/mikrotik/action-requests/" + requestId + "/reject?reason=" + encodeURIComponent(reason.trim()), token, { method: "POST" }),
        "تم رفض طلب العملية وتوثيق السبب."
      );
    }
  }

  async function uploadReconciliationStatement(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setStatementUploading(true);
    setError("");
    setStatementResult(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await api("/auth/reconciliation/statement", token, { method: "POST", body: form });
      setStatementResult(result);
      setPaymentReconciliation(await api("/auth/reconciliation/report", token));
      setNotice("اكتملت مطابقة الكشف. لم يغيّر النظام أي حالة دفع أو اشتراك.");
    } catch (err) {
      setError(err.message);
    } finally {
      setStatementUploading(false);
      event.target.value = "";
    }
  }

  async function runNetworkDiagnostic() {
    const question = window.prompt("صف مشكلة الشبكة التي تريد تشخيصها:");
    if (!question || !question.trim()) return;
    await action(
      () => api("/mikrotik/diagnostics?question=" + encodeURIComponent(question.trim()), token, { method: "POST" }).then(setDiagnosticResult),
      "تم إعداد تقرير تشخيص للقراءة فقط."
    );
  }

  async function changePassword() {
    const current_password = window.prompt("أدخل كلمة المرور الحالية:");
    if (current_password === null) return;
    const new_password = window.prompt("أدخل كلمة المرور الجديدة (10 أحرف على الأقل):");
    if (new_password === null) return;
    const confirmation = window.prompt("أعد إدخال كلمة المرور الجديدة:");
    if (confirmation === null) return;
    if (new_password !== confirmation) {
      setError("كلمتا المرور الجديدتان غير متطابقتين.");
      return;
    }
    await action(() => api("/auth/change-password", token, {
      method: "POST",
      body: JSON.stringify({ current_password, new_password }),
    }), "تم تغيير كلمة المرور. احتفظ بها وسجّل الدخول بها في المرة القادمة.");
  }



  async function sendChat(event) {
    event.preventDefault();
    const message = chatDraft.trim();
    if (!message || sendingChat) return;
    setSendingChat(true); setError("");
    try {
      await api("/client/chat", token, {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      setChatDraft("");
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingChat(false);
    }
  }

  const isAdmin = role === "admin";
  const navItems = isAdmin
    ? nav
    : userProfile?.can_manage_cards
      ? [...clientNav, { id: "cards", label: "كروت الهوت سبوت", icon: Layers3 }]
      : clientNav;
  const activeClients = clients.filter(c=>c.is_active).length;
  const pending = registrations.filter(r=>!r.processed).length;
  const filteredClients = useMemo(() => clients.filter(c => c.username.toLowerCase().includes(search.toLowerCase())), [clients, search]);

  if (!token || !role) return <Login onLogin={handleLogin}/>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="sidebar-brand"><BrandMark small/><div><b>SmartNet</b><small>Network Console</small></div><button className="icon-btn mobile-close" aria-label="إغلاق القائمة" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="nav-label">{isAdmin ? "الإدارة" : "حساب المشترك"}</div>
      <nav>{navItems.map(item=><button key={item.id} aria-label={item.label} className={page===item.id?"nav-item active":"nav-item"} onClick={()=>{setPage(item.id);setMobileNav(false);if(isAdmin && item.id==="payments") void refreshRegistrations();}}><item.icon size={18}/><span>{item.label}</span>{isAdmin && item.id==="payments" && <span className="registration-count" data-testid="pending-registration-count" aria-hidden="true">{registrationUpdatedAt ? pending : "—"}</span>}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="secure-note"><ShieldCheck size={17}/><span>اتصال محمي<br/><small>{isAdmin ? "صلاحيات المدير" : "حساب المشترك"}</small></span></div>
        <button className="nav-item" onClick={changePassword}><LockKeyhole size={18}/>تغيير كلمة المرور</button>
        <button className="nav-item logout" onClick={logout}><LogOut size={18}/>تسجيل الخروج</button>
      </div>
    </aside>
    {mobileNav && <button className="nav-scrim" aria-label="إغلاق القائمة" onClick={()=>setMobileNav(false)}/>}
    <main className="main">
      <header className="topbar">
        <div className="topbar-title"><button className="icon-btn mobile-menu" aria-label="فتح القائمة" onClick={()=>setMobileNav(true)}><Menu/></button><div><span className="eyebrow">SMARTNET / CONTROL</span><h1>{navItems.find(n=>n.id===page)?.label}</h1></div></div>
        <div className="topbar-actions"><ThemeToggle/><span className="user-chip"><span className="online-dot"/>{username}</span><button className="icon-btn" onClick={loadAll} title="تحديث البيانات"><RefreshCw size={18} className={busy?"spin":""}/></button></div>
      </header>
      <div className="content">
        {error && <div className="alert error"><AlertTriangle size={17}/><span>{error}</span><button onClick={()=>setError("")}><X size={16}/></button></div>}
        {notice && <div className="alert success"><CheckCircle2 size={17}/>{notice}</div>}
        {page==="overview" && (isAdmin ? <section className="page-section">
          <div className="welcome-row"><div><h2>مرحباً، {username}</h2><p className="muted">إليك ملخص حالة الشبكة ونشاط الاشتراكات.</p></div><span className={health?.status==="ready"?"status-pill good":"status-pill warn"}><span className="online-dot"/>{health?.status==="ready"?"الخادم جاهز":"تحقق من الاتصال"}</span></div>
          <div className="stats-grid">
            <Stat icon={Users} label="المشتركون النشطون" value={activeClients} note={`إجمالي ${clients.length} مشترك`}/>
            <Stat icon={Wifi} label="المستخدمون المتصلون" value={users.length} note="جلسات Hotspot الحالية"/>
            <Stat icon={Layers3} label="دفعات الكروت" value={batches.length} note="دفعات محفوظة"/>
            <Stat icon={CreditCard} label="طلبات بانتظار المراجعة" value={registrationUpdatedAt ? pending : "—"} note={registrationError ? "تعذر التحديث" : "تحتاج قرار الإدارة"}/>
          </div>
          <div className="two-col">
            <div className="panel glass"><div className="panel-head"><h3><Router size={18}/> حالة الراوتر</h3><span className="muted">{router?.version || "—"}</span></div>
              <div className="detail-grid"><div><small>اسم اللوحة</small><b>{router?.["board-name"] || router?.board_name || "—"}</b></div><div><small>وقت التشغيل</small><b>{router?.uptime || "—"}</b></div><div><small>استخدام CPU</small><b>{router?.["cpu-load"] ?? router?.cpu_load ?? "—"}%</b></div><div><small>البيئة</small><b>{health?.environment || "—"}</b></div></div>
            </div>
            <div className="panel glass"><div className="panel-head"><h3><ShieldCheck size={18}/> جاهزية التشغيل</h3></div>
              <ul className="check-list"><li><span className={health?.database==="connected"?"check-dot":"bad-dot"}/><span>قاعدة البيانات</span><b>{health?.database || "غير متاح"}</b></li><li><span className={health?.mikrotik_demo_mode?"warn-dot":"check-dot"}/><span>تكامل MikroTik</span><b>{health?.mikrotik_demo_mode?"وضع تجريبي":"وضع حقيقي"}</b></li><li><span className={health?.payment_demo_mode?"warn-dot":"check-dot"}/><span>الدفع</span><b>{health?.payment_demo_mode?"وضع تجريبي":"وضع حقيقي"}</b></li></ul>
            </div>
          </div>
          <div className="panel glass"><div className="panel-head"><h3>آخر دفعات الكروت</h3><button className="text-btn" onClick={()=>setPage("cards")}>عرض الكل</button></div><BatchTable batches={batches.slice(0,5)} onDownload={async id=>{try{const blob=await api(`/cards/${id}/pdf`,token);const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`smartnet_batch_${id}.pdf`;a.click();URL.revokeObjectURL(url);}catch(e){setError(e.message);}}}/></div>
        </section> : <section className="page-section">
          <div className="welcome-row"><div><h2>مرحباً، {username}</h2><p className="muted">تابع باقتك وحالة اشتراكك واستخدم المساعد الذكي للدعم.</p></div><span className={userProfile?.is_active ? "status-pill good" : "status-pill warn"}>{userProfile?.is_active ? "الحساب نشط" : "الحساب غير نشط"}</span></div>
          <div className="stats-grid">
            <Stat icon={CreditCard} label="الباقة الحالية" value={userProfile?.plan || "—"} note="نوع الاشتراك"/>
            <Stat icon={CalendarClock} label="تاريخ الانتهاء" value={userProfile?.subscription_expires ? new Date(userProfile.subscription_expires).toLocaleDateString("ar") : "—"} note="موعد انتهاء الاشتراك"/>
            <Stat icon={MessageCircle} label="المتبقي من رسائل اليوم" value={chatQuota?.unlimited ? "∞" : (chatQuota?.remaining_today ?? "—")} note={chatQuota?.daily_limit ? `${chatQuota.used_today}/${chatQuota.daily_limit} مستخدمة` : "حسب باقتك"}/>
            <Stat icon={Wifi} label="الراوتر" value={router?.version || "غير متصل"} note="حالة الشبكة"/>
          </div>
          <div className="two-col">
            <div className="panel glass"><div className="panel-head"><h3><ShieldCheck size={18}/> صلاحيات حسابك</h3></div>
              <ul className="check-list">
                <li><span className={userProfile?.can_manage_cards ? "check-dot" : "warn-dot"}/><span>إدارة الكروت</span><b>{userProfile?.can_manage_cards ? "متاحة" : "غير متاحة"}</b></li>
                <li><span className={userProfile?.can_manage_users ? "check-dot" : "warn-dot"}/><span>إدارة المستخدمين</span><b>{userProfile?.can_manage_users ? "متاحة" : "غير متاحة"}</b></li>
                <li><span className={userProfile?.can_reboot_network ? "check-dot" : "warn-dot"}/><span>إعادة تشغيل الشبكة</span><b>{userProfile?.can_reboot_network ? "متاحة" : "غير متاحة"}</b></li>
              </ul>
            </div>
            <div className="panel glass"><div className="panel-head"><h3><MessageCircle size={18}/> الدعم الذكي</h3></div>
              <p className="muted">استخدم المساعد للاستفسار عن باقتك أو مشاكل الاتصال أو طلب الدعم.</p>
              <button className="primary full" onClick={()=>setPage("chat")}>فتح المساعد الذكي</button>
              {userProfile?.can_reboot_network && routerInfo?.demo && <button className="danger-btn full" onClick={reboot}><Power size={16}/> إعادة تشغيل الشبكة</button>}
            </div>
          </div>
        </section>)}
        {page==="network" && !isAdmin && <section className="page-section"><div className="section-intro"><div><h2>شبكتي والراوتر</h2><p className="muted">ربط راوتر MikroTik عبر API-SSL على المنفذ 8729.</p></div></div><div className="panel glass"><h3>بيانات الاتصال</h3><p className="muted">{routerInfo?.demo?"وضع المحاكاة مفعّل؛ لا يتم الاتصال بأجهزة حقيقية.":routerInfo?.connected?"تم ربط "+routerInfo.host:"لم يتم ربط راوتر خاص بحسابك."}</p><form className="form-stack" onSubmit={connectRouter}><label>IP الراوتر<input value={routerHost} onChange={e=>setRouterHost(e.target.value)} placeholder="192.168.88.2" required/></label><label>اسم مستخدم الراوتر<input value={routerUser} onChange={e=>setRouterUser(e.target.value)} autoComplete="off" required/></label><label>كلمة مرور الراوتر<input type="password" value={routerPassword} onChange={e=>setRouterPassword(e.target.value)} autoComplete="new-password" required/></label><button className="primary" disabled={networkBusy || routerInfo?.demo}>{networkBusy?"جارٍ الاتصال...":"اختبار الاتصال والربط"}</button></form><p className="muted">يجب أن تخصص الإدارة عنواناً خاصاً لحسابك، مع شهادة TLS صحيحة وحساب RouterOS محدود الصلاحيات. بيانات الدخول تبقى في ذاكرة الخادم إلى أن تفصل الربط أو تعيد تشغيل الخادم.</p>{routerInfo?.connected&&<button className="secondary" onClick={removeRouter}>فصل الراوتر</button>}</div></section>}
        {page==="chat" && !isAdmin && <section className="page-section">
          <div className="section-intro"><div><h2>المساعد الذكي والدعم</h2><p className="muted">محادثتك خاصة بحسابك، وتُحفظ للرجوع إليها.</p></div><span className="status-pill good">{chatQuota?.unlimited ? "رسائل غير محدودة" : `المتبقي: ${chatQuota?.remaining_today ?? "—"}`}</span></div>
          <div className="panel chat-panel"><div className="chat-suggestions"><b>اقتراحات لبدء المحادثة</b><div className="row-actions">{["ما حالة الراوتر؟","ما هي صلاحيات باقتي؟","كيف أضيف فئات كروت لشبكتي؟","كيف أربط راوتر MikroTik؟","كيف أطبع الكروت بتصميم خاص؟","الشبكة بطيئة، كيف أشخص المشكلة؟"].map(q=><button key={q} className="secondary" type="button" onClick={()=>setChatDraft(q)}>{q}</button>)}</div><small className="muted">لا ترسل كلمة مرور الراوتر في المحادثة. استخدم صفحة شبكتي للربط.</small></div>
            <div className="chat-messages">
              {chatMessages.map(item=><div key={item.id} className={item.sender==="client"?"chat-row own":"chat-row"}>
                <div className="chat-avatar">{item.sender==="client"?"أنت":<img src={assistantAvatar} alt="مساعد أساس"/>}</div>
                <div className="chat-content"><small>{item.sender==="client"?"أنت":"مساعد SmartNet"} · {item.created_at ? new Date(item.created_at).toLocaleString("ar") : ""}</small><p>{item.message}</p></div>
              </div>)}
              {!chatMessages.length && <Empty text="ابدأ المحادثة بكتابة سؤالك عن الشبكة أو الاشتراك."/>}
            </div>
            <form className="chat-compose" onSubmit={sendChat}>
              <input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} placeholder="اكتب رسالتك هنا..." maxLength={1500} required/>
              <button className="primary" disabled={sendingChat || !chatDraft.trim()}>{sendingChat?"جارٍ الإرسال...":"إرسال"}</button>
            </form>
          </div>
        </section>}
        {page==="router" && <section className="page-section">
          <div className="section-intro"><div><h2>الراوتر والمستخدمون</h2><p className="muted">إدارة جلسات Hotspot ومراقبة حالة MikroTik.</p></div><button className="danger-btn" onClick={reboot}><Power size={17}/> إعادة تشغيل الراوتر</button></div>
          <div className="stats-grid compact"><Stat icon={Activity} label="المستخدمون النشطون" value={users.length}/><Stat icon={Router} label="الموديل" value={router?.["board-name"] || router?.board_name || "—"}/><Stat icon={Activity} label="CPU" value={router?.["cpu-load"] ?? router?.cpu_load ?? "—"}/></div>
          <div className="panel glass"><div className="panel-head"><h3>الجلسات النشطة</h3><button className="icon-btn" onClick={loadAll}><RefreshCw size={17}/></button></div>
            {users.length ? <div className="table-wrap"><table><thead><tr><th>المستخدم</th><th>IP</th><th>MAC</th><th>مدة الاتصال</th><th>الإجراء</th></tr></thead><tbody>{users.map((u,i)=><tr key={u.id||u.username||i}><td className="mono">{u.user||u.name||u.username||"—"}</td><td className="mono">{u.address||u.ip||"—"}</td><td className="mono">{u["mac-address"]||u.mac||"—"}</td><td>{u.uptime||"—"}</td><td><button className="table-action danger" onClick={()=>{const target=u.user||u.name||u.username;if(window.confirm("فصل المستخدم "+target+" من شبكة Hotspot؟")) action(()=>api("/mikrotik/users/"+encodeURIComponent(target)+"/disconnect",token,{method:"POST"}),"تم تنفيذ عملية الفصل وتسجيلها.");}}>فصل</button></td></tr>)}</tbody></table></div>:<Empty text="لا توجد جلسات أو تعذر جلب المستخدمين."/>}
          </div>

          {isAdmin && <div className="panel glass">
            <div className="panel-head"><h3>طلبات عمليات الشبكة وموافقاتها</h3><button className="icon-btn" onClick={loadAll}><RefreshCw size={17}/></button></div>
            {networkActionRequests.filter(item=>item.status==="pending").length ? <div className="table-wrap"><table>
              <thead><tr><th>العملية</th><th>الهدف</th><th>مقدم الطلب</th><th>التاريخ</th><th>المراجعة</th></tr></thead>
              <tbody>{networkActionRequests.filter(item=>item.status==="pending").map(item=><tr key={item.id}>
                <td>{item.action==="reboot_router"?"إعادة تشغيل الراوتر":"فصل مستخدم"}</td><td>{item.target||"—"}</td><td>{item.requested_by}</td>
                <td>{item.requested_at?new Date(item.requested_at).toLocaleString("ar"):"—"}</td>
                <td><div className="row-actions"><button className="approve-btn" onClick={()=>reviewNetworkRequest(item.id,true)}>اعتماد وتنفيذ</button><button className="table-action danger" onClick={()=>reviewNetworkRequest(item.id,false)}>رفض</button></div></td>
              </tr>)}</tbody></table></div> : <Empty text="لا توجد طلبات شبكة بانتظار المراجعة."/>}
          </div>}
          {isAdmin && <div className="panel glass">
            <div className="panel-head"><h3>المراقبة الذكية للراوتر</h3><button className="secondary" onClick={runNetworkDiagnostic}>تشخيص مشكلة</button></div>
            {networkObservations.length ? <div className="table-wrap"><table>
              <thead><tr><th>الحالة</th><th>وقت القراءة</th><th>CPU</th><th>الذاكرة الحرة MB</th><th>الجلسات</th><th>تحذير</th></tr></thead>
              <tbody>{networkObservations.slice(0,10).map(item=><tr key={item.id}>
                <td><span className={item.status==="healthy"?"status-pill good":"status-pill warn"}>{item.status}</span></td>
                <td>{item.observed_at?new Date(item.observed_at).toLocaleString("ar"):"—"}</td>
                <td>{item.cpu_load??"—"}</td><td>{item.free_memory_mb??"—"}</td><td>{item.active_users_count??"—"}</td><td>{item.warning||"—"}</td>
              </tr>)}</tbody></table></div> : <Empty text="لم تُجمع أي قراءة بعد. تحقق من إعداد وكيل المراقبة واتصال الراوتر."/>}
            {diagnosticResult && <div className="registration-info">
              <b>نتيجة التشخيص — {diagnosticResult.model}</b><p>{diagnosticResult.diagnosis}</p>
              <small className="muted">تقرير للقراءة فقط · {diagnosticResult.observation?.observed_at||"لا توجد قراءة مسجلة"}</small>
              <ul>{(diagnosticResult.sources||[]).map(source=><li key={source}><a href={source} target="_blank" rel="noreferrer">{source}</a></li>)}</ul>
            </div>}
          </div>}
        </section>}
        {page==="cards" && <section className="page-section">
          <div className="section-intro"><div><h2>إصدار كروت Hotspot</h2><p className="muted">إنشاء حسابات على الراوتر وإنتاج ورقة PDF للطباعة.</p></div></div>
          {!isAdmin&&<div className="panel glass"><div className="panel-head"><h3>فئات شبكتي</h3><button className="secondary" onClick={loadProfiles}>جلب فئات الراوتر</button></div><form className="generate-form" onSubmit={addCategory}><label>اسم الفئة<input value={categoryName} onChange={e=>setCategoryName(e.target.value)} maxLength={80} placeholder="500 ريال" required/></label><label>اسم الفئة في الراوتر<input value={categoryProfile} onChange={e=>setCategoryProfile(e.target.value)} maxLength={80} list="router-profiles" placeholder="500" required/><datalist id="router-profiles">{routerProfiles.map(p=><option key={p} value={p}/>)}</datalist></label><button className="primary">إضافة فئة</button></form><p className="muted">الفئة تحفظ باسم حسابك وتربط باسم Profile موجود على الراوتر. لا تنشئ Profile على الجهاز تلقائياً.</p>{categories.map(c=><div key={c.id} className="row-actions"><span>{c.name} — {c.profile}</span><button className="table-action danger" onClick={()=>action(async()=>{await api("/client/network/categories/"+c.id,token,{method:"DELETE"});setCategories(old=>old.filter(x=>x.id!==c.id));setProfile("1 Day");},"تم حذف الفئة.")}>حذف</button></div>)}</div>}
          <div className="panel glass"><h3>تصميم الكرت الخاص بك</h3><p className="muted">ارفع صورة التصميم كاملة، وحدد موضع رقم المستخدم وكلمة المرور كنسبة من عرض وارتفاع الصورة.</p><label>صورة الكرت<input id="card-artwork-file" type="file" accept="image/png,image/jpeg,image/webp" onChange={readArtwork}/></label>{artwork&&<><div className="card-art-preview"><img src={artwork} alt="تصميم الكرت"/><span style={{left:layout.user_x*100+"%",top:layout.user_y*100+"%"}}>12345678</span><span style={{left:layout.pass_x*100+"%",top:layout.pass_y*100+"%"}}>87654321</span></div><div className="detail-grid">{[["user_x","موضع المستخدم أفقي"],["user_y","موضع المستخدم عمودي"],["pass_x","موضع كلمة المرور أفقي"],["pass_y","موضع كلمة المرور عمودي"]].map(([key,label])=><label key={key}>{label}<input type="range" min={key.endsWith("_x")?2:8} max={key.endsWith("_x")?65:92} value={Math.round(layout[key]*100)} onChange={e=>setLayout(old=>({...old,[key]:Number(e.target.value)/100}))}/></label>)}</div><button className="secondary" onClick={()=>{setArtwork(null);const input=document.getElementById("card-artwork-file");if(input)input.value="";}}>إزالة التصميم</button></>}</div>
          <div className="panel generator"><div><h3><Plus size={18}/> دفعة جديدة</h3><p className="muted">تأكد من وجود Profile بنفس الاسم على جهاز MikroTik قبل التوليد.</p></div>
            <form className="generate-form" onSubmit={generateCards}><label>عدد الكروت<input type="number" min="1" max={!isAdmin&&userProfile?.plan==="semi_annual"?100:1000} value={count} onChange={e=>setCount(e.target.value)} required/></label><label>Profile<select value={profile} onChange={e=>setProfile(e.target.value)}>{Array.from(new Set([...(routerInfo?.connected ? routerProfiles : ["1 Day","1 Week","1 Month"]),...categories.map(c=>c.profile)])).map(p=><option key={p} value={p}>{categories.find(c=>c.profile===p)?.name||p}</option>)}</select></label><button className="primary" disabled={generating}><FileDown size={17}/>{generating?"جارٍ التوليد...":"توليد وتنزيل PDF"}</button></form>
          </div>
          <div className="panel glass"><div className="panel-head"><h3>سجل الدفعات</h3><span className="muted">{batches.length} دفعة</span></div><BatchTable batches={batches} onDownload={async id=>{try{const blob=await api(`/cards/${id}/pdf`,token);const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`smartnet_batch_${id}.pdf`;a.click();URL.revokeObjectURL(url);}catch(e){setError(e.message);}}}/></div>
        </section>}
        {page==="clients" && <section className="page-section">
          <div className="section-intro"><div><h2>المشتركون</h2><p className="muted">عرض حسابات العملاء ومدد صلاحيتها وإدارتها.</p></div><div className="search-box"><Search size={17}/><input placeholder="ابحث باسم المستخدم" value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
          <div className="panel glass"><div className="table-wrap"><table><thead><tr><th>المستخدم</th><th>الباقة</th><th>الحالة</th><th>انتهاء الاشتراك</th><th>إجراءات</th></tr></thead><tbody>{filteredClients.map(c=><tr key={c.id}><td className="mono">{c.username}</td><td><span className="plan-tag">{c.plan||"شهري"}</span></td><td><span className={c.is_active?"status-pill good":"status-pill warn"}>{c.is_active?"نشط":"معطل"}</span></td><td>{c.subscription_expires?new Date(c.subscription_expires).toLocaleString("ar"): "غير محدد"}</td><td><div className="row-actions"><button className="table-action" onClick={()=>{const days=window.prompt("عدد أيام التمديد؟","30");if(days && Number(days)>0) action(()=>api(`/auth/clients/${c.id}/extend?days=${Number(days)}`,token,{method:"POST"}),"تم تمديد الاشتراك.");}}>تمديد</button><button className="table-action danger" onClick={()=>{if(window.confirm("تعطيل هذا المشترك؟")) action(()=>api(`/auth/clients/${c.id}/deactivate`,token,{method:"POST"}),"تم تعطيل المشترك.");}}>تعطيل</button></div></td></tr>)}</tbody></table></div>{!filteredClients.length&&<Empty text="لا توجد نتائج مطابقة."/>}</div>
        </section>}
        {isAdmin && page==="payments" && <section className="page-section">
          <div className="section-intro"><div><h2>طلبات الاشتراك والدفع</h2><p className="muted">راجع إشعار الدفع أو صورة الحوالة قبل اعتماد حساب العميل.</p><p className="muted" role="status" data-testid="registration-sync-status">{registrationUpdatedAt ? "آخر تحديث: " + registrationUpdatedAt.toLocaleTimeString("ar") : registrationLoading ? "جارٍ جلب الطلبات..." : "لم يتم جلب الطلبات بعد"}</p></div><button type="button" className="secondary" onClick={()=>void refreshRegistrations({force:true})} disabled={registrationLoading}><RefreshCw size={16} className={registrationLoading?"spin":""}/> تحديث الطلبات</button></div>
          {registrationError && <div className="alert error" role="alert"><AlertTriangle size={17}/>{registrationError}{registrationUpdatedAt && " — البيانات المعروضة من آخر تحديث ناجح."}</div>}
          <div className="alert warning"><AlertTriangle size={18}/> رفع صورة الحوالة لا يؤكد الدفع تلقائياً. تحقق من التحويل في حسابك أو بوابة الدفع قبل الموافقة. الدفع التجريبي صالح للاختبار المحلي فقط.</div>
          <div className="panel glass">
            <div className="panel-head"><h3>مطابقة الحوالات وكشوف الحساب</h3><span className="muted">الإجمالي الموثق: {paymentReconciliation?.verified_total||"0.00"} USD</span></div>
            <p className="muted">ارفع كشف CSV موحداً يحتوي الأعمدة reference,amount,currency,status. المطابقة للعرض فقط ولا تؤكد دفعاً أو تفعّل اشتراكاً.</p>
            <label>ملف كشف الحساب CSV<input type="file" accept=".csv,text/csv" onChange={uploadReconciliationStatement} disabled={statementUploading}/></label>
            {statementUploading && <p className="muted">جارٍ مطابقة الكشف...</p>}
            {paymentReconciliation && <div className="stats-grid compact">
              <Stat icon={CheckCircle2} label="مدفوعات موثقة" value={paymentReconciliation.verified_count}/>
              <Stat icon={CalendarClock} label="مدفوعة بانتظار التفعيل" value={paymentReconciliation.paid_pending_activation?.length||0}/>
              <Stat icon={AlertTriangle} label="إيصالات تحتاج مراجعة" value={paymentReconciliation.receipts_waiting_finance_review?.length||0}/>
              <Stat icon={CreditCard} label="مراجع مكررة" value={paymentReconciliation.duplicate_references?.length||0}/>
            </div>}
            {statementResult && <div className="registration-info">
              <b>نتيجة المطابقة الأخيرة</b>
              <span>متطابقة: {statementResult.matched?.length||0}</span>
              <span>اختلافات: {statementResult.mismatches?.length||0}</span>
              <span>موجودة في الكشف فقط: {statementResult.external_only?.length||0}</span>
              <span>موجودة في النظام فقط: {statementResult.internal_only?.length||0}</span>
              <span>صفوف غير صالحة: {statementResult.invalid_rows?.length||0}</span>
              <small className="muted">SHA256: {statementResult.statement_sha256}</small>
            </div>}
          </div>
          <div className="panel glass"><div className="table-wrap"><table><thead><tr><th>رقم الطلب</th><th>المستخدم</th><th>الباقة</th><th>المبلغ</th><th>الدفع</th><th>الحوالة</th><th>الإجراء</th></tr></thead><tbody>{registrations.map(r=><tr key={r.id}><td>#{r.id}</td><td className="mono">{r.username}</td><td>{r.plan}</td><td>{r.price} USD</td><td><span className={r.paid?"status-pill good":"status-pill warn"}>{r.demo_payment?"دفع تجريبي":r.paid?"مسجل كمدفوع":"بانتظار الدفع"}</span></td><td>{r.receipt_image?<button className="table-action" onClick={()=>downloadReceipt(r.id)}><Eye size={15}/> عرض</button>:"—"}</td><td><div className="row-actions">
            {!r.processed&&(!r.paid||!r.activation_allowed)&&<button className="table-action" onClick={()=>verifyManualPayment(r)}>تأكيد وصول المبلغ</button>}
            {!r.processed&&r.activation_allowed&&<button className="approve-btn" onClick={()=>{if(window.confirm(r.demo_payment?"تفعيل حساب العميل في البيئة التجريبية؟ لا يمثل ذلك دفعاً حقيقياً.":"تفعيل حساب العميل الآن؟")) action(()=>api(`/auth/registrations/${r.id}/approve`,token,{method:"POST"}),"تم اعتماد الاشتراك.")}}><CheckCircle2 size={15}/> اعتماد الاشتراك</button>}
            {r.processed&&<span className="muted">معتمد</span>}
            {!r.processed&&r.paid&&!r.activation_allowed&&<span className="muted">يتطلب توثيق دفع حقيقي</span>}
          </div></td></tr>)}</tbody></table></div>{!registrations.length&&<Empty text={registrationError?"تعذر التأكد من وجود الطلبات.":registrationUpdatedAt?"لا توجد طلبات تسجيل حالياً.":"جارٍ تحميل طلبات الاشتراك..."}/>}</div>
        </section>}
        <footer className="footer"><span>SmartNet v1.1.0</span><span>لوحة إدارة الشبكة</span></footer>
      </div>
    </main>
  </div>;
}

function BatchTable({ batches, onDownload }) {
  if (!batches?.length) return <Empty text="لا توجد دفعات كروت حتى الآن." />;
  return <div className="table-wrap"><table><thead><tr><th>رقم الدفعة</th><th>Profile</th><th>عدد الكروت</th><th>تاريخ الإنشاء</th><th>الملف</th></tr></thead><tbody>{batches.map(b=><tr key={b.id}><td>#{b.id}</td><td>{b.profile}</td><td>{b.count}</td><td>{b.created_at?new Date(b.created_at).toLocaleString("ar"):"—"}</td><td><button className="table-action" onClick={()=>onDownload(b.id)}><FileDown size={15}/> PDF</button></td></tr>)}</tbody></table></div>;
}
function Empty({ text }) { return <div className="empty-state"><Layers3 size={25}/><span>{text}</span></div>; }

export default App;
