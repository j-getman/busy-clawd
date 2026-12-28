import { INK, paint, r, within } from './pixels'
import type { Species } from './owlSkin'

/**
 * The owls, a letter for each pixel. The big one is a barn owl, 24 wide and 28 high: a tawny shell of a head, a heart of a
 * face on it that can turn a little, and a cream breast between folded wings. In a terminal there is only room for half
 * as much, so there is a second, plainer picture of him, drawn twice as large.
 */

type Inks = Readonly<Record<string, string>>

export const BARN = {
  o: '#6b4430',
  T: '#a56b3a',
  t: '#cc9152',
  l: '#e3b372',
  g: '#918a94',
  f: '#f8f0e2',
  s: '#e6d4b8',
  c: '#f5e7cb',
  n: '#dcc096',
  k: '#a5764f',
  p: '#fff9ee',
  b: '#dfb48e',
  B: '#9c6a50',
  F: '#c9a186',
} as const
const EYE_GLINT = '#ffffff'

/** Draws a picture, one rectangle for each run of a color, and as tall as the rows in which it is the same. */
export const sprite = (x: number, y: number, rows: readonly string[], inks: Inks, size = 1): void => {
  const open = new Map<string, { from: number; long: number; top: number; high: number; ink: string }>()
  const lay = ({ from, long, top, high, ink }: { from: number; long: number; top: number; high: number; ink: string }): void =>
    r(x + from * size, y + top * size, long * size, high * size, inks[ink] ?? INK)
  rows.forEach((row, j) => {
    const here = new Set<string>()
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const key = `${run.index} ${run[0].length} ${run[1]}`
      here.add(key)
      const above = open.get(key)
      if (above !== undefined) above.high += 1
      else open.set(key, { from: run.index, long: run[0].length, top: j, high: 1, ink: run[1] ?? '' })
    }
    for (const [key, one] of open) {
      if (here.has(key)) continue
      lay(one)
      open.delete(key)
    }
  })
  open.forEach(lay)
}
/** The left half of something, and the same the other way round beside it. */
const both = (half: readonly string[]): string[] => half.map(row => row + [...row].reverse().join(''))
export const flip = (rows: readonly string[]): string[] => rows.map(row => [...row].reverse().join(''))

// ---- The barn owl ----

const SHELL = both([
  '........oooo',
  '......ooTTTT',
  '....ooTTtttt',
  '...oTtttltTt',
  '..oTtttttttt',
  '..oTtttttttt',
  '.oTttltttttt',
  '.oTttttttttt',
  '.oTttttttttt',
  '.oTltttttttt',
  '.oTttttttttt',
  '..oTtttttttt',
  '..oTtltttttt',
  '...oTttttttt',
  '....oTTttttt',
  '.....ooTTttt',
])
/** The heart of its face, from three rows down. */
const FACE = both([
  '.....ooo....',
  '...oofffoo..',
  '..offffffso.',
  '.ofsffffffst',
  '.ofsffffffss',
  '.ofsffffffss',
  '.ofsfffffffs',
  '.ofssfffffff',
  '..ofssffffff',
  '...ofssfffff',
  '....oofsssff',
  '......ooosss',
  '.........ooo',
])
const BEAK = ['bb', 'bb', 'bb', 'BB']
/** The back of its head, when it has turned right round. */
const SPECKLES = ['..p.......g.....', '.....g.......p..', '.p.......p......', '........g.......', '...g..........g.', '..........p.....', '.....p..........']
const BODY = both([
  '.....oTttccc',
  '...oTtttTccc',
  '..oTttttTccc',
  '..oTtgttTccc',
  '.oTtttttTccc',
  '.oTtltttTccc',
  '.oTtttltTccc',
  '.oTttttTcccc',
  '.ooTtTtTnccc',
  '..ooTtToonnc',
  '....oTo.oonn',
])
/** Pale pearls on its wings and dark flecks on its breast, which are not the same on both sides. */
const PEARLS = [[4, 2], [3, 5], [6, 4], [19, 3], [20, 6], [18, 1], [4, 7], [19, 8]] as const
const FLECKS = [[10, 3], [14, 2], [12, 6], [9, 7], [15, 5]] as const
const FOOT = ['.FF.', 'FoFo']

export type Eyes = 'open' | 'shut' | 'happy' | 'half' | 'peek'
const EYE: Readonly<Record<Exclude<Eyes, 'peek'>, readonly string[]>> = {
  open: ['.ee.', 'eeee', 'eeee', '.ee.'],
  shut: ['....', '....', 'e..e', '.ee.'],
  happy: ['....', '.ee.', 'e..e', '....'],
  half: ['....', '....', 'eeee', '.ee.'],
}

export type Owl = {
  eyes?: Eyes
  /** Where its eyes go, a pixel or two off straight ahead. */
  ex?: number
  ey?: number
  /** How far its face is turned, in pixels, and past 6 it shows the back of its head. */
  turn?: number
  /** How much of it breathes out: its head comes down by this much. */
  give?: number
  /** Without its feet, such as when it sits behind something. */
  isFootless?: boolean
  /** Which foot is off the ground: the left or the right one. */
  lift?: 0 | 1
}

const coarseShape = both(['...ooo', '..oTtt', '.oTfff', '.offff', 'oTffff', 'oTffff', '.offfb', '..offf', '.oTtcc', 'oTtccc', 'oTtccc', 'oTttcc', '.oTTcc', '...F..'])
/** The plain one for a terminal. Its eyes are each one piece, two wide and four high, so that they are never lost. */
// Its eyes stay put here: a dot to either side and one of them would be on the edge of its face.
const coarseOwl = (x: number, top: number, { eyes = 'open', turn = 0 }: Owl): void => {
  if (Math.abs(turn) > 6) return sprite(x, top, coarseShape.map(row => row.replace(/[fbc]/g, 't')), BARN, 2)
  sprite(x, top, coarseShape, BARN, 2)
  ;[6, 16].forEach((q, i) => {
    if (eyes === 'open' || (eyes === 'peek' && i === 1)) return r(x + q, top + 8, 2, 4, INK)
    r(x + q - 1, top + 10, 4, eyes === 'happy' ? 2 : 1, INK)
  })
}

/** The barn owl, `x` its left side and `top` the top of its head. It is 28 high. */
export const barnOwl = (x: number, top: number, how: Owl = {}): void => {
  if (paint.isCoarse) return coarseOwl(x, top, how)
  const { eyes = 'open', ex = 0, ey = 0, turn = 0, give = 0, isFootless = false, lift } = how
  const body = top + 14
  if (!isFootless) [7, 13].forEach((q, i) => sprite(x + q, top + 26 - (lift === i ? 2 : 0), FOOT, BARN))
  sprite(x, body + Math.floor(give / 2), BODY.slice(0, 11 - Math.floor(give / 2)), BARN)
  PEARLS.forEach(([q, p]) => r(x + q, body + p, 1, 1, BARN.p))
  FLECKS.forEach(([q, p]) => r(x + q, body + p + 1, 1, 1, BARN.k))
  const head = top + give
  sprite(x, head, SHELL, BARN)
  const by = Math.round(turn)
  if (Math.abs(by) > 6) return sprite(x + 4, head + 4, SPECKLES, BARN)
  ;[[5, 2], [18, 2], [3, 8], [20, 6]].forEach(([q = 0, p = 0]) => r(x + q, head + p, 1, 1, BARN.g))
  within(x + 2, head, x + 22, head + 16, () => {
    sprite(x + by, head + 3, FACE, BARN)
    const [lx, ly] = [by + Math.max(-1, Math.min(1, Math.round(ex / 2))), Math.max(-1, Math.min(1, Math.round(ey / 2)))]
    ;[5, 15].forEach((q, i) => {
      const its = eyes === 'peek' ? (i === 1 ? 'open' : 'shut') : eyes
      sprite(x + q + lx, head + 7 + ly, EYE[its], { e: INK })
      if (its === 'open') r(x + q + 1 + lx, head + 8 + ly, 1, 1, EYE_GLINT)
    })
    sprite(x + 11 + by, head + 10, BEAK, BARN)
  })
}

// ---- Wings ----

/** A wing held out from the left shoulder, up and away. */
export const WING_UP = [
  'o.o.......',
  'ToTo......',
  'oTtTo.....',
  '.oTltTo...',
  '..oTtltTo.',
  '...oTtttTo',
  '....oTttTT',
  '.....ooTTT',
]
/** Its right one brought across so that the tips are under its chin, from the tips to the shoulder. */
export const WING_CHIN = [
  '.ooo........',
  'ottto.......',
  'ottloo......',
  'ottltto.....',
  '.ottlttoo...',
  '..ootttTTo..',
  '....ooTTttTo',
  '......ooTTTo',
  '........oTTo',
]
/** The end of a wing on the keys: the feathers it types with. From the left side. */
export const TIP = ['oTTo..', 'TtlTT.', 'TtttTT', 'o.o.oo']

// ---- The smaller ones ----

type Kind = {
  inks: Inks
  /** The left half, 7 wide. It ends above the feet. */
  shape: readonly string[]
  /** Where its eyes are from its top, how far in from each side, and their color around the pupil. */
  eye: readonly [row: number, inset: number]
  iris: string
  /** How long its legs are. */
  legs: number
  /** What a terminal knows it by. */
  coat: readonly [dark: string, light: string]
}
const KINDS: Readonly<Record<Species, Kind>> = {
  snowy: {
    inks: { o: '#9aa0a8', W: '#f7f7f3', S: '#d6d9de', d: '#6a6360', b: '#4a4440' },
    shape: ['....ooo', '..ooWWW', '.oWWWWW', '.oWWWWW', '.oWWWWW', 'oSWWWWb', 'oSWWWWW', 'oSdWWWW', 'oSSWdWW', 'oSdWWWd', '.oSWdWW', '.oSWWWW', '..ooWWW'],
    eye: [3, 3],
    iris: '#f4c02c',
    legs: 2,
    coat: ['#9aa0a8', '#f7f7f3'],
  },
  tawny: {
    inks: { o: '#5a3322', R: '#9b5a34', r: '#bb7646', f: '#dcc0a0', c: '#e8d2b0', d: '#6f3f28', b: '#d8b46a' },
    shape: ['....ooo', '..ooRRR', '.oRRrRR', '.oRfffR', 'oRffffR', 'oRffffb', 'oRffffb', 'oRdfffo', 'oRrdocc', 'oRrRcdc', '.oRrccc', '.oRRcdc', '..ooccc'],
    eye: [4, 3],
    iris: '#3a1e18',
    legs: 2,
    coat: ['#5a3322', '#bb7646'],
  },
  burrowing: {
    inks: { o: '#5d4632', M: '#8f6e4b', p: '#efe3c8', f: '#cdb590', c: '#e9dcbf', b: '#d9c27a' },
    shape: ['...oooo', '.ooMMMM', '.oMpMMM', 'oMpppMM', 'oMfffMM', 'oMfffMb', '.oMfffb', '.oMpppp', 'oMpMccc', 'oMMpcMc', '.ooMccc'],
    eye: [4, 3],
    iris: '#f4c02c',
    legs: 4,
    coat: ['#5d4632', '#cdb590'],
  },
  horned: {
    inks: { o: '#4a3324', H: '#86633f', h: '#a9825a', f: '#d68e4c', w: '#f4ead8', c: '#d9c09a', d: '#6a4a30', b: '#3d3330' },
    shape: ['oo.....', 'oHo....', 'oHHoooo', '.oHHHHH', '.oHfffH', 'oHffffH', 'oHffffb', 'oHfffob', 'oHhfwww', 'oHhhcww', 'oHhHcdc', '.oHhdcd', '.oHHccc', '..ooccc'],
    eye: [5, 3],
    iris: '#f6c62a',
    legs: 1,
    coat: ['#4a3324', '#d68e4c'],
  },
  little: {
    inks: { o: '#554636', G: '#8d7860', p: '#ece2cc', f: '#c9b597', c: '#e6d8bc', d: '#7a6650', b: '#d9bb60' },
    shape: ['..ooooo', '.oGpGGG', 'oGGGpGG', 'oGpppGG', 'oGfffpp', 'oGfffGb', '.oGfffb', '.oGpppp', 'oGpGcdc', 'oGGpccc', '.oGGcdc', '..ooccc'],
    eye: [4, 3],
    iris: '#efc53a',
    legs: 2,
    coat: ['#554636', '#c9b597'],
  },
  sawWhet: {
    inks: { o: '#6a3a26', S: '#a8663f', w: '#f6efe0', v: '#c98b60', c: '#efdfc4', b: '#4a3830' },
    shape: ['..ooooo', '.oSSwSw', 'oSSvSwS', 'oSvwwvS', 'oSwwwwv', 'oSwwwwb', 'oSvwwwb', '.oSvvww', '.oSccvc', '.oSSvcv', '..oScvc', '...oocc'],
    eye: [4, 3],
    iris: '#f2a62c',
    legs: 1,
    coat: ['#6a3a26', '#f6efe0'],
  },
}
/** How high one of them is, ears, feet and all. */
export const heightOf = (species: Species): number => KINDS[species].shape.length + KINDS[species].legs

export type Small = {
  eyes?: Eyes
  /** Toward its laptop, or away from it. */
  ex?: number
  give?: number
  /** Which foot is off the ground. */
  stride?: number
}
/** A small owl of one of the species, 14 wide, with `x` its left side and `floor` what it stands on. */
export const smallOwl = (x: number, floor: number, species: Species, { eyes = 'open', ex = 0, give = 0, stride = 0 }: Small = {}): void => {
  const { inks, shape, eye: [row, inset], iris, legs, coat } = KINDS[species]
  const top = floor - shape.length - legs + give
  const leg = species === 'snowy' ? '#e8e4da' : BARN.F
  if (paint.isCoarse) {
    // Twelve wide and a plain head, with the two colors it is known by.
    const [dark, light] = coat
    const high = Math.round(floor - top)
    r(x + 2, top, 10, 2, dark)
    r(x, top + 2, 14, high - 4, dark)
    r(x + 2, top + 2, 10, high - 4, light)
    if (species === 'horned') [0, 12].forEach(q => r(x + q, top - 2, 2, 4, dark))
    ;[3, 9].forEach(q => (eyes === 'shut' || eyes === 'happy' ? r(x + q - 1, top + 5, 4, 1, INK) : r(x + q, top + 4, 2, 4, INK)))
    ;[3, 9].forEach((q, i) => r(x + q, floor - 2, 2, stride === i + 1 ? 1 : 2, leg))
    return
  }
  ;[4, 8].forEach((q, i) => {
    const up = stride === i + 1 ? 1 : 0
    r(x + q + 0.5, floor - legs, 1, legs - up, leg)
    r(x + q, floor - 1 - up, 2, 1, leg)
  })
  const whole = both(shape)
  sprite(x, top, whole.slice(0, whole.length - Math.round(give)), inks)
  const by = Math.max(-1, Math.min(1, Math.round(ex)))
  ;[inset, 14 - inset - 3].forEach(q => {
    const [left, high] = [x + q + by, top + row]
    if (eyes === 'shut' || eyes === 'half') return r(left, high + 1.5, 3, 1, INK)
    if (eyes === 'happy') {
      r(left, high + 2, 1, 1, INK)
      r(left + 1, high + 1, 1, 1, INK)
      return r(left + 2, high + 2, 1, 1, INK)
    }
    r(left, high, 3, 3, iris)
    r(left + 1, high + 1, 2, 2, INK)
  })
}

/** A tiny owlet, 6 wide and 7 high, for an agent of an agent. */
export const owlet = (x: number, top: number, species: Species, isShut: boolean): void => {
  const [dark, light] = KINDS[species].coat
  r(x + 1, top, 4, 1, dark)
  r(x, top + 1, 6, 5, dark)
  r(x + 1, top + 1.5, 4, 3, light)
  if (species === 'horned') [0, 5].forEach(q => r(x + q, top - 0.5, 1, 1.5, dark))
  ;[1, 3.5].forEach(q => r(x + q, top + 2.5, 1.5, isShut ? 0.5 : 1.5, INK))
  r(x + 2.5, top + 4, 1, 1, '#d9a45a')
}
