import { defineHandler } from "void";
import { hasAccessSession } from "../../lib/access";
import { findScenario, isDbSeedingEnabled, runDbScenario } from "../../scenarios";
import { authInfo, wantsJson } from "../../scenarios/http";
import { seedsToTopPageProps } from "../../scenarios/render";

/**
 * GET /__scenarios/:name — 状態を用意して対象画面へ 303。
 *
 *   - props 直描画 (empty / typical / large / visibility): DB を触らず、公開トップ
 *     ページに種から作った props を渡して描くページへ飛ぶ。本番でも安全
 *   - DB 種まき (admin-*): 架空の owner `scenario-<name>-<rand>` 配下に行を足して
 *     管理画面へ飛ぶ。認証なしの GET で書く口なので SCENARIOS_ENABLED か vite dev
 *     のときだけ有効。片付けは DELETE /__scenarios/scopes/:scope
 */
export const GET = defineHandler(async (c) => {
  const scenario = findScenario(c.req.param("name") ?? "");
  if (!scenario) {
    return c.notFound();
  }

  if (scenario.kind === "props") {
    const url = `/__scenarios/${scenario.name}/page`;
    if (wantsJson(c)) {
      return c.json({
        name: scenario.name,
        kind: scenario.kind,
        description: scenario.description,
        url,
        absoluteUrl: new URL(url, c.req.url).toString(),
        props: seedsToTopPageProps(scenario.seeds(), hasAccessSession(c.req.header("cookie"))),
        auth: authInfo(c),
      });
    }
    return c.redirect(url, 303);
  }

  if (!isDbSeedingEnabled(c.env)) {
    const reason = "DB seeding is disabled. Set SCENARIOS_ENABLED=1 (or run under vite dev).";
    return wantsJson(c)
      ? c.json({ name: scenario.name, kind: scenario.kind, error: reason }, 403)
      : c.text(reason, 403);
  }

  const run = await runDbScenario(c.env.DB, scenario);
  if (wantsJson(c)) {
    return c.json({
      name: scenario.name,
      kind: scenario.kind,
      description: scenario.description,
      ...run,
      absoluteUrl: new URL(run.url, c.req.url).toString(),
      cleanupUrl: `/__scenarios/scopes/${run.scope}`,
      auth: authInfo(c),
    });
  }
  return c.redirect(run.url, 303);
});
