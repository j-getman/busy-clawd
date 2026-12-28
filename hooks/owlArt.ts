import { half, HELPER_WIDTH, INK, paint, put, r } from './pixels'
import type { Part } from './pixels'
import { BACK_HEAD, BEAK, BODY_FRONT, BODY_SIDE, FACE, FOLD_LEFT, FOLD_RIGHT, FOLD_SIDE, FOOT, HEAD, INKS, SMALL_ART, TIP, WING_CHIN, WING_UP } from './owlSprites'
import type { Art, SmallArt } from './owlSprites'
import { skin } from './owlSkin'
import type { Species } from './owlSkin'

/**
 * The owls. The pictures in `owlSprites.ts` have dots half the size of Clawd's pixels. The big one is a barn owl, 22 of his
 * pixels wide and 30 high, three quarters turned as it stands and facing us at its keyboard. A terminal has room for only a
 * quarter of that detail, so there is another picture of him for one, drawn on its own grid.
 */

type Block = readonly [x: number, y: number, width: number, height: number, ink: string]

/** A rectangle of each color in turn. Each may run on under whatever is laid after it, so specks don't break up what is behind them. */
const cover = (art: Art, order: readonly string[]): Block[] => {
  const rank = art.map(row => [...row].map(ink => order.indexOf(ink)))
  const found: Block[] = []
  order.forEach((ink, its) => {
    const done = new Set<number>()
    const may = (x: number, y: number): boolean => (rank[y]?.[x] ?? -1) >= its
    const column = (x: number, top: number, bottom: number): boolean => Array.from({ length: bottom - top + 1 }, (_, i) => may(x, top + i)).every(Boolean)
    const row = (y: number, left: number, right: number): boolean => Array.from({ length: right - left + 1 }, (_, i) => may(left + i, y)).every(Boolean)
    /** As far as it goes from one dot, widening first or heightening first. */
    const grown = (x: number, y: number, isWideFirst: boolean): [number, number, number, number] => {
      let [left, top, right, bottom] = [x, y, x, y]
      for (const isWide of [isWideFirst, !isWideFirst]) {
        if (isWide) {
          while (column(left - 1, top, bottom)) left--
          while (column(right + 1, top, bottom)) right++
        } else {
          while (row(top - 1, left, right)) top--
          while (row(bottom + 1, left, right)) bottom++
        }
      }

      return [left, top, right, bottom]
    }
    rank.forEach((line, y) =>
      line.forEach((own, x) => {
        if (own !== its || done.has(y * 100 + x)) return
        const [best = []] = [true, false]
          .map(isWideFirst => {
            const [left, top, right, bottom] = grown(x, y, isWideFirst)
            const mine: [number, number][] = []
            for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) if (rank[j]?.[i] === its && !done.has(j * 100 + i)) mine.push([i, j])

            return mine
          })
          .sort((one, other) => other.length - one.length)
        for (const [i, j] of best) done.add(j * 100 + i)
        // No further than the last dot of its own color, either way.
        const [across, down] = [best.map(([i]) => i), best.map(([, j]) => j)]
        const [left, top] = [Math.min(...across), Math.min(...down)]
        found.push([left, top, Math.max(...across) - left + 1, Math.max(...down) - top + 1, ink])
      }),
    )
  })

  return found
}
/** The fewest it takes, of the orders tried: from the commonest color to the rarest, and the same with each of them brought first. */
const blocks = (art: Art): readonly Block[] => {
  const amount = new Map<string, number>()
  for (const row of art) for (const ink of row) if (ink !== '.') amount.set(ink, (amount.get(ink) ?? 0) + 1)
  const common = [...amount].sort(([, a], [, b]) => b - a).map(([ink]) => ink)
  const [best = []] = common.map(first => cover(art, [first, ...common.filter(ink => ink !== first)])).sort((one, other) => one.length - other.length)

  return best
}
/** A picture with each patch of no more than `n` dots taken into what is around it. Its edge stays as it is. */
const merged = (art: Art, n: number): Art => {
  const rows = art.map(row => [...row])
  const seen = new Set<number>()
  rows.forEach((row, y) =>
    row.forEach((ink, x) => {
      if (ink === '.' || seen.has(y * 100 + x)) return
      const patch: [number, number][] = [[x, y]]
      const around = new Map<string, number>()
      seen.add(y * 100 + x)
      for (const [a, b] of patch) {
        for (const [i, j] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]] as const) {
          const next = rows[j]?.[i] ?? '.'
          if (next !== ink) around.set(next, (around.get(next) ?? 0) + 1)
          else if (!seen.has(j * 100 + i)) {
            seen.add(j * 100 + i)
            patch.push([i, j])
          }
        }
      }
      if (patch.length > n || around.has('.')) return
      const [most] = [...around].sort(([, a], [, b]) => b - a)[0] ?? [ink]
      for (const [a, b] of patch) (rows[b] as string[])[a] = most
    }),
  )

  return rows.map(row => row.join(''))
}
const plainer = new Map<number, WeakMap<Art, Art>>()
/** With helpers beside it there is not room for every speck, so the finest of them go. */
const crowded = (art: Art): Art => {
  const beside = skin.beside ?? 0
  if (beside < 2) return art
  // With four or five there is room for less of their markings, and of its own.
  const n = beside > 4 ? 8 : beside > 3 ? 4 : 1
  const known = plainer.get(n) ?? new WeakMap<Art, Art>()
  plainer.set(n, known)
  const its = known.get(art) ?? merged(art, n)
  known.set(art, its)

  return its
}
const made = new WeakMap<Art, readonly Block[]>()
/** Draws a picture with its left top corner at `x`, `y`. */
export const sprite = (x: number, y: number, art: Art): void => {
  let its = made.get(art)
  if (its === undefined) made.set(art, (its = blocks(art)))
  const [left, top] = [half(x), half(y)]
  for (const [i, j, w, h, ink] of its) put(left + i / 2, top + j / 2, w / 2, h / 2, INKS[ink] ?? INK)
}
export const flip = (art: Art): Art => art.map(row => [...row].reverse().join(''))
/** The right wing, and the right end of one. */
export const WINGS_UP = [WING_UP, flip(WING_UP)] as const
export const TIPS = [TIP, flip(TIP)] as const
export { FOOT, WING_CHIN }

// ---- Wings in use ----

/**
 * An owl has two wings and no arms: whatever it does with them, the folded one on that side is gone. Every wing of every
 * owl is drawn through `wing`, which takes away what was there before, so there is no way to have both.
 */
export type Owner = { has: [Part[], Part[]]; drawn: [Part[][], Part[][]] }
/** Every owl in the drawing under way, for the tests to count its wings. */
export const owners: Owner[] = []
const newOwner = (): Owner => {
  const owner: Owner = { has: [[], []], drawn: [[], []] }
  owners.push(owner)

  return owner
}
/** Takes these pieces out of the drawing, and answers where the first of them was. */
const remove = (pieces: readonly Part[]): number => {
  const gone = new Set(pieces)
  const first = paint.parts.findIndex(part => gone.has(part))
  for (let i = paint.parts.length - 1; i >= 0; i--) if (gone.has(paint.parts[i] as Part)) paint.parts.splice(i, 1)

  return first
}
/** Draws an owl's left (0) or right (1) wing, in place of the one it had. */
export const wing = (owner: Owner, side: 0 | 1, draw: () => void): void => {
  remove(owner.has[side])
  const { length } = paint.parts
  draw()
  owner.has[side] = paint.parts.slice(length)
  owner.drawn[side].push(owner.has[side])
}

export type Plumage = { edge: string; shade: string; wing: string; lit: string; spot?: string | undefined; patch?: string | undefined }
/**
 * A wing at work, from its shoulder to its point: broad at the shoulder, with a lit leading edge, and along its trailing
 * edge the feathers stand out one by one. `broad` is how broad it is at the shoulder.
 */
export const blade = (from: readonly [number, number], to: readonly [number, number], broad: number, colors: Plumage): void => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  // In a crowd it is laid in fewer, plainer strips.
  const isSparing = (skin.beside ?? 0) > 3
  // It is laid in upright strips if it goes more across than down, and in level ones if not.
  const isAcross = Math.abs(dx) >= Math.abs(dy)
  const steps = Math.max(2, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (isSparing ? 2.5 : 1.5)))
  const strips = Array.from({ length: steps }, (_, i) => {
    const [u, v] = [i / steps, (i + 1) / steps]
    const long = Math.max(0.5, half(Math.abs(isAcross ? dx : dy) / steps) + 0.5)
    const at = half(isAcross ? from[0] + dx * (dx < 0 ? v : u) : from[1] + dy * (dy < 0 ? v : u))
    // Round at the shoulder, or it shows a corner there.
    const wide = half((1.5 + (broad - 1.5) * (1 - u) ** 0.8) * (i === 0 ? 0.7 : 1))
    // Its front edge stays nearly straight, and it is the back one that narrows.
    const side = half((isAcross ? from[1] + dy * u : from[0] + dx * u - broad / 4) - (broad / 5) * (1 - u) + (i === 0 ? broad / 5 : 0))

    return { at, side, long, wide }
  })
  const strip = (at: number, side: number, long: number, wide: number, color: string): void => (isAcross ? put(at, side, long, wide, color) : put(side, at, wide, long, color))
  // All of its edge first, so that no part of the edge crosses the wing.
  strips.forEach(({ at, side, long, wide }) => strip(at - 0.5, side - 0.5, long + 1, wide + 1, colors.edge))
  strips.forEach(({ at, side, long, wide }) => strip(at, side, long, wide, isSparing ? colors.wing : colors.shade))
  if (isSparing) return
  strips.forEach(({ at, side, long, wide }) => strip(at, side, long, half(wide * 0.65), colors.wing))
  strips.forEach(({ at, side, long, wide }) => strip(at, side, long, half(wide * 0.25), colors.lit))
  if (paint.isCoarse) return
  // The soft gray of its shoulder, as on the folded wing.
  const { patch } = colors
  if (patch !== undefined) strips.slice(1, 3).forEach(({ at, side, long, wide }) => strip(at, side + half(wide * 0.3), long, half(wide * 0.3), patch))
  strips.forEach(({ at, side, long, wide }, i) => {
    if (i % 2 === 0) return
    strip(at, side + wide, half(long / 2), broad / 5, colors.edge)
    if (i % 4 === 1 && colors.spot !== undefined) strip(at, side + half(wide / 2), 0.5, 0.5, colors.spot)
  })
}

// ---- The barn owl ----

export type Eyes = 'open' | 'shut' | 'happy' | 'half' | 'peek'
/** A shut eye in a terminal: as dark as an open one, it would look wide awake. */
const LID = '#7c4b3a'
/** Each four dots by three, level and round, with one glint: slanted, they look cross. Shut, it is a calm level slit. */
const EYE: Readonly<Record<Exclude<Eyes, 'peek'>, Art>> = {
  open: ['.EE.', 'E7EE', '.EE.'],
  shut: ['....', '1111', '....'],
  happy: ['....', '.11.', '1..1'],
  half: ['....', '1111', '.EE.'],
}

export type Owl = {
  eyes?: Eyes
  /** Where its eyes go, a little off straight ahead. */
  ex?: number
  ey?: number
  /** How far its face is turned, in pixels, and past 6 it shows the back of its head. */
  turn?: number
  /** Facing us rather than three quarters turned. */
  isFront?: boolean
  /** Without its feet, such as when it is given them separately. */
  isFootless?: boolean
}
/** Where the body, the head and the face are from the owl's left side, in each of the two ways it stands. */
const PLACE = { side: { body: 1, head: 7, face: 2.5, feet: [11, 14.5] }, front: { body: 3.5, head: 5, face: 1.5, feet: [8.5, 12.5] } } as const

/*
 * A terminal's picture is designed on its own grid: a dot of `quarters` is two of his pixels wide and four high, and a
 * character is two dots each way with two colors at most. It faces us, the same on both sides, and only ever moves by whole
 * characters, so its face never changes.
 */

/** Where `x` comes out at the left of a character. */
const snapX = (x: number): number => {
  const shift = half(paint.origin) - (skin.room ?? 0) * HELPER_WIDTH

  return Math.round((x + shift) / 4) * 4 - shift
}
/** Where `y` comes out at the top of one. */
const snapY = (y: number): number => Math.round((y + paint.drop) / 8) * 8 - paint.drop
/** The top left of the big one in a terminal: its head is a row down, and two rows down when it has lain down to sleep. */
export const coarseAt = (x: number, top: number): readonly [number, number] => [snapX(x - 2), snapY(top > 20 ? 16 : 8)]

/** Dark rim, face, beak, breast and wing. */
const COARSE_INKS: Readonly<Record<string, string>> = { R: '#8a574a', F: '#fdf8ec', B: '#d9913f', C: '#efd3a0', W: '#b77a55' }
/** A heart of a face with its brow in a V, and under it the breast. Its eyes and wings are drawn over it. */
const COARSE_BIG = ['..RRRRRRRRRR..', '.RFFFFRRFFFFR.', 'RFFFFFRRFFFFFR', 'RFFFFFBBFFFFFR', '.RFFFFFFFFFFR.', '..RRRRRRRRRR..', '..CCCCCCCCCC..', '..CCCCCCCCCC..', '..CCCCCCCCCC..', '....BB..BB....']
/** One letter to a dot. */
const coarse = (x: number, y: number, rows: readonly string[], inks: Readonly<Record<string, string>> = COARSE_INKS): void =>
  rows.forEach((row, j) => {
    for (const run of row.matchAll(/([^.])\1*/g)) r(x + run.index * 2, y + j * 4, run[0].length * 2, 4, inks[run[1] ?? ''] ?? INK)
  })
/** A wing put out level to something: from the body to there, in one row of characters. */
export const coarseReach = (from: number, y: number, to: number, color: string): void => {
  const end = snapX(to)
  r(Math.min(from, end), y, Math.max(4, Math.abs(end - from)), 8, color)
}
/** A wing held up, a column of characters out from the body so that it is never taken for part of the head. */
export const coarseRaise = (x: number, wide: number, side: 0 | 1, shoulder: number, high: number, color: string): void => {
  const out = side === 1 ? x + wide : x - 4
  r(out, shoulder - high, 4, high + 4, color)
  r(side === 1 ? out - 4 : out, shoulder, 8, 8, color)
}
/** The wings it has folded: one on the near side as it stands turned, and both as it faces us. A terminal has it face us. */
const folded = (x: number, top: number, isFront: boolean): Owner => {
  const owner = newOwner()
  if (paint.isCoarse) {
    const [left, high] = coarseAt(x, top)
    ;([0, 1] as const).forEach(side => wing(owner, side, () => r(left + side * 24, high + 24, 4, 12, COARSE_INKS.W ?? INK)))
  } else if (isFront) [FOLD_LEFT, FOLD_RIGHT].forEach((art, i) => wing(owner, i === 0 ? 0 : 1, () => sprite(x + PLACE.front.body, top + 8.5, crowded(art))))
  else wing(owner, 0, () => sprite(x + PLACE.side.body, top + 8.5, crowded(FOLD_SIDE)))

  return owner
}

/** Its eyes alone, so that they can be drawn again shut. Where they are is where `barnOwl` was last told to draw it. */
export const owlEyes = (x: number, top: number, { eyes = 'open', ex = 0, ey = 0, turn = 0, isFront = false }: Owl): void => {
  if (Math.abs(turn) > 6) return
  const at = PLACE[isFront ? 'front' : 'side']
  if (paint.isCoarse) {
    // Two dots square with face all round. Shut, a lid under where it was, and higher up for a smile.
    const [left, high] = coarseAt(x, top)
    ;([6, 18] as const).forEach((q, i) => {
      if (eyes === 'open' || (eyes === 'peek' && i === 1)) return r(left + q, high + 8, 4, 4, INK)
      r(left + q - (i === 0 ? 2 : 0), high + (eyes === 'happy' ? 8 : 12), 6, 4, LID)
    })
    return
  }
  const near = (n: number): number => Math.max(-1, Math.min(1, half(n / 2)))
  const left = x + at.head + at.face + half(turn / 2) + near(ex)
  ;[2.5, 6.5].forEach((q, i) => {
    const its = eyes === 'peek' ? (i === 1 ? 'open' : 'shut') : eyes
    sprite(left + q, top + 4.5 + near(ey), EYE[its])
  })
}

/** An owl that has been drawn: its wings, and the pieces that are its eyes, so that either can be changed. */
export type Drawn = { owner: Owner; eyes: Part[] }
/** Puts new eyes where the old ones are, under whatever has come in front of them since. */
export const newEyes = (drawn: Drawn, draw: () => void): void => {
  const from = remove(drawn.eyes)
  const { length } = paint.parts
  draw()
  drawn.eyes = paint.parts.slice(length)
  if (from >= 0) paint.parts.splice(from, 0, ...paint.parts.splice(length))
}
/** The barn owl, `x` its left side and `top` the top of its head: 30 high, and its feet end there. */
export const barnOwl = (x: number, top: number, how: Owl = {}): Drawn => {
  const { turn = 0, isFront = false, isFootless = false } = how
  const at = PLACE[isFront ? 'front' : 'side']
  const isBack = Math.abs(turn) > 6
  let owner: Owner
  if (paint.isCoarse) {
    const [left, high] = coarseAt(x, top)
    coarse(left, high, isBack ? COARSE_BIG.map(row => row.replace(/F/g, 'W').replace(/B(?=.*R)/g, 'W')) : COARSE_BIG)
    owner = folded(x, top, true)
  } else {
    sprite(x + at.body, top + 8.5, crowded(isFront ? BODY_FRONT : BODY_SIDE))
    owner = folded(x, top, isFront)
    if (!isFootless) at.feet.forEach(q => sprite(x + q - 1, top + 26, FOOT))
    sprite(x + at.head, top, crowded(isBack ? BACK_HEAD : HEAD))
    if (!isBack) {
      const face = x + at.head + at.face + half(turn / 2)
      sprite(face, top + 2, crowded(FACE))
      sprite(face + 5, top + 5.5, BEAK)
    }
  }
  const { length } = paint.parts
  owlEyes(x, top, how)

  return { owner, eyes: paint.parts.slice(length) }
}

// ---- The smaller ones ----

/** How high one of them is, ears, feet and all. */
export const heightOf = (species: Species): number => SMALL_ART[species].art.length / 2
/**
 * What a terminal knows each by, with one bold mark apiece: `D` its darker color, `L` its face and breast, `P` white, `B`
 * beak and feet, `W` its folded wings. Ear tufts, all white, long legs, a round brown disc, a pale brow, and a white blaze.
 */
const HEAD_TOP = ['.DDDDDD.', 'DDDDDDDD']
/** Its eyes go in the upper of these, with no rim there, so that each has a character of its own. */
const FACE_ROWS = ['LLLLLLLL', 'LLLBBLLL']
const BREAST = ['LLLLLLLL', '..B..B..']
type Coat = { dark: string; light: string; rows: readonly string[] }
const COATS: Readonly<Record<Species, Coat>> = {
  // Not quite white, or there would be nothing of it on a white screen.
  snowy: { dark: '#e4e8ef', light: '#e4e8ef', rows: [...HEAD_TOP, ...FACE_ROWS, ...BREAST] },
  tawny: { dark: '#7a4a2e', light: '#c08350', rows: ['..DDDD..', '.DDDDDD.', ...FACE_ROWS, '.DDDDDD.', '..DDDD..'] },
  burrowing: { dark: '#5d4632', light: '#dcc39c', rows: [...HEAD_TOP, ...FACE_ROWS, '..L..L..', '..L..L..'] },
  horned: { dark: '#4a3324', light: '#d68e4c', rows: ['DD....DD', 'DDDDDDDD', ...FACE_ROWS, ...BREAST] },
  little: { dark: '#554636', light: '#a8957c', rows: ['DDDDDDDD', 'PPPPPPPP', ...FACE_ROWS, ...BREAST] },
  sawWhet: { dark: '#93532f', light: '#f6efe0', rows: ['DDDPPDDD', 'DDDPPDDD', ...FACE_ROWS, ...BREAST] },
}
const inksOf = ({ dark, light }: Coat): Readonly<Record<string, string>> => ({ D: dark, L: light, P: '#fdf8ec', B: '#d9913f', W: dark === light ? '#b9bfca' : dark })
/** The top left of a small one in a terminal. */
export const smallAt = (x: number, floor: number): readonly [number, number] => [snapX(x), snapY(floor - 24)]

/** A small one's plumage, for its wings at work. */
export const plumage = (species: Species): Plumage => {
  const [edge, shade, main, lit] = SMALL_WINGS[species]

  return { edge, shade, wing: main, lit }
}
const SMALL_WINGS: Readonly<Record<Species, readonly [edge: string, shade: string, wing: string, lit: string]>> = {
  snowy: ['#aeb3bd', '#d9dce2', '#d9dce2', '#f7f7f3'],
  tawny: ['#6f3f2a', '#8a5030', '#a4643c', '#c08350'],
  burrowing: ['#5d4632', '#75593d', '#8f6e4b', '#b0906a'],
  horned: ['#4a3324', '#66482f', '#7d5c3c', '#a58258'],
  little: ['#554636', '#6c5a47', '#8d7860', '#a8957c'],
  sawWhet: ['#7a452c', '#93532f', '#a8663f', '#c98b60'],
}
const bodies = new Map<Species, readonly [body: Art, feet: readonly [Art, Art]]>()
/** Its picture without its legs, and each leg on its own, so that one can be lifted. */
const cut = (species: Species): readonly [body: Art, feet: readonly [Art, Art]] => {
  let its = bodies.get(species)
  if (its === undefined) {
    const { art, legs }: SmallArt = SMALL_ART[species]
    const feet = art.slice(-legs)
    bodies.set(species, (its = [art.slice(0, -legs), [feet.map(row => row.slice(0, 14)), feet.map(row => row.slice(14))]]))
  }

  return its
}

export type Small = {
  eyes?: Eyes
  /** Toward its laptop, or away from it. */
  ex?: number
  give?: number
  /** Which foot is off the ground. */
  stride?: number
}
/** A small owl of one of the species, 14 wide, with `x` its left side and `floor` what it stands on. */
export const smallOwl = (x: number, floor: number, species: Species, { eyes = 'open', ex = 0, give = 0, stride = 0 }: Small = {}): Owner => {
  const { legs, eye: [row, inset], iris, beak: [bx, by, beak] }: SmallArt = SMALL_ART[species]
  const top = floor - heightOf(species) + give
  const owner = newOwner()
  if (paint.isCoarse) {
    const coat = COATS[species]
    const inks = inksOf(coat)
    const [left, high] = smallAt(x, floor)
    coarse(left, high, coat.rows, inks)
    // Long legs leave no room for wings lower down.
    const at = species === 'burrowing' ? 8 : 16
    ;([0, 1] as const).forEach(i => wing(owner, i, () => r(left + i * 14, high + at, 2, species === 'tawny' ? 4 : 8, inks.W ?? INK)))
    ;[2, 12].forEach(q => (eyes === 'shut' || eyes === 'happy' ? r(left + q, high + 8, 2, 2, LID) : r(left + q, high + 8, 2, 4, INK)))

    return owner
  }
  const [body, feet] = cut(species)
  feet.forEach((foot, i) => sprite(x + i * 7, floor - legs / 2 - (stride === i + 1 ? 1 : 0), foot))
  sprite(x, top, crowded(body))
  const { wing: art }: SmallArt = SMALL_ART[species]
  ;[art, mirrored(art)].forEach((own, i) => wing(owner, i === 0 ? 0 : 1, () => sprite(x + i * 7, top, crowded(own))))
  const shift = Math.max(-0.5, Math.min(0.5, half(ex / 2)))
  ;[inset, body[0] === undefined ? inset : body[0].length - inset - 4].forEach((q, i) => {
    const [left, high] = [x + q / 2 + shift, top + row / 2]
    const its = eyes === 'peek' ? (i === 1 ? 'open' : 'shut') : eyes
    // A dark eye is like the barn owl's, and a bright one has its color round the pupil.
    if (its !== 'open' || iris === 'E') return sprite(left, high, EYE[its])
    sprite(left, high, BRIGHT[iris] ?? EYE.open)
  })
  sprite(x + bx / 2 + shift / 2, top + by / 2, beak)

  return owner
}
const flips = new WeakMap<Art, Art>()
const mirrored = (art: Art): Art => {
  const its = flips.get(art) ?? flip(art)
  flips.set(art, its)

  return its
}
const BRIGHT: Readonly<Record<string, Art>> = Object.fromEntries(['Y', 'O'].map(iris => [iris, [`.${iris}${iris}.`, `${iris}7E${iris}`, `${iris}EE${iris}`, `.${iris}${iris}.`]]))

/** A tiny owlet, 6 wide and 7 high, for an agent of an agent. */
export const owlet = (x: number, top: number, species: Species, isShut: boolean): void => {
  const { dark, light } = COATS[species]
  r(x + 1, top, 4, 1, dark)
  r(x, top + 1, 6, 4, dark)
  put(x + 0.5, top + 5, 5, 1, dark)
  put(x + 1.5, top + 6, 3, 0.5, dark)
  put(x + 0.5, top + 1.5, 5, 2.5, light)
  put(x + 1.5, top + 4.5, 3, 1.5, light)
  if (species === 'horned') [0, 5].forEach(q => put(x + q, top - 1, 1, 2, dark))
  ;[1, 3.5].forEach(q => put(x + q, top + 2.5, 1.5, isShut ? 0.5 : 1, INK))
  put(x + 2.5, top + 3.5, 1, 1, '#d9a45a')
  ;[1.5, 3.5].forEach(q => put(x + q, top + 6.5, 1, 0.5, INKS.c ?? INK))
}
