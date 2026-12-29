import {
  syncRepos,
  listReposMissingLogo,
  fillRepoLogo,
  getRepoById,
  updateRepoTags,
  addTagsToRepo,
  setRepoArchived,
  setRepoDescription,
} from "./db";
import { normalizeTagList } from "./tags";
import {
  fetchUserRepos,
  fetchRepoTree,
  fetchRepoBlob,
  updateRepoTopics,
  updateRepoDescription,
  archiveRepo,
} from "./github";
import { acceptLogo, findLogoCandidates } from "./repo-logo";

export interface ServiceResult<T> {
  data: T;
  githubSyncErrors?: string[];
}

export async function syncReposFromGitHub(
  d1: D1Database,
  token: string,
  username: string
): Promise<ServiceResult<{ synced: number; deleted: number; logosAdded: number }>> {
  const repos = await fetchUserRepos(token, username);
  const data = await syncRepos(d1, repos);
  const logosAdded = await fillMissingLogos(d1, token);
  return { data: { ...data, logosAdded } };
}

/** 1 回の同期でロゴを探すリポジトリの上限。Workers の外部リクエスト数の制限に収めるため */
export const MAX_LOGO_LOOKUPS = 30;
const LOGO_LOOKUP_CONCURRENCY = 5;

/**
 * ロゴが未設定のリポジトリについて、リポジトリ内の SVG を探して入れる。
 *
 * 既にあるロゴは手で入れたものかもしれないので触らない。ロゴは飾りなので、
 * 取得に失敗しても記録だけ残して同期は成功のままにする (次の同期でまた探す)。
 */
async function fillMissingLogos(d1: D1Database, token: string): Promise<number> {
  let added = 0;
  try {
    const targets = (await listReposMissingLogo(d1)).slice(0, MAX_LOGO_LOOKUPS);
    for (let i = 0; i < targets.length; i += LOGO_LOOKUP_CONCURRENCY) {
      const chunk = targets.slice(i, i + LOGO_LOOKUP_CONCURRENCY);
      const results = await Promise.all(
        chunk.map(async (repo) => {
          try {
            const logo = await findRepoLogo(token, repo);
            return logo !== null && (await fillRepoLogo(d1, repo.id, logo));
          } catch (e) {
            console.error(`logo lookup failed (repo ${repo.id}):`, e);
            return false;
          }
        })
      );
      added += results.filter(Boolean).length;
    }
  } catch (e) {
    console.error("logo lookup failed:", e);
  }
  return added;
}

/** 候補を優先順に最大 3 つまで開き、使える最初のものを返す */
async function findRepoLogo(
  token: string,
  repo: { name: string; fullName: string }
): Promise<string | null> {
  const tree = await fetchRepoTree(token, repo.fullName);
  for (const { sha } of findLogoCandidates(tree, repo.name).slice(0, 3)) {
    const logo = acceptLogo(await fetchRepoBlob(token, repo.fullName, sha));
    if (logo !== null) return logo;
  }
  return null;
}

export async function updateRepoTagsWithSync(
  d1: D1Database,
  token: string | undefined,
  repoId: number,
  tagNames: string[]
): Promise<ServiceResult<{ repoId: number; tags: string[] }>> {
  // DB と GitHub の両方に同じ表記で書くため、境界で 1 回だけ正規化する
  const tags = normalizeTagList(tagNames);
  const data = await updateRepoTags(d1, repoId, tags);

  if (!token) {
    return { data };
  }

  const repo = await getRepoById(d1, repoId);
  if (!repo) {
    return { data };
  }

  try {
    // DB に入った形をそのまま送る。両者が食い違わないように
    await updateRepoTopics(token, repo.fullName, data.tags);
  } catch (e) {
    return { data, githubSyncErrors: [String(e)] };
  }

  return { data };
}

export async function updateRepoDescriptionWithSync(
  d1: D1Database,
  token: string | undefined,
  repoId: number,
  description: string | null
): Promise<ServiceResult<{ repoId: number; description: string | null }>> {
  const data = await setRepoDescription(d1, repoId, description);

  if (!token) {
    return { data };
  }

  const repo = await getRepoById(d1, repoId);
  if (!repo) {
    return { data };
  }

  try {
    await updateRepoDescription(token, repo.fullName, description);
  } catch (e) {
    return { data, githubSyncErrors: [String(e)] };
  }

  return { data };
}

export async function archiveRepoWithSync(
  d1: D1Database,
  token: string | undefined,
  repoId: number
): Promise<ServiceResult<{ repoId: number; archived: boolean }>> {
  const data = await setRepoArchived(d1, repoId, true);

  if (!token) {
    return { data };
  }

  const repo = await getRepoById(d1, repoId);
  if (!repo) {
    return { data };
  }

  try {
    await archiveRepo(token, repo.fullName);
  } catch (e) {
    return { data, githubSyncErrors: [String(e)] };
  }

  return { data };
}

export async function bulkAddTagsWithSync(
  d1: D1Database,
  token: string | undefined,
  repoIds: number[],
  tagNames: string[]
): Promise<ServiceResult<{ repoId: number; tags: string[] }[]>> {
  const results: { repoId: number; tags: string[] }[] = [];
  const githubSyncErrors: string[] = [];
  const tags = normalizeTagList(tagNames);

  for (const repoId of repoIds) {
    const updatedTags = await addTagsToRepo(d1, repoId, tags);
    results.push({ repoId, tags: updatedTags });

    if (token) {
      const repo = await getRepoById(d1, repoId);
      if (repo) {
        try {
          await updateRepoTopics(token, repo.fullName, updatedTags);
        } catch (e) {
          githubSyncErrors.push(`repo ${repoId}: ${String(e)}`);
        }
      }
    }
  }

  const result: ServiceResult<{ repoId: number; tags: string[] }[]> = {
    data: results,
  };
  if (githubSyncErrors.length > 0) {
    result.githubSyncErrors = githubSyncErrors;
  }
  return result;
}
