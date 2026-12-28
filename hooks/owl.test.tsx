import type { ClientPointerEvent } from 'claude-code'
import { expect } from 'claude-code/testing'

import type { Doing } from '../types'
import { ARRIVALS } from './arrivals'
import { cells } from './cells'
import { greet, press, step } from './clicks'
import { IDLES } from './idles'
import { begin, move } from './motion'
import { wearOwl } from './owl'
import { owners } from './owlArt'
import { speciesForType, speciesOf, SPECIES } from './owlSkin'
import { test } from './patient'
import { CLAY, HAND, INK, paint } from './pixels'
import { COMPUTERS, frame, HELPER_WIDTH, MOST_HELPERS, PER_COLUMN, PER_ROW } from './scenes'
import type { Part, Scene } from './scenes'

const SCENES: readonly Scene[] = ['command', 'reply', 'code', 'read', 'web', 'team', 'think', 'pause', 'ponder', 'done', 'stuck', 'lost', 'compact', 'idle', 'sleep', 'spent', 'nap', 'flop', 'bar']
const ALONE = { helpers: [], room: 0 }
/** Draws as the owl, and leaves everything Clawd's again for the other tests. */
const asOwl = <T,>(draw: () => T): T => {
  wearOwl(true)
  try {
    return draw()
  } finally {
    wearOwl(false)
  }
}
/** Whatever of Clawd is there: a piece of him or a mini as large as their bodies, or one of his legs. */
const clawdIn = (parts: readonly Part[]): Part[] => parts.filter(([, , w, h, color]) => (color === CLAY && ((w >= 12 && h >= 8) || (w === 2 && h === 5))) || color === HAND)
const shown = { act: 'code', t: 30 } as const

test('Clawd is as he was, also after the owl has been there', () => {
  const draw = (): Part[][] => SCENES.map(scene => frame(scene, 12, 0, shown, ALONE))
  const before = draw()
  asOwl(draw)
  expect(draw()).toEqual(before)
  expect(clawdIn(before[2] ?? []).length > 0).toBe(true)
})

test('nothing of Clawd shows while it is the owl, whatever it is at', () => {
  const left: string[] = []
  const five = [1, 2, 3, 4, 5].map((id, place) => ({ id, age: 40, place }))
  const look = (what: string, draw: () => Part[]): void => {
    const [his, parts] = [draw(), asOwl(draw)]
    // There is something to see wherever there is something of Clawd.
    if (clawdIn(parts).length > 0 || (parts.length === 0 && his.length > 0)) left.push(what)
  }
  for (let computer = 0; computer < COMPUTERS; computer++) {
    for (const scene of SCENES) {
      for (const t of [0, 6, 25, 60]) look(`${scene} ${computer} ${t}`, () => frame(scene, t, computer, shown, ALONE))
    }
  }
  IDLES.forEach(({ id, lasts }, which) => {
    for (let t = 0; t < lasts; t += 3) look(`${id} ${t}`, () => frame('idle', 0, 0, shown, ALONE, 0, { which, t }))
  })
  ARRIVALS.forEach(({ id, lasts }, which) => {
    for (let t = 0; t < lasts; t += 3) look(`${id} ${t}`, () => frame('idle', 0, 0, shown, ALONE, 0, undefined, false, { arriving: { which, t } }))
  })
  look('helpers', () => frame('code', 12, 0, shown, { helpers: five, room: 5 }))
  look('done', () => frame('code', 14, 0, shown, { helpers: five.map(one => ({ ...one, leaving: 4 })), room: 5 }))
  look('failed', () => frame('code', 14, 0, shown, { helpers: five.map(one => ({ ...one, leaving: 14, cut: 'failed' as const })), room: 5 }))
  look('tiny', () => frame('code', 14, 0, shown, { helpers: five.slice(0, 1), room: 1, tiny: [{ id: 9, of: 1, age: 60, seat: 0 }] }))
  look('team', () => frame('team', 14, 0, { act: 'team', t: 14 }, { helpers: five, room: 0 }))
  for (const way of ['call', 'jelly', 'walk']) {
    for (const isGetting of [false, true]) {
      for (let t = 0; t < 16; t++) look(`${way} ${t}`, () => frame('code', 40, 0, shown, { helpers: five.slice(0, 1), room: 1 }, 0, undefined, false, { show: { way, isGetting, t, age: t, over: 1, to: 1 } }))
    }
  }
  expect(left).toEqual([])
})

test('each kind of agent has its own owl, and one that was not heard of goes by its number', () => {
  expect(['Explore', 'Plan', 'general-purpose', 'worker', 'code-reviewer', 'security-review', 'test-runner', 'docs-writer', 'design', 'statusline-setup'].map(speciesForType)).toEqual(['snowy', 'tawny', 'burrowing', 'burrowing', 'horned', 'horned', 'horned', 'little', 'little', 'sawWhet'])
  expect(new Set(SPECIES.map((_, id) => speciesOf(id))).size).toBe(SPECIES.length)
  wearOwl(true, { 1: 'snowy' })
  const species = speciesOf(1)
  wearOwl(false)
  expect(species).toBe('snowy')
})

test('it has both its eyes in a terminal, of either make, wherever it looks', () => {
  for (const style of ['blocks', 'quarters'] as const) {
    Object.assign(paint, { isCoarse: true, isCoarsest: style === 'quarters' })
    try {
      for (let computer = 0; computer < COMPUTERS; computer++) {
        const parts = asOwl(() => frame('code', 12, computer, shown, ALONE))
        const eyes = new Set(parts.filter(([, , w, h, color]) => color === INK && w === 4 && h === 4).map(([x]) => x))
        expect([style, computer, eyes.size]).toEqual([style, computer, 2])
        expect(cells(parts, 0, style).length).toBe(6)
      }
    } finally {
      Object.assign(paint, { isCoarse: false, isCoarsest: false })
    }
  }
})

test('a click on the owl has it smile and lift a wing', () => {
  const doing: Doing = { act: 'idle', task: 'reply', computer: 0, helpers: [], born: 0 }
  const live = begin(doing)
  const draw = (): Part[] => {
    greet(live, false)
    return frame('idle', 0, 0, undefined, ALONE)
  }
  asOwl(() => {
    const before = draw()
    // In its breast, which is at the same place as his front.
    const down = { type: 'down', button: 'left', x: 0, y: 0, fine: { x: 36 / PER_COLUMN, y: 40 / PER_ROW } } as unknown as ClientPointerEvent
    press(live, MOST_HELPERS, { ...down, fine: { x: (MOST_HELPERS * HELPER_WIDTH + 36) / PER_COLUMN, y: 40 / PER_ROW } } as ClientPointerEvent, () => frame('idle', 0, 0, undefined, { helpers: [], room: MOST_HELPERS }))
    let changed = false
    for (let i = 0; i < 60; i++) {
      move(live, MOST_HELPERS, false)
      step(live, false)
      changed ||= JSON.stringify(draw()) !== JSON.stringify(before)
    }
    expect(changed).toBe(true)
  })
})

test('an owl never has more than one wing on a side, whatever it is doing with them', () => {
  const wrong = new Set<string>()
  const five = [1, 2, 3, 4, 5].map((id, place) => ({ id, age: 40, place }))
  let worked = 0
  const look = (what: string, draw: () => Part[]): void =>
    asOwl(() => {
      const shows = new Set(draw())
      for (const { drawn } of owners) {
        for (const side of drawn) {
          if (side.length > 1) worked++
          if (side.filter(pieces => pieces.some(piece => shows.has(piece))).length > 1) wrong.add(what)
        }
      }
    })
  for (const style of [undefined, 'blocks', 'quarters'] as const) {
    Object.assign(paint, { isCoarse: style !== undefined, isCoarsest: style === 'quarters' })
    try {
      for (let computer = 0; computer < COMPUTERS; computer++) {
        for (const scene of SCENES) {
          for (const t of [0, 6, 25, 60]) look(`${style} ${scene} ${computer} ${t}`, () => frame(scene, t, computer, shown, ALONE))
        }
      }
      IDLES.forEach(({ id, lasts }, which) => {
        for (let t = 0; t < lasts; t += 2) look(`${style} ${id} ${t}`, () => frame('idle', 0, 0, shown, ALONE, 0, { which, t }))
      })
      ARRIVALS.forEach(({ id, lasts }, which) => {
        for (let t = 0; t < lasts; t += 2) look(`${style} ${id} ${t}`, () => frame('idle', 0, 0, shown, ALONE, 0, undefined, false, { arriving: { which, t } }))
      })
      look(`${style} helpers`, () => frame('code', 12, 0, shown, { helpers: five, room: 5 }))
      look(`${style} done`, () => frame('code', 14, 0, shown, { helpers: five.map(one => ({ ...one, leaving: 4 })), room: 5 }))
      for (const way of ['call', 'jelly', 'walk']) {
        for (const isGetting of [false, true]) {
          for (let t = 0; t < 30; t++) look(`${style} ${way} ${t}`, () => frame('code', 40, 0, shown, { helpers: five.slice(0, 1), room: 1 }, 0, undefined, false, { show: { way, isGetting, t, age: t, over: 1, to: 1 } }))
        }
      }
    } finally {
      Object.assign(paint, { isCoarse: false, isCoarsest: false })
    }
  }
  expect([...wrong]).toEqual([])
  // And they were put to work: a folded one was taken away for it.
  expect(worked > 0).toBe(true)
})
