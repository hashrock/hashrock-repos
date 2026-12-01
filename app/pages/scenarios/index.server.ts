import { defineHandler, defineHead, type InferProps } from 'void'
import { SCENARIOS, isDbSeedingEnabled } from '../../scenarios'

export type Props = InferProps<typeof loader>

export const loader = defineHandler((c) => ({
  seeding: isDbSeedingEnabled(c.env),
  scenarios: SCENARIOS.map(({ name, kind, description }) => ({ name, kind, description })),
}))

export const head = defineHead(() => ({ title: 'UI test scenarios' }))
