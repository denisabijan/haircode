import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Barcode,
  BookOpen,
  CheckCircle,
  CircleUserRound,
  Droplets,
  Fingerprint,
  FlaskConical,
  Heart,
  LogOut,
  Sparkles,
  Waves,
} from "lucide-react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth, emulatorMode } from "./firebase";
import { initialData, loadData, saveData, type Data } from "./storage";
import type { Scan, Profile, HairReport } from "./domain";
import Routine from "./components/Routine";
import AuthDialog from "./components/AuthDialog";
import ProfilePage from "./pages/ProfilePage";
import ProductPage from "./pages/ProductPage";
import JournalPage from "./pages/JournalPage";

const pages = [
  ["home", "Overview"],
  ["profile", "Hair profile"],
  ["products", "Product lab"],
  ["routine", "My routine"],
  ["journal", "Journal"],
] as const;
type Page = (typeof pages)[number][0];
const currentPage = (): Page =>
  pages.some(([id]) => id === location.hash.slice(1))
    ? (location.hash.slice(1) as Page)
    : "home";

function Home({
  data,
  navigate,
  onToggle,
}: {
  data: Data;
  navigate: (page: Page) => void;
  onToggle: (key: string, id: string) => void;
}) {
  const { profile, profileSaved } = data;
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <h1>
            Good hair starts
            <br />
            with <em>knowing</em>
            <br />
            yours<span className="period">.</span>
          </h1>
          <p>
            Understand your hair, decode the products you use, and make every
            day a little better for your strands.
          </p>
          <div className="button-row">
            <button
              className="primary hero-cta"
              onClick={() => navigate("profile")}
            >
              Discover your hair <ArrowUpRight size={20} />
            </button>
            <button className="hero-link" onClick={() => navigate("products")}>
              Check a product <ArrowRight size={17} />
            </button>
          </div>
        </div>
        <div className="hero-image">
          <img
            src="/hair-editorial.png"
            alt="Editorial portrait showing long glossy dark wavy hair"
          />
        </div>
      </section>
      <div className="quick-grid">
        <button className="quick-card" onClick={() => navigate("profile")}>
          <div className="quick-icon lavender">
            <Fingerprint size={24} />
          </div>
          <div>
            <strong>Hair profile</strong>
            <span>
              {profileSaved
                ? profile.texture + " · " + profile.scalp + " scalp"
                : "Find your hair's needs"}
            </span>
          </div>
          <ArrowUpRight className="quick-arrow" size={20} />
        </button>
        <button className="quick-card" onClick={() => navigate("products")}>
          <div className="quick-icon lime">
            <Barcode size={24} />
          </div>
          <div>
            <strong>Product lab</strong>
            <span>Barcode & ingredient checker</span>
          </div>
          <ArrowUpRight className="quick-arrow" size={20} />
        </button>
        <button className="quick-card" onClick={() => navigate("journal")}>
          <div className="quick-icon peach">
            <BookOpen size={23} />
          </div>
          <div>
            <strong>Your journal</strong>
            <span>
              {data.scans.length} saved product{" "}
              {data.scans.length === 1 ? "check" : "checks"}
            </span>
          </div>
          <ArrowUpRight className="quick-arrow" size={20} />
        </button>
      </div>
      <Routine
        profile={profile}
        completed={data.completed}
        onToggle={onToggle}
        compact
        onOpen={() => navigate("routine")}
      />
      <section className="profile-summary">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <Fingerprint size={14} /> THE LITTLE DETAILS
            </span>
            <h2>Your hair code.</h2>
            <p>
              {profileSaved
                ? "Your questionnaire at a glance."
                : "Build a profile to personalize your experience."}
            </p>
          </div>
          <button className="text-button" onClick={() => navigate("profile")}>
            Edit profile <ArrowUpRight size={17} />
          </button>
        </div>
        <div className="summary-grid">
          <div>
            <span className="summary-icon">
              <Waves size={22} />
            </span>
            <small>Texture</small>
            <strong>{profileSaved ? profile.texture : "Not set"}</strong>
          </div>
          <div>
            <span className="summary-icon">
              <Droplets size={22} />
            </span>
            <small>Scalp</small>
            <strong>{profileSaved ? profile.scalp : "Not set"}</strong>
          </div>
          <div>
            <span className="summary-icon">
              <Sparkles size={22} />
            </span>
            <small>Focus</small>
            <strong>
              {profileSaved ? profile.goals[0] || "Not set" : "Not set"}
            </strong>
          </div>
          <div>
            <span className="summary-icon">
              <Heart size={22} />
            </span>
            <small>Avoid-list</small>
            <strong>
              {profileSaved
                ? profile.avoid.split(/[,;\n]+/).filter((x) => x.trim())
                    .length + " ingredients"
                : "Not set"}
            </strong>
          </div>
        </div>
      </section>
    </div>
  );
}
export default function App() {
  const [page, setPage] = useState<Page>(currentPage),
    [data, setData] = useState<Data>(initialData),
    [user, setUser] = useState<User | null>(null),
    [authOpen, setAuthOpen] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  const dataRef = useRef(data),
    activeUid = useRef<string | null>(null),
    queue = useRef(Promise.resolve());
  useEffect(() => {
    const listen = () => {
      setPage(currentPage());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", listen);
    return () => window.removeEventListener("hashchange", listen);
  }, []);
  useEffect(() => {
    let active = true,
      generation = 0;
    async function read(next: User | null) {
      const version = ++generation;
      setLoading(true);
      setError("");
      activeUid.current = next?.uid || null;
      setUser(next);
      try {
        const value = await loadData(activeUid.current);
        if (active && version === generation) {
          dataRef.current = value;
          setData(value);
        }
      } catch (e) {
        if (active && version === generation)
          setError(
            "Could not load your data. Check Firebase rules and connection, then reload.",
          );
      } finally {
        if (active && version === generation) setLoading(false);
      }
    }
    const unsubscribe = auth
      ? onAuthStateChanged(auth, (next) => void read(next))
      : (void read(null), () => {});
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const navigate = (id: Page) => {
    location.hash = id;
    setPage(id);
    window.scrollTo(0, 0);
  };
  // Serialize writes so quick checkbox clicks cannot save out of order.
  async function update(change: (previous: Data) => Data) {
    const uid = activeUid.current;
    const job = queue.current
      .catch(() => {})
      .then(async () => {
        if (activeUid.current !== uid)
          throw new Error("Account changed. Try again.");
        const next = change(dataRef.current);
        setSaving(true);
        setError("");
        try {
          await saveData(uid, next);
          if (activeUid.current === uid) {
            dataRef.current = next;
            setData(next);
          }
        } catch (e) {
          setError(
            "Could not save your changes. Check the connection and try again.",
          );
          throw e;
        } finally {
          setSaving(false);
        }
      });
    queue.current = job;
    return job;
  }
  const toggle = (key: string, id: string) =>
    void update((old) => {
      const before = old.completed[key] || [];
      const completed = {
        ...old.completed,
        [key]: before.includes(id)
          ? before.filter((x) => x !== id)
          : [...before, id],
      };
      return {
        ...old,
        completed: Object.fromEntries(Object.entries(completed).slice(-180)),
      };
    }).catch(() => {});
  const saveProfile = (profile: Profile, report?: HairReport) =>
    update((old) => ({
      ...old,
      profile,
      profileSaved: true,
      report: report || null,
    }));
  const saveScan = (scan: Scan) =>
    update((old) => ({ ...old, scans: [scan, ...old.scans].slice(0, 30) }));
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <button
            className="brand"
            onClick={() => navigate("home")}
            aria-label="HairCode home"
          >
            <span className="wordmark">
              haircode<span>.</span>
            </span>
            <span className="brand-caption">Decode your hair.</span>
          </button>
          <nav aria-label="Main navigation">
            {pages.map(([id, label]) => (
              <button
                key={id}
                onClick={() => navigate(id)}
                className={page === id ? "active" : ""}
                aria-current={page === id ? "page" : undefined}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="header-actions">
            {user ? (
              <>
                <span className="account-name">
                  <CircleUserRound size={19} />{" "}
                  {emulatorMode
                    ? "Local test account"
                    : user.email?.split("@")[0]}
                </span>
                <button
                  aria-label="Sign out"
                  className="icon-button"
                  onClick={() =>
                    auth &&
                    signOut(auth).catch(() => setError("Sign out failed."))
                  }
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <span className="demo-label">
                  <span className="tiny-dot" /> Local demo
                </span>
                <button className="sign-in" onClick={() => setAuthOpen(true)}>
                  Sign in <ArrowUpRight size={17} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="main-shell">
        {saving && (
          <div className="save-status" role="status">
            Saving…
          </div>
        )}
        {error && (
          <div className="notice" role="alert">
            {error}
          </div>
        )}
        {loading ? (
          <div className="panel empty">Loading your workspace…</div>
        ) : error.startsWith("Could not load") ? (
          <div className="panel empty">
            <h2>Unable to load account</h2>
            <p>Reload the page after checking your connection.</p>
            <button className="primary" onClick={() => location.reload()}>
              Reload
            </button>
          </div>
        ) : (
          <>
            {page === "home" && (
              <Home data={data} navigate={navigate} onToggle={toggle} />
            )}
            {page === "profile" && (
              <ProfilePage
                key={user?.uid || "demo"}
                profile={data.profile}
                report={data.report}
                live={!!user}
                onSave={saveProfile}
              />
            )}
            {page === "products" && (
              <ProductPage
                profile={data.profile}
                live={!!user}
                profileSaved={data.profileSaved}
                onSave={saveScan}
              />
            )}
            {page === "routine" && (
              <div className="page-content">
                <div className="page-intro">
                  <span className="eyebrow">
                    <CheckCircle size={14} /> YOUR HAIR RITUAL
                  </span>
                  <h1>Make it a habit.</h1>
                  <p>
                    Your flexible daily care checklist. Day and night progress
                    is saved separately.
                  </p>
                </div>
                <Routine
                  profile={data.profile}
                  completed={data.completed}
                  onToggle={toggle}
                />
                <div className="note-banner">
                  <FlaskConical size={24} />
                  <div>
                    <strong>Make it personal.</strong>
                    <p>
                      Update your hair profile to adapt your routine as your
                      needs change.
                    </p>
                  </div>
                  <button
                    className="secondary"
                    onClick={() => navigate("profile")}
                  >
                    Edit hair profile <ArrowUpRight size={17} />
                  </button>
                </div>
              </div>
            )}
            {page === "journal" && (
              <JournalPage
                scans={data.scans}
                onChange={(scans) =>
                  void update((old) => ({ ...old, scans })).catch(() => {})
                }
                onOpen={() => navigate("products")}
              />
            )}
          </>
        )}
      </main>
      <footer>
        <div>
          <span className="wordmark">haircode.</span>
          <p>Decode your hair.</p>
        </div>
        <div className="footer-links">
          <a
            href="https://world.openbeautyfacts.org/"
            target="_blank"
            rel="noreferrer"
          >
            Product data: Open Beauty Facts
          </a>
          <a
            href="https://cosmileeurope.eu/inci/"
            target="_blank"
            rel="noreferrer"
          >
            Ingredient reference: COSMILE Europe
          </a>
        </div>
        <span>Cosmetic guidance, not a medical assessment.</span>
      </footer>
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} />}
    </>
  );
}
