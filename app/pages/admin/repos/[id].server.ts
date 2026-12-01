import { defineHandler, defineHead, type InferProps } from 'void'
import { getRepoWithTags } from '../../../lib/db'

export type Props = InferProps<typeof loader>

export const loader = defineHandler(async (c) => {
  const id = Number(c.req.param('id'))
  if (isNaN(id)) {
    return c.notFound()
  }

  const repo = await getRepoWithTags(c.env.DB, id)
  if (!repo) {
    return c.notFound()
  }

  return { repo }
})

export const head = defineHead<Props>((_c, { repo }) => ({ title: repo.fullName }))
