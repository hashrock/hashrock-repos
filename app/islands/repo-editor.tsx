import { useState } from "react";
import TagEditor from "./tag-editor";
import { apiFetch } from "../lib/api-fetch";
import { toStandaloneSvg } from "../lib/svg";
import type { AdminRepoDetail } from "../lib/repo";

interface Props {
  repo: AdminRepoDetail;
}

type SaveState = "idle" | "saving" | "saved" | "error";

interface PatchResponse {
  logoSvg?: string | null;
  githubSyncErrors?: string[];
  error?: string;
}

export default function RepoEditor({ repo }: Props) {
  const [notes, setNotes] = useState(repo.notes ?? "");
  const [savedNotes, setSavedNotes] = useState(repo.notes ?? "");
  const [star, setStar] = useState(repo.star ?? false);
  const [hide, setHide] = useState(repo.hide ?? false);
  const [coverImageKey, setCoverImageKey] = useState(repo.coverImageKey);
  const [description, setDescription] = useState(repo.description ?? "");
  const [savedDescription, setSavedDescription] = useState(repo.description ?? "");
  const [descriptionError, setDescriptionError] = useState("");
  const [descriptionSaved, setDescriptionSaved] = useState(false);
  const [logoSvg, setLogoSvg] = useState(repo.logoSvg ?? "");
  const [savedLogoSvg, setSavedLogoSvg] = useState(repo.logoSvg);
  const [logoError, setLogoError] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  const patch = async (body: {
    notes?: string;
    star?: boolean;
    hide?: boolean;
    logoSvg?: string | null;
    description?: string | null;
  }) => {
    setSaveState("saving");
    try {
      const res = await apiFetch(`/admin/api/repos/${repo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as PatchResponse;
      setSaveState(res.ok ? "saved" : "error");
      return { ok: res.ok, data };
    } catch {
      setSaveState("error");
      return { ok: false, data: {} as PatchResponse };
    }
  };

  // メモは「保存」ボタンでも、欄の外をクリック (blur) でも保存できる (所見 #10)。
  // ボタンを押すと blur → click の順で 2 回呼ばれるので、変わっていなければ送らない
  const saveNotes = async () => {
    if (notes === savedNotes) {
      if (saveState === "idle") setSaveState("saved");
      return;
    }
    const { ok } = await patch({ notes });
    if (ok) setSavedNotes(notes);
  };

  const saveDescription = async () => {
    if (description === savedDescription) return;
    setDescriptionError("");
    setDescriptionSaved(false);
    const { ok, data } = await patch({ description });
    if (!ok) {
      setDescriptionError(data.error ?? "保存に失敗しました");
      return;
    }
    // DB には入っている。GitHub 側の失敗は次の sync で戻るので、失敗一色に見せない (所見 #11)
    setSavedDescription(description);
    if (data.githubSyncErrors?.length) {
      setDescriptionError(
        `説明文は保存しましたが、GitHub には反映できませんでした (次回の同期で再試行されます)。詳細: ${data.githubSyncErrors[0]}`
      );
      return;
    }
    setDescriptionSaved(true);
  };

  const saveLogoSvg = async (svg: string) => {
    if (svg === (savedLogoSvg ?? "")) return;
    setLogoError("");
    const { ok, data } = await patch({ logoSvg: svg });
    if (ok) {
      // サーバ側でサニタイズされた結果を正とする
      setSavedLogoSvg(data.logoSvg ?? null);
      setLogoSvg(data.logoSvg ?? "");
    } else {
      setLogoError(data.error ?? "保存に失敗しました");
    }
  };

  // 保存先は貼り付けと同じテキスト列。ファイルは中身を読むだけで、アップロード先は持たない
  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      if (text.trim() === "") {
        // 空文字の保存は「削除」の意味になるので、送らずに止める
        setLogoError("ファイルが空です");
        return;
      }
      setLogoSvg(text);
      await saveLogoSvg(text);
    } catch {
      setLogoError("ファイルを読み込めませんでした");
    } finally {
      input.value = "";
    }
  };

  const toggleStar = async () => {
    const next = !star;
    setStar(next);
    await patch({ star: next });
  };

  const toggleHide = async () => {
    const next = !hide;
    setHide(next);
    await patch({ hide: next });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await apiFetch(`/admin/api/repos/${repo.id}/image`, {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as {
        coverImageKey?: string;
        error?: string;
      };
      if (res.ok && data.coverImageKey) {
        setCoverImageKey(data.coverImageKey);
      } else {
        setUploadError(data.error ?? "Upload failed");
      }
    } catch {
      setUploadError("Upload failed");
    } finally {
      setUploading(false);
      input.value = "";
    }
  };

  const handleDeleteImage = async () => {
    setUploading(true);
    setUploadError("");
    try {
      const res = await apiFetch(`/admin/api/repos/${repo.id}/image`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCoverImageKey(null);
      } else {
        setUploadError("Delete failed");
      }
    } catch {
      setUploadError("Delete failed");
    } finally {
      setUploading(false);
    }
  };

  const publiclyVisible = star && !hide;

  return (
    <div className="mt-4">
      <div className="flex items-start justify-between gap-4 mb-1">
        <h1 className="text-2xl font-bold break-all">{repo.fullName}</h1>
        <div className="flex items-center gap-2 shrink-0 pt-1">
          {repo.isPrivate && (
            <span className="text-xs px-2 py-0.5 border border-amber-300 bg-amber-50 text-amber-700 rounded-full">
              Private
            </span>
          )}
          {repo.archived && (
            <span className="text-xs px-2 py-0.5 bg-gray-200 text-gray-500 rounded-full">
              Archived
            </span>
          )}
        </div>
      </div>

      <div className="mb-2">
        {/* 本文と同じ見た目だと編集できると気づけない (所見 #12) */}
        <label className="block text-xs text-gray-400 mb-0.5">
          説明文
          <span className="ml-1">クリックして編集。GitHub の説明にも反映されます</span>
        </label>
        <input
          type="text"
          value={description}
          onChange={(e) => {
            setDescription((e.target as HTMLInputElement).value);
            setDescriptionError("");
          }}
          onBlur={saveDescription}
          placeholder="説明文 (GitHub にも反映されます)"
          className="w-full px-2 py-1 -mx-2 text-gray-600 bg-transparent border border-dashed border-gray-300 rounded hover:border-gray-400 focus:border-solid focus:border-blue-400 focus:bg-white outline-none"
        />
        {descriptionError ? (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-1">
            {descriptionError}
          </p>
        ) : (
          descriptionSaved && (
            <p className="text-xs text-gray-400 mt-1">GitHub に反映しました</p>
          )
        )}
      </div>

      <div className="flex items-center gap-3 text-sm text-gray-500 mb-6">
        <a
          href={repo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline"
        >
          GitHub ↗
        </a>
        {repo.homepage && (
          <a
            href={repo.homepage}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline break-all"
          >
            {repo.homepage} ↗
          </a>
        )}
        {repo.language && <span>{repo.language}</span>}
        {(repo.starCount ?? 0) > 0 && <span>★ {repo.starCount}</span>}
        <span>Updated {new Date(repo.updatedAt).toLocaleDateString()}</span>
      </div>

      {/* 公開設定 */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">公開設定</h2>
        <div className="border rounded p-4 space-y-3">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={star}
              onChange={toggleStar}
              className="mt-1 cursor-pointer"
            />
            <span>
              <span className="font-medium">Star</span>
              <span className="block text-sm text-gray-500">
                トップページの上部にカードとして表示する
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hide}
              onChange={toggleHide}
              className="mt-1 cursor-pointer"
            />
            <span>
              <span className="font-medium">Hide</span>
              <span className="block text-sm text-gray-500">
                トップページから完全に外す（Star より優先）
              </span>
            </span>
          </label>

          {repo.isPrivate && publiclyVisible && (
            <p className="text-sm bg-amber-50 border border-amber-300 text-amber-800 rounded p-3">
              このリポジトリは <strong>private</strong> ですが、Star
              が付いているため、リポジトリ名・説明・メモ・画像が
              <strong>誰でも見られるトップページに公開されます</strong>。
            </p>
          )}
        </div>
      </section>

      {/* メモ */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">
          メモ
          <span className="ml-2 font-normal text-gray-400">
            Star 中はトップページのカードにも表示されます
          </span>
        </h2>
        <textarea
          value={notes}
          onChange={(e) => {
            setNotes((e.target as HTMLTextAreaElement).value);
            setSaveState("idle");
          }}
          onBlur={saveNotes}
          rows={10}
          placeholder={"- [ ] TODO\n- メモ"}
          className="w-full px-3 py-2 border rounded font-mono text-sm outline-none focus:border-blue-400"
        />
        <div className="flex items-center justify-between gap-3 mt-1">
          <span className="text-xs text-gray-400">
            欄の外をクリックしても保存されます
          </span>
          <span className="flex items-center gap-3">
            <span className="text-sm" role="status" aria-live="polite">
              {saveState === "saving" && (
                <span className="text-gray-500">保存中…</span>
              )}
              {saveState === "saved" && (
                <span className="text-green-700">✓ 保存しました</span>
              )}
              {saveState === "error" && (
                <span className="text-red-600">保存に失敗しました。もう一度お試しください</span>
              )}
            </span>
            <button
              type="button"
              onClick={saveNotes}
              disabled={saveState === "saving"}
              className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700 cursor-pointer disabled:opacity-50"
            >
              保存
            </button>
          </span>
        </div>
      </section>

      {/* カバー画像 */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">カバー画像</h2>
        {coverImageKey ? (
          <div className="space-y-2">
            <img
              // 公開側は hide 中に 404 になるので、管理画面は Access 配下から取る
              src={`/admin/api/repos/${repo.id}/image?v=${encodeURIComponent(coverImageKey)}`}
              alt=""
              className="max-h-64 rounded border"
            />
            <button
              type="button"
              onClick={handleDeleteImage}
              disabled={uploading}
              className="text-sm px-3 py-1 text-gray-500 border rounded hover:text-red-600 hover:border-red-300 cursor-pointer disabled:opacity-50"
            >
              画像を削除
            </button>
          </div>
        ) : (
          <p className="text-sm text-gray-400 mb-2">画像は未設定です</p>
        )}
        <div className="mt-2">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleUpload}
            disabled={uploading}
            className="text-sm"
          />
          <p className="text-xs text-gray-400 mt-1">
            PNG / JPEG / WebP / GIF、5MB まで
          </p>
          {uploading && (
            <p className="text-xs text-gray-500 mt-1">アップロード中...</p>
          )}
          {uploadError && (
            <p className="text-xs text-red-600 mt-1">{uploadError}</p>
          )}
        </div>
      </section>

      {/* ロゴ SVG */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">
          ロゴ (SVG)
          <span className="ml-2 font-normal text-gray-400">
            カードのタイトル横に表示されます
          </span>
        </h2>
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 shrink-0 border rounded flex items-center justify-center bg-gray-50 overflow-hidden">
            {savedLogoSvg ? (
              // data: URI の <img> で描画する。インライン展開すると管理画面の
              // オリジンで貼り付けた SVG が動いてしまうため
              <img
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(toStandaloneSvg(savedLogoSvg))}`}
                alt=""
                className="block w-10 h-10"
              />
            ) : (
              <span className="text-xs text-gray-400">なし</span>
            )}
          </div>
          <div className="flex-1">
            <textarea
              value={logoSvg}
              onChange={(e) => {
                setLogoSvg((e.target as HTMLTextAreaElement).value);
                setLogoError("");
              }}
              onBlur={() => saveLogoSvg(logoSvg)}
              rows={5}
              placeholder='<svg viewBox="0 0 24 24">...</svg>'
              className="w-full px-3 py-2 border rounded font-mono text-xs outline-none focus:border-blue-400"
            />
            <div className="flex items-center justify-between mt-1">
              <span className="text-xs text-gray-400">
                SVG マークアップを貼り付け。フォーカスを外すと保存されます
              </span>
              {savedLogoSvg && (
                <button
                  type="button"
                  onClick={async () => {
                    setLogoSvg("");
                    setLogoError("");
                    const { ok } = await patch({ logoSvg: null });
                    if (ok) setSavedLogoSvg(null);
                  }}
                  className="text-xs text-gray-400 hover:text-red-600 cursor-pointer"
                >
                  削除
                </button>
              )}
            </div>
            <input
              type="file"
              accept=".svg,image/svg+xml"
              aria-label="ロゴの SVG ファイル"
              onChange={handleLogoFile}
              disabled={saveState === "saving"}
              className="text-sm mt-2"
            />
            {logoError && (
              <p className="text-xs text-red-600 mt-1">{logoError}</p>
            )}
            <p className="text-xs text-gray-400 mt-1">
              script・イベントハンドラ・外部参照は保存時に除去されます。未設定のままなら、公開中の
              public リポジトリは同期時にリポジトリ内の logo.svg などを自動で入れます
            </p>
          </div>
        </div>
      </section>

      {/* タグ */}
      <section>
        <h2 className="text-sm font-semibold text-gray-700 mb-2">タグ</h2>
        <TagEditor repoId={repo.id} initialTags={repo.tags} />
      </section>
    </div>
  );
}
