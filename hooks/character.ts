import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { holds, keeper, oneOf } from './keeper'
import type { Access } from './keeper'
import { speciesForType } from './owlSkin'
import type { Species } from './owlSkin'

/** Who is at the desk, which is picked in the wardrobe: the owl in this fork, unless it is Clawd. */
export type Character = 'clawd' | 'owl'
export const CHARACTERS = [
  ['owl', 'Owl'],
  ['clawd', 'Clawd'],
] as const

const character = atom({ plugin: 'busy-clawd', key: 'character' } as const, null as Character | null)
export const characterFrom: (kept: unknown) => Character = oneOf<Character>(CHARACTERS)
const kept = keeper({ from: characterFrom })
function held($: EngineInterface): Access<Character> {
  return holds($, 'character', () => read($, character), latest => update($, character, latest))
}

export async function keepCharacter($: EngineInterface, who: Character): Promise<void> {
  await kept.keep(held($), characterFrom(who))
}
export async function characterNow($: EngineInterface): Promise<Character> {
  return kept.soFar(held($))
}
export async function lookAtCharacter($: EngineInterface): Promise<void> {
  await kept.lookAgain(held($))
}

/**
 * What kind of agent each of the latest is, by its id, which says which owl it gets. It is the name of the kind and nothing
 * else: not what it was asked to do, nor what it says.
 */
const kinds = atom({ plugin: 'busy-clawd', key: 'kinds' } as const, {} as { readonly [agent: string]: Species })
const REMEMBERED = 40

export async function noteKind($: EngineInterface, agent: string, type: string): Promise<void> {
  await update($, kinds, before => Object.fromEntries([...Object.entries(before).filter(([id]) => id !== agent), [agent, speciesForType(type)] as const].slice(-REMEMBERED)))
}
/** The species of those whose kind was heard, by the number their mini goes by. The others get one by that number. */
export async function speciesNow($: EngineInterface, agents: readonly { id: string; number?: number }[]): Promise<{ [number: number]: Species }> {
  const known = await read($, kinds)

  return Object.fromEntries(
    agents.flatMap(({ id, number }) => {
      const species = known[id]

      return number === undefined || species === undefined ? [] : [[number, species] as const]
    }),
  )
}
