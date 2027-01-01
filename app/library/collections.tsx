"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  deleteCollection, entryKey, saveCollection, useCollections, useLibrary, type Collection, type LibraryEntry
} from "../library-store";

export function Collections() {
  const entries = useLibrary();
  const collections = useCollections();
  const [error, setError] = useState("");

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name") ?? "").trim().slice(0, 80);
    if (!name) return;
    try {
      saveCollection({ id: crypto.randomUUID(), name, items: [] });
      setError("");
      form.reset();
    } catch {
      setError("Browser storage is unavailable. Collection could not be saved.");
    }
  }

  function update(event: FormEvent<HTMLFormElement>, collection: Collection) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim().slice(0, 80);
    if (!name) return;
    try {
      saveCollection({ ...collection, name, items: data.getAll("item").map(String) });
      setError("");
    } catch {
      setError("Browser storage is unavailable. Collection could not be saved.");
    }
  }

  function remove(id: string) {
    try {
      deleteCollection(id);
      setError("");
    } catch {
      setError("Browser storage is unavailable. Collection could not be removed.");
    }
  }

  if (!entries || !collections) return <p className="muted">Loading collections…</p>;

  const saved = new Map(entries.map((entry) => [entryKey(entry), entry]));
  return <section className="result-group" aria-labelledby="collections-title">
    <h2 id="collections-title">Collections</h2>
    {error && <p role="alert">{error}</p>}
    <form className="workspace-actions" onSubmit={create}>
      <label className="form-field"><span>New collection</span>
        <input name="name" maxLength={80} required placeholder="Name your collection" /></label>
      <button className="library-button">Create collection</button>
    </form>
    {collections.length === 0 && <p className="muted">Create a collection to group your saved items.</p>}
    {collections.map((collection) => <CollectionCard key={collection.id} collection={collection}
      entries={entries} saved={saved} update={update} remove={remove} />)}
  </section>;
}

function CollectionCard({ collection, entries, saved, update, remove }: {
  collection: Collection; entries: LibraryEntry[]; saved: Map<string, LibraryEntry>;
  update: (event: FormEvent<HTMLFormElement>, collection: Collection) => void;
  remove: (id: string) => void;
}) {
  return <article className="workspace-row">
    <h3>{collection.name}</h3>
    {collection.items.length > 0 && <ul className="archive-list">
      {collection.items.map((key) => {
        const entry = saved.get(key);
        if (!entry) return null;
        if (entry.kind === "merch") {
          return <li key={key}><span className="entry-row"><span className="entry-title">{entry.title}</span></span></li>;
        }
        return <li key={key}><Link className="entry-row" href={`/${entry.kind}/${encodeURIComponent(entry.slug)}`}>
          <span className="entry-title">{entry.title}</span><span aria-hidden="true" className="entry-arrow">↗</span>
        </Link></li>;
      })}
    </ul>}
    <details><summary>Edit collection</summary>
      <form className="workspace-form" onSubmit={(event) => update(event, collection)}>
        <label className="form-field"><span>Name</span>
          <input name="name" required maxLength={80} defaultValue={collection.name} /></label>
        {entries.length > 0 ? <fieldset className="collection-items"><legend>Saved items</legend>
          {entries.map((entry) => <label className="workspace-check" key={entryKey(entry)}>
            <input type="checkbox" name="item" value={entryKey(entry)} defaultChecked={collection.items.includes(entryKey(entry))} />
            {entry.title}
          </label>)}
        </fieldset> : <p className="muted">Save an item to add it here.</p>}
        <button className="action">Save collection</button>
      </form>
      <button className="library-button" type="button" onClick={() => remove(collection.id)}>Delete collection</button>
    </details>
  </article>;
}
