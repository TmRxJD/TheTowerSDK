import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { EFFECTIVE_PATHS_SOURCE } from '../../src/mechanics/effective-paths/credits'
import {
  DOME_AMPLIFICATION_COSTS,
  DOME_AMPLIFICATION_FRACTIONS,
  DOME_BLOCK_COSTS,
  DOME_BLOCK_FRACTIONS,
  DOME_COOLDOWN_COSTS,
  DOME_COOLDOWNS,
  DOME_PRESERVATION_COSTS,
} from '../../src/data/ultimate-weapons/dome.data'
import { uwStoneChartData } from '../../src/data/ultimate-weapons/stones.data'

interface UwReference {
  capture: { version: string; driveVersion: string; sha256: string }
  weapons: Array<{
    name: string
    stats: Array<{
      stat: string
      levels: Array<{ level: number; display: string; value?: number; cost: number }>
    }>
  }>
}

const reference = JSON.parse(
  readFileSync(join(__dirname, '..', '..', 'fixtures', 'data', 'effective-paths-ultimate-weapons.json'), 'utf8'),
) as UwReference

/** Compare the displayed number independently of units and thousands separators. */
function normalizeValue(raw: string | number): string {
  const text = String(raw ?? '').trim().toLowerCase().replace(/,/g, '')
  if (!text) return ''
  const match = text.match(/^[x#]?\s*(-?[\d.]+)\s*(?:[x°]|s|%)?$/)
  return match ? String(Number.parseFloat(match[1])) : text
}

const ourWeapons = Object.values(uwStoneChartData)

describe('ultimate weapons against the Effective Paths reference', () => {
  it('pins the captured revision and matches all ten weapons', () => {
    const { version, driveVersion, sha256 } = EFFECTIVE_PATHS_SOURCE
    expect(reference.capture).toEqual({ version, driveVersion, sha256 })
    expect(reference.weapons).toHaveLength(10)
    expect(reference.weapons.map(weapon => weapon.name).sort()).toEqual(ourWeapons.map(weapon => weapon.name).sort())
  })

  it.each(reference.weapons)('agrees on every $name upgrade value and cost', (weapon) => {
    const ours = ourWeapons.find(entry => entry.name === weapon.name)
    if (!ours) throw new Error(`Missing chart weapon "${weapon.name}"`)
    expect(weapon.stats).toHaveLength(4)
    expect(ours.stats).toHaveLength(weapon.stats.length)
    for (const [index, theirStat] of weapon.stats.entries()) {
      const ourStat = ours.stats[index]
      const expected = theirStat.levels.map(({ level, display, cost }) => ({
        level, value: normalizeValue(display), cost,
      }))
      const actual = ourStat.levels.map(({ level, value, cost }) => ({
        level: Number(level), value: normalizeValue(value), cost: cost === 'Unlock' ? 0 : Number(cost),
      }))
      expect(actual, `${weapon.name} ${theirStat.stat}`).toEqual(expected)
    }
  })

  it('checks all 93 raw Dome entries against the native ladder', () => {
    const dome = reference.weapons.find(weapon => weapon.name === 'The Dome')
    if (!dome) throw new Error('Missing Dome workbook reference')
    expect(dome.stats.map(stat => [stat.stat, stat.levels.length])).toEqual([
      ['Block', 36], ['Amplification', 20], ['Cooldown', 26], ['Preservation', 11],
    ])
    const [block, amplification, cooldown, preservation] = dome.stats
    const levels = { block, amplification, cooldown, preservation }
    const expected = {
      block: { values: DOME_BLOCK_FRACTIONS, costs: DOME_BLOCK_COSTS },
      amplification: { values: DOME_AMPLIFICATION_FRACTIONS, costs: DOME_AMPLIFICATION_COSTS },
      cooldown: { values: DOME_COOLDOWNS, costs: DOME_COOLDOWN_COSTS },
      preservation: { values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], costs: DOME_PRESERVATION_COSTS },
    }
    for (const key of Object.keys(levels) as Array<keyof typeof levels>) {
      expect(levels[key].levels.map(level => level.value), key).toEqual(expected[key].values)
      expect(levels[key].levels.map(level => level.cost), key).toEqual([0, ...expected[key].costs])
    }
  })

  it('keeps Death Wave damage costs on their own progression', () => {
    const damage = ourWeapons.find(weapon => weapon.name === 'Death Wave')?.stats[0]
    const costs = (damage?.levels ?? []).map(level => Number(level.cost))
    const deltas = costs.slice(1).map((cost, index) => cost - costs[index])
    const tail = deltas.slice(-4)
    for (let index = 1; index < tail.length; index += 1) {
      expect(tail[index] - tail[index - 1]).toBe(75)
    }
  })
})
