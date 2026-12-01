import type { DetailedHTMLProps, HTMLAttributes } from 'react'

/** app/switcher/v1.js が定義するカスタム要素 */
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'hashrock-switcher': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        theme?: 'light' | 'dark'
        floating?: boolean
      }
    }
  }
}

declare global {
  /** void.config.ts の worker.vars。型は自動生成されないのでここで足す */
  interface VoidGeneratedEnvBindings {
    STATS_SOURCES?: string
  }
}
