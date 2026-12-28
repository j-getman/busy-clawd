import type { ClientPointerEvent } from 'claude-code'
import { expect } from 'claude-code/testing'

import { ARRIVE, ARRIVALS } from './arrivals'
import { SPARKS } from './scenes'
import { greet, press, step } from './clicks'
import { IDLES } from './idles'
import { LETTER, MESSAGE, opens } from './mail'
import type { Show } from './mail'
import { begin, move, tick } from './motion'
import { wearOwl } from './owl'
import { owlParts } from './owlArt'
import { test } from './patient'
import { CLAY, HAND } from './pixels'
import { computerAt, COMPUTERS, frame, HELPER_WIDTH, PER_COLUMN, PER_ROW } from './scenes'
import type { Between, Part, Scene } from './scenes'
import { SPENT } from './spent'
import { SILLIES } from './thoughts'

/** Everything Clawd can be seen at has to have an owl in it that moves. A new one of his fails here until the owl has it too. */

// Every scene by name: a new one fails the type check until it is here, and then here until the owl has it.
const EVERY: Readonly<Record<Scene, true>> = { command: true, reply: true, code: true, read: true, web: true, team: true, think: true, pause: true, ponder: true, done: true, stuck: true, lost: true, compact: true, idle: true, sleep: true, spent: true, nap: true, flop: true, bar: true }
const SCENES = Object.keys(EVERY) as Scene[]
const ALONE = { helpers: [], room: 0 }
const shown = { act: 'code', t: 30 } as const
const times = (n: number, from = 0): number[] => Array.from({ length: n }, (_, i) => from + i)
/** What of Clawd is in a picture, and what of the owl. */
const clawdIn = (parts: readonly Part[]): Part[] => parts.filter(([, , w, h, color]) => (color === CLAY && ((w >= 12 && h >= 8) || (w === 2 && h === 5))) || color === HAND)
const owlIn = (parts: readonly Part[]): Part[] => {
  const its = new Set(owlParts)

  return parts.filter(part => its.has(part))
}
/** Draws every moment as the owl, and answers what is wrong: Clawd showing, no owl, or one that holds still throughout. */
const wrongWith = (draws: readonly (() => Part[])[], isHidden = false): string | undefined => {
  wearOwl(true)
  const owls: string[] = []
  let isClawd = false
  for (const draw of draws) {
    const parts = draw()
    isClawd ||= clawdIn(parts).length > 0
    owls.push(JSON.stringify(owlIn(parts)))
  }
  wearOwl(false)
  if (isClawd) return 'Clawd shows'
  if (owls.every(one => one === '[]')) return isHidden ? undefined : 'no owl'

  return new Set(owls).size < 2 ? 'holds still' : undefined
}
const check = (cases: readonly (readonly [string, readonly (() => Part[])[]])[]): void => {
  const wrong = cases.flatMap(([what, draws]) => {
    const one = wrongWith(draws)

    return one === undefined ? [] : [`${what}: ${one}`]
  })
  expect(wrong).toEqual([])
}
const at = (scene: Scene, computer: number, t: number, between: Between = {}, isBlinking = false): Part[] => frame(scene, t, computer, shown, ALONE, 0, undefined, isBlinking, between)

test('the owl moves in every scene, at every computer', () => {
  const animated = SCENES.flatMap(scene =>
    times(COMPUTERS).map(computer => {
      const moments = times(40).map(i => i * 3)
      const draws = moments.map(t => () => {
        const between: Between = scene === 'compact' ? { press: { n: 0, p: t % 45, up: 1, sat: 1 } } : scene === 'nap' || scene === 'flop' ? { rung: t > 60 ? t - 60 : undefined } : scene === 'spent' ? { cap: 1, cocoa: 1 } : scene === 'bar' ? { rung: t > 90 ? t - 90 : undefined } : {}

        return at(scene, computer, t, between, t % 30 === 0)
      })

      return [`${scene} at ${computer}`, draws] as const
    }),
  )
  check(animated)
})

test('the owl has every idle, arrival and silly thing of his', () => {
  check(IDLES.map(({ id, lasts }, which) => [`idle ${id}`, times(lasts).map(t => () => frame('idle', 0, 0, shown, ALONE, 0, { which, t }))] as const))
  check(ARRIVE.turns.map(({ id }, which) => [`arrival ${id}`, times(ARRIVALS[which]?.lasts ?? 0).map(t => () => frame('idle', 0, 0, shown, ALONE, 0, undefined, false, { arriving: { which, t } }))] as const))
  check(
    SILLIES.flatMap(({ id, lasts, isAtDesk }, which) =>
      [...times(COMPUTERS).map(computer => ['think', computer] as const), ...(isAtDesk === true ? [] : [['ponder', 0] as const])].map(
        ([scene, computer]) => [`silly ${id}, ${scene} at ${computer}`, times(lasts).map(t => () => at(scene, computer, 0, { silly: { which, t, into: 1 } }))] as const,
      ),
    ),
  )
})

test('the owl celebrates, shakes its head, turns its screen off and runs out of usage', () => {
  check([
    ['hops', times(40).map(t => () => at('done', 0, t, { cheer: 0 }))],
    ['its sparks', times(SPARKS[1], SPARKS[0]).map(t => () => at('done', 0, t))],
    ['no, standing', times(45).map(t => () => at('idle', 0, 0, { shake: Math.sin(t / 3) }))],
    ...times(COMPUTERS).map(computer => [`no, at ${computer}`, times(45).map(t => () => at('pause', computer, 0, { shake: Math.sin(t / 3) }))] as const),
    ...SPENT.turns.map(({ id }) => [`out of usage, ${id}`, times(120).map(t => () => at(id === 'slump' ? 'nap' : id === 'bar' ? 'bar' : 'spent', 0, t, { cap: 1, cocoa: 1 }))] as const),
  ])
})

test('the owl has every message and letter, both ways', () => {
  const shows = [...MESSAGE.turns.map(({ id }) => [id, false] as const), ...LETTER.turns.flatMap(({ id }) => [[id, false] as const, [id, true] as const])]
  check(
    shows.flatMap(([way, isGetting]) =>
      times(COMPUTERS).map(computer => {
        const draws = times(50).map(i => () => {
          const show: Show = { way, isGetting, age: i, t: Math.min(i, 30), over: 1, to: 0, isSeen: true, isSent: true, line: Math.max(0, i - opens({ way, isGetting, age: 0, t: 0, over: 0 })) }

          return frame('code', 45, computer, shown, ALONE, 0, undefined, false, { isResting: true, show })
        })

        return [`${way} ${isGetting ? 'in' : 'out'} at ${computerAt(computer).id}`, draws] as const
      }),
    ),
  )
})

test('helpers and the agents of agents move too', () => {
  const tiny = (t: number) => [{ id: 9, of: 1, age: t, seat: 0 }]
  const one = (more: object, t: number) => ({ helpers: [{ id: 1, age: t, place: 0, ...more }], room: 1, tiny: tiny(t) })
  const draws = (more: (t: number) => object) => times(60).map(t => () => frame('code', 45, 0, shown, one(more(t), t), 0, undefined, false, { isResting: true }))
  check([
    ['typing', draws(() => ({}))],
    ['done', draws(t => ({ leaving: t % 14 }))],
    ['failed', draws(t => ({ leaving: t % 22, cut: 'failed' }))],
    ['stopped', draws(t => ({ leaving: t % 22, cut: 'stopped' }))],
    ['reading a page', draws(t => ({ reads: { how: 'page', age: t % 13, t: t % 13 } }))],
    ['reading a face', draws(t => ({ reads: { how: 'face', age: t % 14, t: t % 14 } }))],
    ['walking', draws(t => ({ stride: t % 3 }))],
  ])
})

test('the owl answers a click', () => {
  const clicked = (scene: 'idle' | 'code' | 'sleep' | 'nap'): (() => Part[])[] => {
    wearOwl(true)
    const live = begin({ act: 'idle', task: null, computer: 0, helpers: [], born: 0 })
    Object.assign(live, { scene: scene, wanted: scene, since: 100 })
    const draw = (): Part[] => {
      greet(live, false)

      return frame(live.scene, 0, 0, shown, ALONE)
    }
    const spots = draw()
    const [x, y] = spots[Math.floor(spots.length / 2)] ?? [30, 40]
    press(live, 0, { type: 'down', button: 'left', x: 0, y: 0, fine: { x: (x + 0.1) / PER_COLUMN, y: (y + 0.1) / PER_ROW } } as unknown as ClientPointerEvent, () => spots)

    return times(90).map(i => () => {
      if (i % 3 === 0) tick(live, false)
      move(live, 0, false)
      step(live, false)

      return draw()
    })
  }
  for (const scene of ['idle', 'code', 'sleep', 'nap'] as const) check([[`click, ${scene}`, clicked(scene)]])
})
