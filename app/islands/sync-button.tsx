import { useState } from "react";
import { apiFetch } from "../lib/api-fetch";

export default function SyncButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSync = async () => {
    setLoading(true);
    setMessage("");
    try {
      const res = await apiFetch("/admin/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username: "hashrock" }),
      });
      const data = (await res.json()) as {
        synced?: number;
        deleted?: number;
        logosAdded?: number;
        error?: string;
      };
      if (res.ok) {
        const deletedPart = data.deleted ? `, deleted ${data.deleted}` : "";
        const logosPart = data.logosAdded ? `, added ${data.logosAdded} logos` : "";
        setMessage(`Synced ${data.synced} repositories${deletedPart}${logosPart}`);
        setTimeout(() => location.reload(), 1000);
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (e) {
      setMessage("Sync failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handleSync}
        disabled={loading}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer disabled:opacity-50"
      >
        {loading ? "Syncing..." : "Sync from GitHub"}
      </button>
      {message && <span className="text-sm text-gray-600">{message}</span>}
    </div>
  );
}
