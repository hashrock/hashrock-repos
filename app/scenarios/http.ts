import type { Context } from "hono";
import { hasAccessSession } from "../lib/access";

/** ?format=json か Accept: application/json なら、移動せずに JSON で返す */
export function wantsJson(c: Context): boolean {
  return (
    c.req.query("format") === "json" ||
    (c.req.header("accept") ?? "").includes("application/json")
  );
}

/** 認証は迂回しない。/admin へ飛ぶ先は Cloudflare Access がそのままログインを求める */
export function authInfo(c: Context) {
  return {
    mechanism: "cloudflare-access",
    bypass: false,
    signedIn: hasAccessSession(c.req.header("cookie")),
  };
}
