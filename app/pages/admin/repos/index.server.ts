import { defineHandler, defineHead } from 'void'
import { listRepos } from '../../../lib/db'

export const loader = defineHandler(async (c) => {
  const repos = await listRepos(c.env.DB, {
    includePrivate: true,
    includeHidden: true,
    includeArchived: true,
  })
  return { repos }
})

export const head = defineHead(() => ({ title: 'Repositories' }))
