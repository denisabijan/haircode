import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import {
  demoProfile,
  emptyProfile,
  type Profile,
  type Scan,
  type HairReport,
} from "./domain";
export type Data = {
  profile: Profile;
  profileSaved: boolean;
  report: HairReport | null;
  scans: Scan[];
  completed: Record<string, string[]>;
};
const base = (demo: boolean): Data => ({
  profile: demo ? { ...demoProfile } : { ...emptyProfile },
  profileSaved: demo,
  report: null,
  scans: [],
  completed: {},
});
const key = "haircode-web-demo-v1";
export async function loadData(uid: string | null): Promise<Data> {
  if (!uid) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...base(true), ...JSON.parse(raw) } : base(true);
    } catch {
      return base(true);
    }
  }
  if (!db) throw new Error("Firebase is not configured.");
  const snapshot = await getDoc(
    doc(db, "users", uid, "haircodeWeb", "workspace"),
  );
  return snapshot.exists()
    ? ({ ...base(false), ...snapshot.data() } as Data)
    : base(false);
}
export async function saveData(uid: string | null, data: Data) {
  if (!uid) {
    localStorage.setItem(key, JSON.stringify(data));
    return;
  }
  if (!db) throw new Error("Firebase is not configured.");
  // A single small document is easy to understand in a portfolio prototype.
  await setDoc(doc(db, "users", uid, "haircodeWeb", "workspace"), data);
}
export function initialData() {
  return base(true);
}
