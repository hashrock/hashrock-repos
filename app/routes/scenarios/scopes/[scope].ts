import { defineHandler } from "void";
import { cleanupScope, isDbSeedingEnabled } from "../../../scenarios";
import { isScope } from "../../../scenarios/scope";

/** 撒いた行の片付け。scope の形をしたものしか受け付けないので他の行は消えない */
export const DELETE = defineHandler(async (c) => {
  if (!isDbSeedingEnabled(c.env)) {
    return c.json({ error: "DB seeding is disabled" }, 403);
  }
  const scope = c.req.param("scope");
  if (!isScope(scope)) {
    return c.json({ error: "not a scenario scope" }, 400);
  }
  const result = await cleanupScope(c.env.DB, scope);
  return c.json({ scope, ...result });
});
