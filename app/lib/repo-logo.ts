import { MAX_SVG_LENGTH, normalizeLogoSvg, stripSvgProlog } from "./svg";

/** GitHub の git trees API が返す 1 件のうち、ここで使う分 */
export interface RepoTreeEntry {
  path: string;
  mode: string;
  type: string;
  sha: string;
  size?: number;
}

/**
 * ロゴとみなすファイル名 (拡張子抜き・小文字)。上にあるものほど優先する。
 *
 * 場所はリポジトリの種類 (Web / Mac アプリ / …) でばらばらなので問わず、名前だけで選ぶ。
 * logo-white のような派生や、ツールバー用のアイコンを拾わないよう完全一致にしている。
 */
function logoNames(repoName: string): string[] {
  return [
    "logo",
    repoName.toLowerCase(),
    "symbol",
    "mark",
    "app-icon",
    "appicon",
    "icon",
    "favicon",
  ];
}

/** 依存物・ビルド結果・テスト用のファイルは、そのリポジトリ自身のロゴではない */
const IGNORED_DIRS = new Set([
  "node_modules",
  "vendor",
  "third_party",
  "dist",
  "build",
  "out",
  "target",
  "coverage",
  "test",
  "tests",
  "__tests__",
  "fixtures",
  "examples",
]);

/** 通常ファイルと実行可能ファイル。シンボリックリンク (120000) の中身はパスなので除く */
const FILE_MODES = new Set(["100644", "100755"]);

/**
 * リポジトリの全ファイルから、ロゴの候補を優先順に並べて返す。
 * 名前の優先順 → 浅い場所 → パスの辞書順。
 */
export function findLogoCandidates(
  tree: RepoTreeEntry[],
  repoName: string
): RepoTreeEntry[] {
  const names = logoNames(repoName);

  return tree
    .flatMap((entry) => {
      const segments = entry.path.toLowerCase().split("/");
      const file = segments.pop() ?? "";
      if (
        entry.type !== "blob" ||
        !FILE_MODES.has(entry.mode) ||
        !file.endsWith(".svg") ||
        (entry.size ?? 0) > MAX_SVG_LENGTH ||
        segments.some((dir) => IGNORED_DIRS.has(dir))
      ) {
        return [];
      }
      const rank = names.indexOf(file.slice(0, -".svg".length));
      return rank === -1 ? [] : [{ entry, rank, depth: segments.length }];
    })
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.depth - b.depth ||
        (a.entry.path < b.entry.path ? -1 : 1)
    )
    .map(({ entry }) => entry);
}

/**
 * 自動で入れてよいロゴなら整えて返す。だめなら null (次の候補へ進む)。
 *
 * 保存時の除去は <style> や <use> も落とすので、それらに頼った SVG は見た目が壊れうる。
 * 手で入れるときは結果をその場で見られるが、同期では誰も見ないまま公開されるため、
 * 除去で中身が変わるものは採らない。
 */
export function acceptLogo(text: string): string | null {
  try {
    const svg = normalizeLogoSvg(text);
    return svg !== null && svg === stripSvgProlog(text) ? svg : null;
  } catch {
    return null;
  }
}
