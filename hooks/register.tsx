import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit, Snapshot } from '../types'

const snapshot = atom({ plugin: 'usage-bar', key: 'snapshot' } as const, null)
const now = atom({ plugin: 'usage-bar', key: 'now' } as const, 0)
const isHidden = atom({ plugin: 'usage-bar', key: 'isHidden' } as const, false)

const NAMES: Record<string, string> = {
  five_hour: '5h limit',
  seven_day: 'Weekly',
  spend_limit: 'Spend limit',
}

function label(kind: string): string {
  return NAMES[kind] ?? kind.split('_').join(' ')
}

function resetsIn(resetsAt: string | undefined, nowMs: number): string {
  if (!resetsAt || !nowMs) return ''
  const ms = Date.parse(resetsAt) - nowMs
  if (!(ms > 0)) return ''
  const mins = Math.round(ms / 60000)
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  const text = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`
  return ` (resets in ${text})`
}

function toSnapshot(u: {
  rateLimits: Limit[]
  context: { percent?: number }
  cost?: { usd: number }
}): Snapshot {
  return {
    limits: u.rateLimits.map(r => ({
      kind: r.kind,
      percentUsed: r.percentUsed,
      resetsAt: r.resetsAt,
    })),
    contextPercent: u.context.percent,
    costUsd: u.cost?.usd,
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'usage-bar',
      description: 'Show or hide the usage bar above the prompt',
    })
    const t = await $.clock.now()
    await update($, now, () => t)
    $.clock.every(60000, async () => {
      const t2 = await $.clock.now()
      await update($, now, () => t2)
    })
    try {
      const u = await $.session.usage()
      await update($, snapshot, () => toSnapshot(u))
    } catch {
      // No figures yet: the first measurement fills them.
    }

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await update($, snapshot, () => toSnapshot(e))
    const t = await $.clock.now()
    await update($, now, () => t)

    return next(e)
  })

  on('command.run', { command: 'usage-bar' }, async $ => {
    const wasHidden = await read($, isHidden)
    await update($, isHidden, () => !wasHidden)

    return {
      text: wasHidden
        ? 'Usage bar shown.'
        : 'Usage bar hidden. Run /usage-bar to show it again.',
    }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) {
      return next(e)
    }

    const snap = await read($, snapshot)
    const nowMs = await read($, now)
    const { Box, Button, Text } = $.ui.resolve(e)

    const parts: string[] = []
    if (snap) {
      for (const l of snap.limits) {
        parts.push(`${label(l.kind)}: ${l.percentUsed}% used${resetsIn(l.resetsAt, nowMs)}`)
      }
      if (snap.contextPercent !== undefined) {
        parts.push(`Context: ${snap.contextPercent}%`)
      }
      if (snap.limits.length === 0 && snap.costUsd !== undefined) {
        parts.push(`Session cost: about $${snap.costUsd.toFixed(2)} (estimate)`)
      }
    }
    const line =
      parts.length > 0 ? parts.join('  ·  ') : 'Usage: waiting for the first reply'
    const top = (snap?.limits ?? []).reduce((n, l) => Math.max(n, l.percentUsed), 0)
    const color = top >= 90 ? 'red' : top >= 80 ? 'yellow' : undefined

    return (
      <Box>
        <Text dimColor={top < 80} color={color}>
          {line}{' '}
        </Text>
        <Button key="hide" label="Hide" onPress={() => update($, isHidden, () => true)} />
      </Box>
    )
  })
}
