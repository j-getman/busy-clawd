import { barnOwl, BARN, flip, smallOwl, sprite, TIP, WING_CHIN, WING_UP } from './owlArt'
import type { Eyes } from './owlArt'
import { skin, speciesOf } from './owlSkin'
import type { Species } from './owlSkin'
import { paint, r, skinned } from './pixels'
import type { Figure, Look } from './pixels'

/**
 * The barn owl in Clawd's place. Every scene draws him out of the same few pieces: his body, his arms, his legs, his hands
 * and his eyes. Here is what each of them is for an owl, so it takes his seat at all five computers and does what he does.
 */

/** How far above where his body begins the top of an owl's head is. */
const ABOVE = 8

/** Where the owl was last drawn, and the arms that were put out before its body was. */
let at: { x: number; body: number } | undefined
let raised: { isRight: boolean; y: number }[] = []

const EYES: Readonly<Record<Look, Eyes>> = { open: 'open', shut: 'shut', happy: 'happy', peek: 'peek', stir: 'half' }

/** A wing held up and out from a shoulder. `high` is how far up it is, from 0 to 1. */
const wingUp = (x: number, body: number, isRight: boolean, high: number): void =>
  sprite(x + (isRight ? 19 : -5), body + 6 - Math.round(high * 8), isRight ? flip(WING_UP) : WING_UP, BARN)

const body = (x: number, y: number, h: number): void => {
  const [left, top] = [Math.round(x), Math.round(y)]
  at = { x: left, body: top }
  paint.head = [left, top]
  // A taller body of his, as he stretches, is more of its belly over its legs.
  if (h > 17) {
    r(left + 5, top + 17, 14, h - 16, BARN.T)
    r(left + 7, top + 17, 10, h - 17, BARN.c)
  }
  barnOwl(left, top - ABOVE, { eyes: 'open', turn: turnOf(), isFootless: true })
  for (const arm of raised) lifted(arm)
  raised = []
  if ((skin.hi?.wave ?? 0) > 0.2) wingUp(left, top, true, skin.hi?.wave ?? 0)
}
/** Its face turns as far as his front does, a lot less far, and past a point all of its head is turned away. */
const turnOf = (): number => (Math.abs(paint.turned) > 12 ? 12 : Math.max(-3, Math.min(3, paint.turned / 3)))

/** His arm is its wing, which is folded away unless it is up. */
const stub = (x: number, y: number, isRight: boolean): void => {
  const arm = { isRight, y: Math.round(y - paint.shrug - paint.raised[isRight ? 1 : 0]) }
  // His arms are mostly put out before his body is, which says how high they are.
  if (at === undefined) raised.push(arm)
  else lifted(arm)
}
const lifted = ({ isRight, y }: { isRight: boolean; y: number }): void => {
  if (at === undefined) return
  // As he stands, an arm is 8 below the top of his body.
  const high = at.body + 8 - y
  if (high > 2) wingUp(at.x, at.body, isRight, Math.min(1, high / 8))
}
const feet = (x: number, y: number): void => [7, 13].forEach(q => sprite(Math.round(x + q), Math.round(y), ['.FF.', '.FF.', '.FF.', 'FoFo'], BARN))

/** A hand is the end of a wing, with the rest of the wing from the shoulder to it. */
const hand = (x: number, y: number): void => {
  const [left, top] = [Math.round(x), Math.round(y - paint.shrug)]
  const isRight = at === undefined ? left > 24 : left + 2 > at.x + 12
  if (at !== undefined) {
    const from: readonly [number, number] = [at.x + (isRight ? 19 : 1), at.body + 7]
    const to: readonly [number, number] = [left, top]
    const far = Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1])
    // Only as far as a wing reaches: what is held out further is on its own.
    if (far < 30) {
      const steps = Math.max(1, Math.ceil(far / 3))
      const along = Array.from({ length: steps }, (_, i) => [Math.round(from[0] + ((to[0] - from[0]) * i) / steps), Math.round(from[1] + ((to[1] - from[1]) * i) / steps)] as const)
      // All of its edge first, so that no part of the edge crosses the wing.
      along.forEach(([a, b]) => r(a - 1, b - 1, 6, 6, BARN.o))
      along.forEach(([a, b]) => r(a, b, 4, 4, BARN.T))
      along.forEach(([a, b]) => r(a, b, 4, 2, BARN.t))
    }
  }
  sprite(left - 1, top, isRight ? flip(TIP) : TIP, BARN)
}

const eyes = (left: number, y: number, look: Look): void => {
  if (at === undefined) return
  const { x, body: top } = at
  if (Math.abs(paint.turned) > 12) return
  const its: Eyes = skin.hi?.peek === true ? 'peek' : skin.hi?.glad === true ? 'happy' : look === 'open' && paint.isBlinking ? 'shut' : EYES[look]
  face(x, top - ABOVE, { eyes: its, ex: left - x - 4, ey: y - top - 4, turn: turnOf() })
}
/** Only the face again, over what was drawn of it, with these eyes. */
const face = (x: number, top: number, how: { eyes: Eyes; ex: number; ey: number; turn: number }): void => {
  const { window } = paint
  const from = top + 3
  // All that is drawn of it below the brow and above the breast.
  paint.window =
    window === undefined
      ? { left: x + 4, top: from, right: x + 20, bottom: top + 14 }
      : { left: Math.max(window.left, x + 4), top: Math.max(window.top, from), right: Math.min(window.right, x + 20), bottom: Math.min(window.bottom, top + 14) }
  if (paint.window.left < paint.window.right && paint.window.top < paint.window.bottom) barnOwl(x, top, { ...how, isFootless: true })
  paint.window = window
}

/** A wing under its chin as it thinks, its head level. It goes over everything on it, so it is drawn after the face. */
export const chin = (): void => {
  if (at === undefined || paint.isCoarse) {
    if (at !== undefined) r(at.x + 12, at.body + 6, 8, 4, BARN.T)
    return
  }
  sprite(at.x + 9, at.body + 4, WING_CHIN, BARN)
}

const OWL: Figure = { body, stub, legs: feet, hand, eyes }

/** Has whatever is drawn from here on be the owl, or Clawd again. */
export const wearOwl = (isOwl: boolean, species: typeof skin.species = {}): void => {
  Object.assign(skin, { isOwl, species, hi: undefined, mini: undefined })
  skinned.as = isOwl ? OWL : undefined
}
/** A new drawing begins, and nothing of the last one says where the owl is. */
export const startOwl = (): void => {
  at = undefined
  raised = []
}

// ---- The helpers ----

/**
 * A small owl that stands where a mini would, its left side at `x`: which one it is goes by the helper's number. It types at
 * its laptop with a wing, hops when it is done, and holds what it reads.
 */
export const owlHelper = (x: number, id: number, { isDown, isDone, isNodding, holds, grip, up, stride, isBlinking }: { isDown: boolean; isDone: boolean; isNodding: boolean; holds: boolean; grip: number; up: number; stride: number; isBlinking: boolean }): void => {
  const species = speciesOf(id)
  const hi = skin.mini?.(id)
  const { drop } = paint
  paint.drop = drop - up
  const eyes: Eyes = hi?.glad === true || (isDone && !paint.isCoarse) ? 'happy' : isBlinking || isNodding ? 'shut' : 'open'
  smallOwl(x, 48, species, { eyes, ex: hi?.glad === true || isDone ? 0 : 1, give: isDown && !paint.isCoarse ? 1 : 0, stride })
  if (isDone || (hi?.wave ?? 0) > 0.2) smallWing(x, species, Math.round((hi?.wave ?? 1) * 3))
  if (!isDone) {
    const y = Math.round(isDown ? 43 : holds ? grip : 41)
    r(x + 10, y, 5, 3, wingOf(species))
    r(x + 14, y + 1, 2, 1, wingOf(species))
  }
  paint.drop = drop
}
/** The dark of its plumage, which its wings have. A snowy one is white all over, but for a gray edge. */
const WINGS: Readonly<Record<Species, string>> = { snowy: '#b9bec6', tawny: '#7a432a', burrowing: '#6d533b', horned: '#66482f', little: '#6b5944', sawWhet: '#854d30' }
export const wingOf = (species: Species): string => WINGS[species]
/** Both wings up, for a hop or a wave. */
export const smallWing = (x: number, species: Species, high: number): void =>
  [
    [-2, -1],
    [14, 1],
  ].forEach(([q = 0, way = 1]) => {
    r(x + q, 40 - high, 2, 4, wingOf(species))
    r(x + q + way, 38 - high, 1, 3, wingOf(species))
  })
