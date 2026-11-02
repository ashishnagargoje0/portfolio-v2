"use client";

import { BlobReader, BlobWriter, ZipWriter } from "@zip.js/zip.js";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { recordAdminActivity } from "@/lib/admin-activity";

type Note = {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
};

type Task = {
  id: string;
  text: string;
  done: boolean;
};

const NOTES_KEY = "ashish-admin-notes-v1";
const TASKS_KEY = "ashish-admin-tasks-v1";


type GalleryItem = {
  id: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
  blob: Blob;
  url: string;
};

type LocalFileItem = {
  id: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
  blob: Blob;
};

type VaultItem = {
  id: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
  salt: number[];
  iv: number[];
  encrypted: Blob;
};

const LOCAL_DB_NAME = "ashish-admin-local-v1";
const LOCAL_STORE = "items";

function openLocalDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(LOCAL_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LOCAL_STORE)) {
        db.createObjectStore(LOCAL_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function localDBPut(value: object): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOCAL_STORE, "readwrite");
    tx.objectStore(LOCAL_STORE).put(value);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}

async function localDBAll(): Promise<Record<string, unknown>[]> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOCAL_STORE, "readonly");
    const request = tx.objectStore(LOCAL_STORE).getAll();
    request.onsuccess = () => {
      db.close();
      resolve(request.result as Record<string, unknown>[]);
    };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

async function localDBDelete(id: string): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOCAL_STORE, "readwrite");
    tx.objectStore(LOCAL_STORE).delete(id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

async function deriveVaultKey(
  password: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  // Copy salt into an ArrayBuffer-backed Uint8Array for TypeScript compatibility.
  const saltBytes = new Uint8Array(salt.length);
  saltBytes.set(salt);

  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: saltBytes.buffer, iterations: 310000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

type DashboardSection = "overview" | "notes" | "tasks" | "vault";

export default function AdminDashboard({
  section = "overview",
}: {
  section?: DashboardSection;
}) {
  const router = useRouter();
  const importRef = useRef<HTMLInputElement>(null);

  const [ready, setReady] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [taskText, setTaskText] = useState("");
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<string[]>([]);
  const [vault, setVault] = useState<VaultItem[]>([]);
  const [localFiles, setLocalFiles] = useState<LocalFileItem[]>([]);
  const [storageBusy, setStorageBusy] = useState(false);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const vaultInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  // Keep the existing one-minute inactivity logout.
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let loggingOut = false;
    let lastRenewal = 0;

    const logoutOnIdle = async () => {
      if (loggingOut) return;
      loggingOut = true;
      try {
        await fetch("/api/admin/logout", {
          method: "POST",
          credentials: "same-origin",
        });
      } finally {
        window.location.replace("/admin/login?reason=idle");
      }
    };

    const renewSession = async () => {
      const now = Date.now();
      if (loggingOut || now - lastRenewal < 20_000) return;
      lastRenewal = now;

      try {
        const response = await fetch("/api/admin/activity", {
          method: "POST",
          credentials: "same-origin",
        });
        if (response.status === 401) await logoutOnIdle();
      } catch {
        // The local inactivity timer remains active.
      }
    };

    const resetIdleTimer = () => {
      if (loggingOut) return;
      clearTimeout(timeout);
      timeout = setTimeout(logoutOnIdle, 60_000);
      void renewSession();
    };

    const events = [
      "mousemove", "mousedown", "keydown",
      "touchstart", "scroll", "click",
    ] as const;

    events.forEach((event) =>
      window.addEventListener(event, resetIdleTimer, { passive: true })
    );
    resetIdleTimer();

    return () => {
      clearTimeout(timeout);
      events.forEach((event) =>
        window.removeEventListener(event, resetIdleTimer)
      );
    };
  }, []);


  // Load local photos and encrypted vault files from this browser's IndexedDB.
  useEffect(() => {
    let cancelled = false;
    let urls: string[] = [];

    async function loadLocalFiles() {
      try {
        const records = await localDBAll();
        if (cancelled) return;

        const galleryRecords = records.filter((r) => r.kind === "gallery");
        const vaultRecords = records.filter((r) => r.kind === "vault");
        const localFileItems: LocalFileItem[] = records
          .filter((r) => r.kind === "file" && typeof r.id === "string" && r.blob instanceof Blob)
          .map((r) => ({
            id: String(r.id),
            name: String(r.name ?? "File"),
            type: String(r.type ?? "application/octet-stream"),
            size: Number(r.size ?? 0),
            createdAt: String(r.createdAt ?? ""),
            blob: r.blob as Blob,
          }));

        const galleryItems: GalleryItem[] = [];
        for (const r of galleryRecords) {
          if (!(r.blob instanceof Blob) || typeof r.id !== "string") continue;
          const url = URL.createObjectURL(r.blob);
          urls.push(url);
          galleryItems.push({
            id: r.id,
            name: String(r.name ?? "Photo"),
            type: String(r.type ?? r.blob.type),
            size: Number(r.size ?? r.blob.size),
            createdAt: String(r.createdAt ?? ""),
            blob: r.blob,
            url,
          });
        }

        const vaultItems: VaultItem[] = vaultRecords
          .filter((r) =>
            typeof r.id === "string" &&
            r.encrypted instanceof Blob &&
            Array.isArray(r.salt) &&
            Array.isArray(r.iv)
          )
          .map((r) => ({
            id: String(r.id),
            name: String(r.name ?? "Encrypted file"),
            type: String(r.type ?? "application/octet-stream"),
            size: Number(r.size ?? 0),
            createdAt: String(r.createdAt ?? ""),
            salt: r.salt as number[],
            iv: r.iv as number[],
            encrypted: r.encrypted as Blob,
          }));

        if (!cancelled) {
          setGallery(galleryItems);
          setVault(vaultItems);
          setLocalFiles(localFileItems);
        } else {
          urls.forEach(URL.revokeObjectURL);
        }
      } catch {
        if (!cancelled) {
          setMessage("Local file storage could not be opened in this browser.");
        }
      }
    }

    void loadLocalFiles();
    return () => {
      cancelled = true;
      urls.forEach(URL.revokeObjectURL);
    };
  }, []);

  async function uploadAnyFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    const imagePattern = /\\.(png|jpe?g|gif|webp|bmp|avif|svg|heic|heif|tiff?)$/i;
    const images = files.filter((f) => f.type.startsWith("image/") || imagePattern.test(f.name));
    const otherFiles = files.filter((f) => !images.includes(f));

    const makeEvent = (items: File[]) =>
      ({ target: { files: items, value: "" } }) as unknown as ChangeEvent<HTMLInputElement>;

    if (images.length) {
      await uploadPhotos(makeEvent(images));
    }
    if (otherFiles.length) {
      await uploadLocalFiles(makeEvent(otherFiles));
    }
  }

  async function uploadPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    // The photo gallery stores images only. Use Upload files for PDFs, ZIPs, etc.
    const images = files.filter((file) =>
      file.type.startsWith("image/") ||
      /\\.(png|jpe?g|gif|webp|bmp|avif|svg|heic|heif)$/i.test(file.name)
    );

    if (!images.length) {
      setMessage("No images selected. Use Upload files for documents and other files.");
      return;
    }

    setStorageBusy(true);
    setMessage("");

    try {
      const added: GalleryItem[] = [];

      for (const file of images) {
        const id = crypto.randomUUID();
        const blob = file.slice(0, file.size, file.type || "application/octet-stream");
        const createdAt = new Date().toISOString();

        await localDBPut({
          id,
          kind: "gallery",
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          createdAt,
          blob,
        });

        added.push({
          id,
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          createdAt,
          blob,
          url: URL.createObjectURL(blob),
        });
      }

      setGallery((current) => [...added, ...current]);
      recordAdminActivity(
        "GALLERY_PHOTOS_UPLOADED",
        `${added.length} photo(s) uploaded.`
      );
      setMessage(`${added.length} photo(s) saved in this browser.`);
    } catch (error) {
      console.error("Gallery save error:", error);
      setMessage("Photo save failed. Check browser storage space and site permissions.");
    } finally {
      setStorageBusy(false);
    }
  }


  async function downloadSelectedPhotosZip() {
    const selectedPhotos = gallery.filter((item) =>
      selectedPhotoIds.includes(item.id)
    );
    const selectedFiles = localFiles.filter((item) =>
      selectedPhotoIds.includes(item.id)
    );
    const selected = [...selectedPhotos, ...selectedFiles];

    if (!selected.length) {
      setMessage("Tick at least one photo before creating a ZIP.");
      return;
    }

    const password = window.prompt(
      "Set a ZIP password (at least 12 characters). Keep it safe; recovery is not available."
    );
    if (!password) return;

    if (password.length < 12) {
      setMessage("Use a ZIP password with at least 12 characters.");
      return;
    }

    const confirmation = window.prompt("Re-enter the ZIP password to confirm.");
    if (confirmation !== password) {
      setMessage("Passwords did not match. ZIP was not created.");
      return;
    }

    setStorageBusy(true);
    let writer: ZipWriter<Blob> | undefined;

    try {
      writer = new ZipWriter(
        new BlobWriter("application/zip"),
        {
          password,
          zipCrypto: false,
          encryptionStrength: 3,
        }
      );

      const usedNames = new Set<string>();

      for (const item of selected) {
        let filename = item.name || "photo";
        if (usedNames.has(filename)) {
          const dot = filename.lastIndexOf(".");
          const base = dot > 0 ? filename.slice(0, dot) : filename;
          const ext = dot > 0 ? filename.slice(dot) : "";
          let n = 2;
          while (usedNames.has(`${base} (${n})${ext}`)) n++;
          filename = `${base} (${n})${ext}`;
        }
        usedNames.add(filename);
        await writer.add(filename, new BlobReader(item.blob));
      }

      const zipBlob = await writer.close();
      writer = undefined;

      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `selected-files-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 3000);

      setMessage(`Password-protected ZIP created with ${selected.length} file(s).`);
    } catch (error) {
      if (writer) {
        try { await writer.close(); } catch { /* ignore cleanup errors */ }
      }
      console.error("Photo ZIP creation failed:", error);
      setMessage("ZIP creation failed. Check the browser console and try fewer or smaller photos.");
    } finally {
      setStorageBusy(false);
    }
  }

  async function deletePhoto(item: GalleryItem) {
    if (!window.confirm(`Delete "${item.name}" from this gallery?`)) return;
    try {
      await localDBDelete(item.id);
      URL.revokeObjectURL(item.url);
      setGallery((current) => current.filter((x) => x.id !== item.id));
      setSelectedPhotoIds((current) => current.filter((id) => id !== item.id));
      recordAdminActivity("GALLERY_PHOTO_DELETED", "A gallery photo was deleted.");
      setMessage("Photo deleted from local storage.");
    } catch {
      setMessage("Could not delete this photo.");
    }
  }

  async function uploadLocalFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    setStorageBusy(true);
    try {
      const added: LocalFileItem[] = [];
      for (const file of files) {
        const record: LocalFileItem & { kind: string } = {
          id: crypto.randomUUID(),
          kind: "file",
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          createdAt: new Date().toISOString(),
          blob: file,
        };
        await localDBPut(record);
        added.push(record);
      }
      setLocalFiles((current) => [...added, ...current]);
      recordAdminActivity("VAULT_FILE_UPLOADED", `${added.length} file(s) uploaded.`);
      setMessage(`${added.length} file(s) uploaded to this browser.`);
    } catch {
      setMessage("Upload failed. Browser storage may be full or unavailable.");
    } finally {
      setStorageBusy(false);
    }
  }

  async function lockLocalFile(item: LocalFileItem) {
    const password = window.prompt(
      `Create a password for "${item.name}" (minimum 12 characters). Keep it safe; recovery is unavailable.`
    );
    if (password === null) return;
    if (password.length < 12) {
      setMessage("Use a password with at least 12 characters.");
      return;
    }
    const confirmation = window.prompt("Enter the same password again to confirm.");
    if (confirmation !== password) {
      setMessage("Passwords did not match. File was not locked.");
      return;
    }

    setStorageBusy(true);
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveVaultKey(password, salt);
      const bytes = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        await item.blob.arrayBuffer()
      );
      const encrypted = new Blob([bytes], { type: "application/octet-stream" });
      const record = {
        id: item.id,
        kind: "vault",
        name: item.name,
        type: item.type,
        size: item.size,
        createdAt: item.createdAt,
        salt: Array.from(salt),
        iv: Array.from(iv),
        encrypted,
      };

      // Save ciphertext before removing the plaintext record.
      await localDBPut(record);
      try {
        await localDBDelete(item.id);
      } catch {
        setMessage("Encrypted copy saved, but plaintext cleanup failed. Check local storage.");
        return;
      }

      setLocalFiles((current) => current.filter((file) => file.id !== item.id));
      setVault((current) => [record, ...current]);
      recordAdminActivity("VAULT_FILE_LOCKED", "A file was encrypted and locked.");
      setMessage(`"${item.name}" is now locked.`);
    } catch {
      setMessage("Lock failed. The original file should remain available if encryption did not complete.");
    } finally {
      setStorageBusy(false);
    }
  }

  async function deleteLocalFile(item: LocalFileItem) {
    if (!window.confirm(`Permanently delete "${item.name}"?`)) return;
    try {
      await localDBDelete(item.id);
      setLocalFiles((current) => current.filter((file) => file.id !== item.id));
      recordAdminActivity("VAULT_FILE_DELETED", "An unlocked file was deleted.");
      setMessage("File deleted from local storage.");
    } catch {
      setMessage("Could not delete this file.");
    }
  }

  async function downloadVaultFile(item: VaultItem) {
    const password = window.prompt(
      `Set a ZIP password for "${item.name}" (at least 12 characters). Keep it safe; recovery is not available.`
    );
    if (!password) return;

    if (password.length < 12) {
      setMessage("Use a ZIP password with at least 12 characters.");
      return;
    }

    const confirmation = window.prompt("Re-enter the ZIP password to confirm.");
    if (confirmation !== password) {
      setMessage("Passwords did not match. ZIP was not created.");
      return;
    }

    setStorageBusy(true);
    let writer: ZipWriter<Blob> | undefined;

    try {
      const key = await deriveVaultKey(
        password,
        new Uint8Array(item.salt)
      );

      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(item.iv) },
        key,
        await item.encrypted.arrayBuffer()
      );

      const originalBlob = new Blob([decrypted], { type: item.type });

      writer = new ZipWriter(
        new BlobWriter("application/zip"),
        {
          password,
          zipCrypto: false,
          encryptionStrength: 3,
        }
      );

      await writer.add(item.name || "file", new BlobReader(originalBlob));
      const zipBlob = await writer.close();
      writer = undefined;

      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(item.name || "file").replace(/\\.[^.]+$/, "")}-protected.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);

      recordAdminActivity(
        "VAULT_PASSWORD_ZIP_DOWNLOADED",
        "A password-protected ZIP was downloaded from the encrypted vault."
      );
      setMessage("Password-protected ZIP downloaded. Enter the ZIP password when opening it.");
    } catch (error) {
      console.error("Protected ZIP creation failed:", error);
      if (writer) {
        try { await writer.close(); } catch {}
      }
      setMessage("Could not create protected ZIP. Check the vault password and try again.");
    } finally {
      setStorageBusy(false);
    }
  }

  async function deleteVaultFile(item: VaultItem) {
    if (!window.confirm(`Permanently delete encrypted file "${item.name}"?`)) return;
    try {
      await localDBDelete(item.id);
      setVault((current) => current.filter((x) => x.id !== item.id));
      recordAdminActivity("VAULT_ENCRYPTED_FILE_DELETED", "An encrypted file was permanently deleted.");
      setMessage("Encrypted file deleted.");
    } catch {
      setMessage("Could not delete this encrypted file.");
    }
  }

  // Load data only in the browser, after the first render.
  useEffect(() => {
    try {
      const savedNotes = localStorage.getItem(NOTES_KEY);
      const savedTasks = localStorage.getItem(TASKS_KEY);

      if (savedNotes) {
        const parsed: unknown = JSON.parse(savedNotes);
        if (
          Array.isArray(parsed) &&
          parsed.every((n) =>
            n && typeof n.id === "string" &&
            typeof n.title === "string" &&
            typeof n.content === "string" &&
            typeof n.updatedAt === "string"
          )
        ) setNotes(parsed);
      }

      if (savedTasks) {
        const parsed: unknown = JSON.parse(savedTasks);
        if (
          Array.isArray(parsed) &&
          parsed.every((t) =>
            t && typeof t.id === "string" &&
            typeof t.text === "string" &&
            typeof t.done === "boolean"
          )
        ) setTasks(parsed);
      }
    } catch {
      setMessage("Could not read saved data. Import a valid backup if needed.");
    }
    setReady(true);
  }, []);

  // Auto-save after local data has loaded.
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
      localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    } catch {
      setMessage("Browser storage is full or unavailable. Export a backup.");
    }
  }, [notes, tasks, ready]);

  function saveNote() {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    if (!cleanTitle && !cleanContent) {
      setMessage("Enter a title or note first.");
      return;
    }

    const noteTitle = cleanTitle || "Untitled note";
    const updatedAt = new Date().toISOString();

    if (editingId) {
      setNotes((current) => current.map((n) =>
        n.id === editingId
          ? { ...n, title: noteTitle, content: cleanContent, updatedAt }
          : n
      ));
      recordAdminActivity("NOTE_UPDATED", "A note was edited.");
      setMessage("Note updated.");
    } else {
      setNotes((current) => [{
        id: crypto.randomUUID(),
        title: noteTitle,
        content: cleanContent,
        updatedAt,
      }, ...current]);
      recordAdminActivity("NOTE_CREATED", "A new note was created.");
      setMessage("Note saved.");
    }

    setTitle("");
    setContent("");
    setEditingId(null);
  }

  function editNote(note: Note) {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    document.getElementById("private-note-editor")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function deleteNote(id: string) {
    if (!window.confirm("Delete this note?")) return;
    setNotes((current) => current.filter((n) => n.id !== id));
    recordAdminActivity("NOTE_DELETED", "A note was deleted.");
    if (editingId === id) {
      setEditingId(null);
      setTitle("");
      setContent("");
    }
    setMessage("Note deleted.");
  }

  function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = taskText.trim();
    if (!text) return;

    setTasks((current) => [
      { id: crypto.randomUUID(), text, done: false },
      ...current,
    ]);
    recordAdminActivity("TASK_CREATED", "A new task was created.");
    setTaskText("");
    setMessage("Task added.");
  }

  function exportBackup() {
    const data = {
      format: "ashish-admin-local-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      notes,
      tasks,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Backup export started.");
  }

  async function importBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const data: unknown = JSON.parse(await file.text());
      if (
        !data || typeof data !== "object" ||
        !("format" in data) ||
        data.format !== "ashish-admin-local-backup" ||
        !("version" in data) || data.version !== 1 ||
        !("notes" in data) || !Array.isArray(data.notes) ||
        !("tasks" in data) || !Array.isArray(data.tasks)
      ) throw new Error("Invalid backup format.");

      const importedNotes = data.notes as Note[];
      const importedTasks = data.tasks as Task[];

      if (!importedNotes.every((n) =>
        n && typeof n.id === "string" &&
        typeof n.title === "string" &&
        typeof n.content === "string" &&
        typeof n.updatedAt === "string"
      )) throw new Error("Invalid notes data.");

      if (!importedTasks.every((t) =>
        t && typeof t.id === "string" &&
        typeof t.text === "string" &&
        typeof t.done === "boolean"
      )) throw new Error("Invalid tasks data.");

      if (!window.confirm("Replace current notes and tasks with this backup?")) {
        return;
      }

      setNotes(importedNotes);
      setTasks(importedTasks);
      setEditingId(null);
      setTitle("");
      setContent("");
      setMessage("Backup imported. Data will be saved locally.");
    } catch {
      setMessage("Import failed. Choose a valid backup JSON file.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <main className="admin-shell admin-dashboard">
      <section className="admin-card admin-wide">
        <div className="admin-dashboard-top">
          <div>
            <p className="admin-eyebrow">PRIVATE WORKSPACE / 01</p>
            <h1>Welcome, Admin.</h1>
            <p className="admin-muted">
              Your private control center is online.
            </p>
          </div>
          <button className="admin-logout" onClick={logout}>Log out</button>
        </div>

        <div className="admin-status">
          <span className="admin-status-dot" />
          Authenticated session · logs out after 1 minute of inactivity
        </div>

        <div className="admin-feature-grid">
          <article>
            <span>01 / NOTES</span>
            <h2><a href="/admin/notes">Private Notes ↗</a></h2>
            <p>Open and manage {notes.length} saved note{notes.length === 1 ? "" : "s"}.</p>
          </article>
          <article>
            <span>02 / TASKS</span>
            <h2><a href="/admin/tasks">Task Manager ↗</a></h2>
            <p>{tasks.filter((t) => !t.done).length} tasks remaining.</p>
          </article>
          <article>
            <span>03 / FILES</span>
            <h2><a href="/admin/vault">Photo Gallery &amp; Vault ↗</a></h2>
            <p>{gallery.length} photos · {vault.length} encrypted files.</p>
          </article>
          <article>
            <span>04 / SECURITY</span>
            <h2><a href="/admin/logs">Activity Logs ↗</a></h2>
            <p>Review recorded activity on this browser.</p>
          </article>
        </div>

        {section === 'notes' && (
<section className="admin-workspace-section" id="private-note-editor">
          <div className="admin-section-heading">
            <div>
              <p className="admin-eyebrow">01 / PRIVATE NOTES</p>
              <h2>{editingId ? "Edit note" : "Create a note"}</h2>
            </div>
          </div>

          <label className="admin-field-label" htmlFor="note-title">Title</label>
          <input
            className="admin-input"
            id="note-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Project ideas"
            maxLength={160}
          />

          <label className="admin-field-label" htmlFor="note-content">Your note</label>
          <textarea
            className="admin-textarea"
            id="note-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write something worth remembering..."
            rows={5}
            maxLength={50000}
          />

          <div className="admin-actions">
            <button className="admin-primary-button" onClick={saveNote}>
              {editingId ? "Update note" : "Save note"}
            </button>
            {editingId && (
              <button className="admin-secondary-button" onClick={() => {
                setEditingId(null);
                setTitle("");
                setContent("");
              }}>Cancel edit</button>
            )}
          </div>

          <div className="admin-saved-list">
            {notes.length === 0 ? (
              <p className="admin-muted">No notes yet. Your saved notes will appear here.</p>
            ) : notes.map((note) => (
              <article className="admin-saved-item" key={note.id}>
                <div className="admin-saved-item-top">
                  <h3>{note.title}</h3>
                  <span>{new Date(note.updatedAt).toLocaleString()}</span>
                </div>
                <p className="admin-saved-content">{note.content || "No additional content."}</p>
                <div className="admin-actions">
                  <button className="admin-secondary-button" onClick={() => editNote(note)}>Edit</button>
                  <button className="admin-danger-button" onClick={() => deleteNote(note.id)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </section>

        
)}

        {section === 'tasks' && (
<section className="admin-workspace-section">
          <p className="admin-eyebrow">02 / TASKS</p>
          <h2>Task manager</h2>

          <form className="admin-task-form" onSubmit={addTask}>
            <input
              className="admin-input"
              aria-label="New task"
              value={taskText}
              onChange={(e) => setTaskText(e.target.value)}
              placeholder="What do you need to do?"
              maxLength={500}
            />
            <button className="admin-primary-button" type="submit">Add task</button>
          </form>

          <div className="admin-saved-list">
            {tasks.length === 0 ? (
              <p className="admin-muted">No tasks yet. Add your first task above.</p>
            ) : tasks.map((task) => (
              <div className="admin-task-item" key={task.id}>
                <label className="admin-task-label">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={(e) => {
                      const completed = e.target.checked;
                      setTasks((current) =>
                        current.map((t) => t.id === task.id
                          ? { ...t, done: completed }
                          : t
                        )
                      );
                      recordAdminActivity(
                        completed ? "TASK_COMPLETED" : "TASK_REOPENED",
                        completed ? "A task was marked complete." : "A completed task was reopened."
                      );
                    }}
                  />
                  <span className={task.done ? "admin-task-done" : ""}>{task.text}</span>
                </label>
                <button
                  className="admin-danger-button"
                  onClick={() => {
                    setTasks((current) => current.filter((t) => t.id !== task.id));
                    recordAdminActivity("TASK_DELETED", "A task was deleted.");
                  }}
                >Delete</button>
              </div>
            ))}
          </div>
        </section>

        
)}

        {section === 'vault' && (
<section className="admin-workspace-section">
          <p className="admin-eyebrow">03 / DEVICE GALLERY</p>
          <h2>Photos on this device</h2>
          <p className="admin-muted">
            Images are saved in this browser only. They are not uploaded to a server.
          </p>
          <div className="admin-actions">
            <button
              className="admin-primary-button"
              onClick={() => galleryInputRef.current?.click()}
              disabled={storageBusy}
            >
              {storageBusy ? "Saving..." : "Upload files"}
            </button>
            <input
              ref={galleryInputRef}
              type="file"
              multiple
              hidden
              onChange={uploadAnyFiles}
            />
          </div>
          {(gallery.length > 0 || localFiles.length > 0) && (
            <div className="admin-photo-selection">
              <label className="admin-photo-select-all">
                <input
                  type="checkbox"
                  checked={
                    gallery.length + localFiles.length > 0 &&
                    [...gallery.map((item) => item.id), ...localFiles.map((item) => item.id)]
                      .every((id) => selectedPhotoIds.includes(id))
                  }
                  onChange={(event) => setSelectedPhotoIds(
                    event.target.checked
                      ? [...gallery.map((item) => item.id), ...localFiles.map((item) => item.id)]
                      : []
                  )}
                />
                Select all files
              </label>
              <span className="admin-muted">
                {selectedPhotoIds.filter((id) =>
                  gallery.some((item) => item.id === id) ||
                  localFiles.some((item) => item.id === id)
                ).length} selected
              </span>
              <button
                className="admin-primary-button"
                onClick={() => void downloadSelectedPhotosZip()}
                disabled={storageBusy || selectedPhotoIds.length === 0}
              >
                Download selected files as password ZIP
              </button>
            </div>
          )}
          {gallery.length === 0 && localFiles.length === 0 ? (
            <p className="admin-muted">No photos or files saved yet.</p>
          ) : (
            <div className="admin-gallery-grid">
              {gallery.map((item) => (
                <article className="admin-gallery-item" key={item.id}>
                  <label className="admin-photo-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedPhotoIds.includes(item.id)}
                      onChange={(event) => setSelectedPhotoIds((current) =>
                        event.target.checked
                          ? Array.from(new Set([...current, item.id]))
                          : current.filter((id) => id !== item.id)
                      )}
                    />
                    Select photo
                  </label>
                  <a href={item.url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt={item.name} />
                  </a>
                  <p title={item.name}>{item.name}</p>
                  <small>{(item.size / 1024).toFixed(1)} KB</small>
                  <button className="admin-danger-button" onClick={() => void deletePhoto(item)}>
                    Delete
                  </button>
                </article>
              ))}
            </div>
          )}

          {localFiles.length > 0 && (
            <div className="admin-gallery-grid">
              {localFiles.map((item) => (
                <article className="admin-gallery-item" key={`local-file-${item.id}`}>
                  <label className="admin-photo-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedPhotoIds.includes(item.id)}
                      onChange={(event) => setSelectedPhotoIds((current) =>
                        event.target.checked
                          ? Array.from(new Set([...current, item.id]))
                          : current.filter((id) => id !== item.id)
                      )}
                    />
                    Select file
                  </label>
                  <div className="admin-file-preview" aria-hidden="true"
                    style={{ minHeight: 90, display: "grid", placeItems: "center", fontSize: 32 }}>
                    📄
                  </div>
                  <p title={item.name}>{item.name}</p>
                  <small>{(item.size / 1024).toFixed(1)} KB · {item.type || "File"}</small>
                  <button
                    className="admin-danger-button"
                    onClick={async () => {
                      if (!window.confirm(`Delete "${item.name}" from this browser?`)) return;
                      try {
                        await localDBDelete(item.id);
                        setLocalFiles((current) => current.filter((x) => x.id !== item.id));
                        setSelectedPhotoIds((current) => current.filter((id) => id !== item.id));
                        setMessage("File deleted from this browser.");
                      } catch {
                        setMessage("Could not delete this file.");
                      }
                    }}
                  >
                    Delete
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
        )}

        {section === "vault" && (
        <section className="admin-workspace-section">
          <p className="admin-eyebrow">04 / ENCRYPTED VAULT</p>
          <h2>Password-protected files</h2>
          <p className="admin-muted">
            Upload files normally, then lock individual files whenever needed.
            Locking encrypts the file in this browser with AES-GCM. Use a unique
            password of at least 12 characters and keep it safe; recovery is unavailable.
          </p>
          <div className="admin-actions">
            <button
              className="admin-primary-button"
              onClick={() => vaultInputRef.current?.click()}
              disabled={storageBusy}
            >
              {storageBusy ? "Saving..." : "Upload files"}
            </button>
            <input
              ref={vaultInputRef}
              type="file"
              multiple
              hidden
              onChange={uploadLocalFiles}
            />
          </div>

          {localFiles.length > 0 && (
            <>
              <h3>Uploaded files · not locked</h3>
              <div className="admin-saved-list">
                {localFiles.map((item) => (
                  <article className="admin-saved-item" key={item.id}>
                    <div className="admin-saved-item-top">
                      <h3>{item.name}</h3>
                      <span>{(item.size / 1024).toFixed(1)} KB</span>
                    </div>
                    <p className="admin-muted">Stored locally · not password-protected</p>
                    <div className="admin-actions">
                      <button
                        className="admin-primary-button"
                        disabled={storageBusy}
                        onClick={() => void lockLocalFile(item)}
                      >
                        Lock
                      </button>
                      <button
                        className="admin-danger-button"
                        disabled={storageBusy}
                        onClick={() => void deleteLocalFile(item)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {vault.length === 0 ? (
            <p className="admin-muted">No encrypted files in the vault.</p>
          ) : (
            <div className="admin-saved-list">
              {vault.map((item) => (
                <article className="admin-saved-item" key={item.id}>
                  <div className="admin-saved-item-top">
                    <h3>{item.name}</h3>
                    <span>{(item.size / 1024).toFixed(1)} KB original</span>
                  </div>
                  <p className="admin-muted">AES-GCM encrypted · stored locally</p>
                  <div className="admin-actions">
                    <button className="admin-primary-button" onClick={() => void downloadVaultFile(item)}>
                      Download password ZIP
                    </button>
                    <button className="admin-danger-button" onClick={() => void deleteVaultFile(item)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        
)}

        {section === 'notes' && (
<section className="admin-workspace-section">
          <p className="admin-eyebrow">05 / BACKUP</p>
          <h2>Export and restore</h2>
          <p className="admin-muted">
            Export your notes and tasks to a JSON file. Importing a backup replaces the current notes and tasks.
          </p>
          <div className="admin-actions">
            <button className="admin-primary-button" onClick={exportBackup}>Export JSON backup</button>
            <button className="admin-secondary-button" onClick={() => importRef.current?.click()}>Import backup</button>
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={importBackup}
            />
          </div>
          <p className="admin-muted admin-storage-warning">
            Local browser storage is not encrypted. Do not store passwords, recovery codes, or other highly sensitive secrets here.
          </p>
        </section>

        
)}

        {message && (
          <p className="admin-feedback" role="status">
            {message}
            <button className="admin-feedback-dismiss" onClick={() => setMessage("")} aria-label="Dismiss message">×</button>
          </p>
        )}
      </section>
    </main>
  );
}
