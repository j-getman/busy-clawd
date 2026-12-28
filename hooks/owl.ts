import { barnOwl, blade, coarseAt, coarseRaise, coarseReach, FOOT, heightOf, newEyes, owlEyes, owners, plumage, smallAt, smallOwl, sprite, TIPS, wing, WING_CHIN, WINGS_UP } from './owlArt'
import type { Drawn, Eyes, Owl, Owner } from './owlArt'
import { skin, speciesOf } from './owlSkin'
import type { Species } from './owlSkin'
import { paint, put, r, skinned, WIDTH, within } from './pixels'
import type { Figure, Look } from './pixels'

/**
 * The barn owl in Clawd's place. Every scene draws him out of the same few pieces: his body, his arms, his legs, his hands
 * and his eyes. Here is what each of them is for an owl, so it takes his seat at all five computers and does what he does.
 */

/** The barn owl's colors, for what is drawn of it in plain rectangles. */
export const BARN = { edge: '#8a574a', shade: '#b77a55', wing: '#d9a46a', lit: '#ecc995', spot: '#fdf8ec', patch: '#aa9ba6' } as const

/** How far above where his body begins the top of an owl's head is. */
const ABOVE = 10

/** Where the owl was last drawn, and what of it can be changed, and the wings that were put to work before its body was. */
let at: ({ x: number; body: number; how: Owl } & Drawn) | undefined
let waiting: (() => void)[] = []

const EYES: Readonly<Record<Look, Eyes>> = { open: 'open', shut: 'shut', happy: 'happy', peek: 'peek', stir: 'half' }

/** A wing held up and out from a shoulder. `high` is how far up it is, from 0 to 1. */
const wingUp = (isRight: boolean, high: number): void => {
  if (at === undefined) return
  const { x, body, owner } = at
  if (paint.isCoarse) {
    const [left, top] = coarseAt(x, body - ABOVE)

    return wing(owner, isRight ? 1 : 0, () => coarseRaise(left, 28, isRight ? 1 : 0, top + 24, high > 0.5 ? 16 : 8, BARN.shade))
  }
  wing(owner, isRight ? 1 : 0, () => sprite(x + (isRight ? 18 : -4), body + 3 - Math.round(high * 8), WINGS_UP[isRight ? 1 : 0]))
}

const body = (x: number, y: number, h: number): void => {
  const [left, top] = [Math.round(x), Math.round(y)]
  paint.head = [left, top]
  const how: Owl = { turn: turnOf(), isFront: skin.isSeated === true, isFootless: true }
  // A taller body of his, as he stretches, has it sit that much lower.
  const low = top + Math.max(0, h - 18)
  at = { x: left, body: low, how, ...barnOwl(left, low - ABOVE, how) }
  for (const use of waiting) use()
  waiting = []
  if ((skin.hi?.wave ?? 0) > 0.2) wingUp(true, skin.hi?.wave ?? 0)
}
/** Its face turns as far as his front does, a lot less far, and past a point all of its head is turned away. */
const turnOf = (): number => (Math.abs(paint.turned) > 12 ? 12 : Math.max(-3, Math.min(3, paint.turned / 3)))

/** His arm is its wing, which is folded away unless it is up. */
const stub = (x: number, y: number, isRight: boolean): void => {
  const arm = Math.round(y - paint.shrug - paint.raised[isRight ? 1 : 0])
  const lift = (): void => {
    if (at === undefined) return
    // As he stands, an arm is 8 below the top of his body.
    const high = at.body + 8 - arm
    if (high > 2) wingUp(isRight, Math.min(1, high / 8))
  }
  // His arms are mostly put out before his body is, which says how high they are.
  if (at === undefined) waiting.push(lift)
  else lift()
}
/** His legs are drawn from where his are, which is a pixel higher than they begin. */
const feet = (x: number, y: number): void => {
  // In a terminal they are part of its picture.
  if (!paint.isCoarse) [8, 13].forEach(q => sprite(Math.round(x + q) - 1, Math.round(y) - 1, FOOT))
}

/** What a hand does, a wing does: it reaches from the shoulder to there, and is no longer folded. */
const hand = (x: number, y: number): void => {
  const [left, top] = [Math.round(x), Math.round(y - paint.shrug)]
  const { lid } = paint
  const reachOut = (): void => {
    if (at === undefined) return
    const { x: its, body, owner } = at
    const isRight = left + 2 > its + 12
    // Its right one is under its chin.
    if (skin.isMusing === true && isRight) return
    if (paint.isCoarse) {
      const [edge, high] = coarseAt(its, body - ABOVE)
      // Over its own body there is nothing to reach for.
      if (left + 2 > edge && left + 2 < edge + 28) return
      return wing(owner, isRight ? 1 : 0, () => coarseReach(edge + (isRight ? 24 : 4), high + 24, isRight ? left + 4 : left, BARN.shade))
    }
    const from: readonly [number, number] = [its + (isRight ? 16 : 6), body + 3]
    // Further than a wing reaches, it stays folded.
    if (Math.abs(left - from[0]) + Math.abs(top - from[1]) >= 45) return
    const draw = (): void => {
      blade(from, [left, top], 8, BARN)
      sprite(left - 1, top, TIPS[isRight ? 1 : 0])
    }
    // Behind a laptop it goes down behind the lid, and only its end shows round it.
    wing(owner, isRight ? 1 : 0, () => {
      if (lid === undefined) return draw()
      within(-WIDTH, 0, WIDTH * 2, lid, () => blade(from, [left, top], 8, BARN))
      sprite(left - 1, top, TIPS[isRight ? 1 : 0])
    })
  }
  if (at === undefined) waiting.push(reachOut)
  else reachOut()
}

const eyes = (left: number, y: number, look: Look): void => {
  if (at === undefined) return
  const { x, body: top, how } = at
  if (Math.abs(paint.turned) > 12) return
  const its: Eyes = skin.hi?.peek === true ? 'peek' : skin.hi?.glad === true ? 'happy' : look === 'open' && paint.isBlinking ? 'shut' : EYES[look]
  newEyes(at, () => owlEyes(x, top - ABOVE, { ...how, eyes: its, ex: left - x - 4, ey: y - top - 4, turn: turnOf() }))
}

/** Its right wing under its chin as it thinks, its head level. It goes over everything on it, so it is drawn after the face. */
export const chin = (): void => {
  if (at === undefined) return
  const { x, body: top, owner } = at
  wing(owner, 1, () => {
    if (!paint.isCoarse) return sprite(x + 10, top + 0.5, WING_CHIN)
    // Up its side and in under its chin.
    const [left, high] = coarseAt(x, top - ABOVE)
    r(left + 24, high + 24, 4, 12, BARN.shade)
    r(left + 16, high + 24, 8, 4, BARN.shade)
  })
}

const OWL: Figure = { body, stub, legs: feet, hand, eyes }

/** Has whatever is drawn from here on be the owl, or Clawd again. */
export const wearOwl = (isOwl: boolean, species: typeof skin.species = {}): void => {
  Object.assign(skin, { isOwl, species, isSeated: false, isMusing: false, beside: 0, room: 0, hi: undefined, mini: undefined })
  skinned.as = isOwl ? OWL : undefined
  owners.length = 0
}
/** A new drawing begins, and nothing of the last one says where the owl is. */
export const startOwl = (): void => {
  at = undefined
  waiting = []
  owners.length = 0
  skin.isSeated = false
  skin.isMusing = false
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
  const owner = smallOwl(x, 48, species, { eyes, ex: hi?.glad === true || isDone ? 0 : 1, give: isDown && !paint.isCoarse ? 1 : 0, stride })
  if (isDone || (hi?.wave ?? 0) > 0.2) {
    const high = Math.round((hi?.wave ?? 1) * 3)
    raise(owner, x, 48, species, 1, high)
    if (isDone) raise(owner, x, 48, species, 0, high)
  }
  if (!isDone) reachTo(owner, x, 48, species, 1, [x + 15, Math.round(isDown ? 43 : holds ? grip : 41)])
  paint.drop = drop
}
/** Where a small one's shoulder is. */
const shoulder = (x: number, floor: number, species: Species, side: 0 | 1): readonly [number, number] => [x + (side === 1 ? 10 : 3), floor - Math.round(heightOf(species) * 0.55)]
const BROAD = 4.5
/** A small one's wing put out to something: its keys, a page, a letter. */
export const reachTo = (owner: Owner, x: number, floor: number, species: Species, side: 0 | 1, to: readonly [number, number]): void =>
  wing(owner, side, () => {
    const colors = plumage(species)
    if (paint.isCoarse) {
      const [left, high] = smallAt(x, floor)
      return coarseReach(left + (side === 1 ? 14 : 2), high + 16, to[0] + (side === 1 ? 2 : 0), colors.shade)
    }
    blade(shoulder(x, floor, species, side), to, BROAD, colors)
    if ((skin.beside ?? 0) > 3) return
    // Two feathers make its point.
    const out = side === 1 ? 0.5 : -2
    put(to[0] + out, to[1] - 0.5, 1.5, 0.5, colors.edge)
    put(to[0] + out / 2, to[1] + 0.5, 1.5, 0.5, colors.edge)
  })
/** A small one's wing up, for a hop, a wave or a glass. `high` is how far, from 0 to 3. */
export const raise = (owner: Owner, x: number, floor: number, species: Species, side: 0 | 1, high: number): void => {
  const [, top] = shoulder(x, floor, species, side)
  const [from, way] = side === 1 ? [x + 11, 1] : [x + 2.5, -1]
  // From the outside of its shoulder and more out than up, so that it is never across its face.
  wing(owner, side, () => {
    if (!paint.isCoarse) return blade([from, top], [from + way * 5.5, top - 1 - high], BROAD, plumage(species))
    const [left, up] = smallAt(x, floor)
    coarseRaise(left, 16, side, up + 16, 8, plumage(species).shade)
  })
}
