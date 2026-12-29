import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRepoById, insertRepo, updateRepoMeta, updateRepoTags } from "../db";
import { MAX_LOGO_LOOKUPS, syncReposFromGitHub } from "../service";
import type { GitHubRepo } from "../github";
import { githubRepo } from "./github-fixtures";
import { createSqliteD1 } from "./sqlite-d1";

const migrations = import.meta.glob<string>("../../db/migrations/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
});

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>';
const STYLED = "<svg><style>.a{fill:red}</style></svg>";

let d1: D1Database;
let repos: GitHubRepo[];
/** fullName → { パス: 中身 }。無いリポジトリは 500 を返す */
let files: Record<string, Record<string, string>>;
let treeRequests: string[];

beforeEach(() => {
  d1 = createSqliteD1(Object.keys(migrations).sort().map((k) => migrations[k]));
  repos = [];
  files = {};
  treeRequests = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("/user")) return Response.json({ login: "user" });
    if (url.includes("/user/repos")) return Response.json(repos);
    const [, fullName, kind, ref] = url.match(/repos\/([^/]+\/[^/]+)\/git\/(trees|blobs)\/([^?]+)/)!;
    if (kind === "blobs") return new Response(files[fullName][decodeURIComponent(ref)]);
    treeRequests.push(fullName);
    if (!files[fullName]) return new Response("", { status: 500 });
    return Response.json({
      tree: Object.keys(files[fullName]).map((path) => ({
        path, mode: "100644", type: "blob", sha: encodeURIComponent(path), size: 10,
      })),
    });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function seed(id: number, overrides: Partial<GitHubRepo> = {}) {
  const repo = githubRepo({ id, name: `r${id}`, full_name: `user/r${id}`, ...overrides });
  repos.push(repo);
  const row = await insertRepo(d1, repo);
  files[repo.full_name] = { "public/logo.svg": SVG };
  return row.id;
}

const sync = async () => (await syncReposFromGitHub(d1, "t", "user")).data;
const logoOf = async (id: number) => (await getRepoById(d1, id))?.logoSvg;

describe("同期でのロゴの自動取得", () => {
  it("公開トップに出る public リポジトリだけが対象", async () => {
    const starred = await seed(1);
    const board = await seed(2);
    const plain = await seed(3);
    const secret = await seed(4, { private: true });
    const hidden = await seed(5);
    await updateRepoMeta(d1, starred, { star: true });
    await updateRepoTags(d1, board, ["ongoing"]);
    await updateRepoMeta(d1, secret, { star: true });
    await updateRepoMeta(d1, hidden, { star: true, hide: true });

    expect(await sync()).toEqual({ synced: 5, deleted: 0, logosAdded: 2 });
    expect(await logoOf(starred)).toBe(SVG);
    expect(await logoOf(board)).toBe(SVG);
    for (const id of [plain, secret, hidden]) expect(await logoOf(id)).toBeNull();
    expect(treeRequests.sort()).toEqual(["user/r1", "user/r2"]);
  });

  it("既にあるロゴは上書きせず、探しにも行かない", async () => {
    const id = await seed(1);
    await updateRepoMeta(d1, id, { star: true, logoSvg: "<svg>manual</svg>" });
    expect((await sync()).logosAdded).toBe(0);
    expect(await logoOf(id)).toBe("<svg>manual</svg>");
    expect(treeRequests).toEqual([]);
  });

  it("使えない SVG は飛ばして次の候補を採る", async () => {
    const id = await seed(1);
    await updateRepoMeta(d1, id, { star: true });
    files["user/r1"] = { "logo.svg": STYLED, "icon.svg": SVG };
    await sync();
    expect(await logoOf(id)).toBe(SVG);
  });

  it("1 件の取得に失敗しても、同期とほかのロゴは続く", async () => {
    const bad = await seed(1);
    const good = await seed(2);
    await updateRepoMeta(d1, bad, { star: true });
    await updateRepoMeta(d1, good, { star: true });
    delete files["user/r1"];
    expect(await sync()).toEqual({ synced: 2, deleted: 0, logosAdded: 1 });
    expect(await logoOf(good)).toBe(SVG);
  });

  it("1 回に探す件数に上限があり、残りは次の同期で入る", async () => {
    for (let i = 1; i <= MAX_LOGO_LOOKUPS + 2; i++) {
      await updateRepoMeta(d1, await seed(i), { star: true });
    }
    expect((await sync()).logosAdded).toBe(MAX_LOGO_LOOKUPS);
    expect((await sync()).logosAdded).toBe(2);
  });
});
