import { useState } from "react";
import { Bookmark, Heart, Trash2, ArrowRight, Search } from "lucide-react";
import { type Scan } from "../domain";
export default function JournalPage({
  scans,
  onChange,
  onOpen,
}: {
  scans: Scan[];
  onChange: (scans: Scan[]) => void;
  onOpen: () => void;
}) {
  const [onlyFav, setOnlyFav] = useState(false),
    [query, setQuery] = useState("");
  const filtered = scans.filter(
    (s) =>
      (!onlyFav || s.favorite) &&
      (s.product.name + " " + s.product.brand + " " + s.product.ingredients)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="page-content">
      <div className="page-intro">
        <span className="eyebrow">
          <Bookmark size={14} /> PERSONAL JOURNAL
        </span>
        <h1>Your shelf, decoded.</h1>
        <p>Keep the ingredient checks you want to come back to.</p>
      </div>
      <div className="journal-tools">
        <div className="search-inline">
          <Search size={19} />
          <input
            aria-label="Search journal"
            placeholder="Search products"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          className={"chip " + (onlyFav ? "active" : "")}
          onClick={() => setOnlyFav(!onlyFav)}
          aria-pressed={onlyFav}
        >
          <Heart size={17} /> Favorites only
        </button>
      </div>
      {!filtered.length ? (
        <div className="panel empty">
          <Bookmark size={36} />
          <h2>
            {scans.length ? "No matching products" : "Your journal is empty."}
          </h2>
          <p>
            {scans.length
              ? "Try a different search or filter."
              : "Check a product and save it to start your personal ingredient library."}
          </p>
          {!scans.length && (
            <button className="primary" onClick={onOpen}>
              Check a product <ArrowRight size={17} />
            </button>
          )}
        </div>
      ) : (
        <div className="journal-grid">
          {filtered.map((s) => (
            <article className="panel journal-item" key={s.id}>
              <div className="flex-between">
                <span
                  className={
                    "tag " +
                    (s.result.verdict === "Avoid-list match" ? "warning" : "")
                  }
                >
                  {s.result.verdict}
                </span>
                <button
                  aria-label={s.favorite ? "Remove favorite" : "Add favorite"}
                  className={"icon-button " + (s.favorite ? "favorited" : "")}
                  onClick={() =>
                    onChange(
                      scans.map((x) =>
                        x.id === s.id ? { ...x, favorite: !x.favorite } : x,
                      ),
                    )
                  }
                >
                  <Heart
                    size={20}
                    fill={s.favorite ? "currentColor" : "none"}
                  />
                </button>
              </div>
              <h2>{s.product.name || "Untitled product"}</h2>
              <p>
                {s.product.brand || "Unspecified brand"} ·{" "}
                {new Date(s.date).toLocaleDateString()}
              </p>
              <p>{s.result.explanation}</p>
              <details>
                <summary>View ingredients</summary>
                <p>{s.product.ingredients}</p>
                {s.result.aiNotes && <p>{s.result.aiNotes}</p>}
              </details>
              <button
                className="text-button"
                onClick={() => {
                  if (confirm("Delete this saved check?"))
                    onChange(scans.filter((x) => x.id !== s.id));
                }}
              >
                <Trash2 size={16} /> Delete
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
