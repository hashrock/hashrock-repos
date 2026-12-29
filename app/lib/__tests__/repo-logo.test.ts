import { describe, expect, it } from "vitest";
import { acceptLogo, findLogoCandidates, type RepoTreeEntry } from "../repo-logo";
import { MAX_SVG_LENGTH } from "../svg";

function file(path: string, overrides: Partial<RepoTreeEntry> = {}): RepoTreeEntry {
  return { path, mode: "100644", type: "blob", sha: path, size: 100, ...overrides };
}

const paths = (tree: RepoTreeEntry[], name = "myapp") =>
  findLogoCandidates(tree, name).map((e) => e.path);

describe("findLogoCandidates", () => {
  it("場所を問わず、名前の優先順に並べる", () => {
    expect(
      paths([
        file("public/favicon.svg"),
        file("Resources/AppIcon.svg"),
        file("website/assets/MyApp.svg"),
        file("a/b/c/logo.svg"),
        file("public/icon.svg"),
      ])
    ).toEqual([
      "a/b/c/logo.svg",
      "website/assets/MyApp.svg",
      "Resources/AppIcon.svg",
      "public/icon.svg",
      "public/favicon.svg",
    ]);
  });

  it("同じ名前なら浅いほうを優先する", () => {
    expect(paths([file("a/b/logo.svg"), file("z/logo.svg")])).toEqual(["z/logo.svg", "a/b/logo.svg"]);
  });

  it("名前が完全一致しないもの、SVG でないものは拾わない", () => {
    expect(paths([file("logo-white.svg"), file("icons/pencil.svg"), file("logo.png"), file("logo.svg.bak")])).toEqual([]);
  });

  it("依存物の下・シンボリックリンク・ディレクトリ・大きすぎるファイルは除く", () => {
    expect(
      paths([
        file("node_modules/x/logo.svg"),
        file("web/dist/logo.svg"),
        file("logo.svg", { mode: "120000" }),
        file("dir/logo.svg", { type: "tree", mode: "040000" }),
        file("big/logo.svg", { size: MAX_SVG_LENGTH + 1 }),
      ])
    ).toEqual([]);
  });
});

describe("acceptLogo", () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>';

  it("XML 宣言や DOCTYPE、前後のコメントは外して受け取る", () => {
    expect(
      acceptLogo(`\uFEFF<?xml version="1.0"?>\n<!-- a -->\n<!DOCTYPE svg PUBLIC "x" "y">\n${svg}\n<!-- b -->\n`)
    ).toBe(svg);
  });

  it("除去で中身が変わるものと、SVG でないものは採らない", () => {
    expect(acceptLogo('<svg><style>.a{fill:red}</style><path class="a"/></svg>')).toBeNull();
    expect(acceptLogo("<html></html>")).toBeNull();
    expect(acceptLogo("")).toBeNull();
  });
});
