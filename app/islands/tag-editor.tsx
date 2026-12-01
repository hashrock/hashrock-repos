import { useState } from "react";
import { apiFetch } from "../lib/api-fetch";
import { addTag as addTagTo, removeTag as removeTagFrom } from "../lib/tags";

interface Props {
  repoId: number;
  initialTags: string[];
  onTagsChange?: (repoId: number, tags: string[]) => void;
}

export default function TagEditor({ repoId, initialTags, onTagsChange }: Props) {
  const [tagsState, setTags] = useState<string[]>(initialTags);
  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);

  const saveTags = async (newTags: string[]) => {
    setSaving(true);
    try {
      await apiFetch(`/admin/api/repos/${repoId}/tags`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ tags: newTags }),
      });
    } finally {
      setSaving(false);
    }
  };

  const addTag = async () => {
    const newTags = addTagTo(tagsState, input);
    setInput("");
    if (!newTags) {
      return;
    }
    setTags(newTags);
    onTagsChange?.(repoId, newTags);
    await saveTags(newTags);
  };

  const removeTag = async (tag: string) => {
    const newTags = removeTagFrom(tagsState, tag);
    setTags(newTags);
    onTagsChange?.(repoId, newTags);
    await saveTags(newTags);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag();
    }
  };

  return (
    <div className="flex gap-1 mt-2 flex-wrap items-center">
      {tagsState.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full"
        >
          {tag}
          <button
            type="button"
            onClick={() => removeTag(tag)}
            className="ml-0.5 text-blue-400 hover:text-blue-700 cursor-pointer"
          >
            ×
          </button>
        </span>
      ))}
      <input
        type="text"
        value={input}
        onChange={(e) => setInput((e.target as HTMLInputElement).value)}
        onKeyDown={handleKeyDown}
        placeholder="+ tag"
        className="text-xs px-2 py-0.5 border rounded w-20 outline-none focus:border-blue-400"
      />
      {saving && <span className="text-xs text-gray-400">saving...</span>}
    </div>
  );
}
