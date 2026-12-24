import { describe, expect, it } from 'vitest'
import {
  DOME_BASE_STAT_INDICES, DOME_WEAPON_INDEX,
  ULTIMATE_WEAPON_PLUS_UNLOCK_COSTS, ULTIMATE_WEAPON_UNLOCK_COSTS,
  findModuleEffect, findModuleSubstatDefinition, uwStoneChartData,
} from '../../src/data'
import {
  computePerkBenefitUp, computeSmiteDamageFraction, computeTheDome, perkMaxLevel,
  theDomeStacksAfterReset, ultimateWeaponMaxLevel, ultimateWeaponStatValue,
  ultimateWeaponStoneCost, uwPlusUnlockStoneCost,
} from '../../src/mechanics'
import { ULTIMATE_WEAPON_TOTAL_STONE_COST, UW_PLUS_UNLOCK_TOTAL_STONES } from '../../src/knowledge'
import { uwPlusUnlockCostsByOwnedCount, uwPlusUnlockTotal, uwPlusUpgradeSections } from '../../src/charts'
import { findUltimateWeaponCatalogRow, listActivePerkIndices } from '../../src/save'

describe('released Dome upgrade tables', () => {
  it('prices v30 native indexes and exposes the tenth unlock everywhere', () => {
    expect(DOME_WEAPON_INDEX).toBe(9)
    expect(DOME_BASE_STAT_INDICES).toEqual([27, 28, 29])
    expect(findUltimateWeaponCatalogRow(9)).toMatchObject({ name: 'The Dome', plusName: 'Preservation', plusMaxLevel: 10 })
    expect(ULTIMATE_WEAPON_UNLOCK_COSTS).toEqual([5, 50, 150, 300, 800, 1250, 1750, 2400, 3000, 3650])
    expect(ULTIMATE_WEAPON_PLUS_UNLOCK_COSTS).toEqual([500, 625, 750, 975, 1250, 1650, 2200, 2900, 3800, 4800])
    expect(ULTIMATE_WEAPON_TOTAL_STONE_COST).toBe(13355)
    expect(uwPlusUnlockStoneCost(9)).toBe(4800)
    expect(uwPlusUnlockStoneCost(10)).toBeNull()
    expect(uwPlusUnlockCostsByOwnedCount[9]).toBe('4800')
    expect(uwPlusUnlockTotal).toBe('19450')
    expect(UW_PLUS_UNLOCK_TOTAL_STONES).toBe(19450)
  })

  it('prices the last purchasable level and no next level for each ladder', () => {
    const cases = [
      { stat: 'Block', max: 35, initial: 0.25, final: 0.8, finalCost: 350, total: 6300 },
      { stat: 'Amplification', max: 19, initial: 0.01, final: 0.2, finalCost: 570, total: 5700 },
      { stat: 'Cooldown', max: 25, initial: 300, final: 50, finalCost: 650, total: 6950 },
      { stat: 'Preservation', max: 10, initial: 1, final: 11, finalCost: 2500, total: 13750 },
    ]
    for (const { stat, max, initial, final, finalCost, total } of cases) {
      expect(ultimateWeaponMaxLevel('The Dome', stat)).toBe(max)
      expect(ultimateWeaponStatValue('The Dome', stat, 0)).toBe(initial)
      expect(ultimateWeaponStatValue('The Dome', stat, max)).toBe(final)
      expect(ultimateWeaponStoneCost('The Dome', stat, max)).toBe(finalCost)
      expect(ultimateWeaponStoneCost('The Dome', stat, max + 1)).toBeNull()
      const levels = uwStoneChartData.the_dome.stats.find(row => row.name === stat)?.levels ?? []
      expect(levels.reduce((sum, row) => typeof row.cost === 'number' ? sum + row.cost : sum, 0)).toBe(total)
    }
    expect(ultimateWeaponStatValue('The Dome', 'Block', 5)).toBe(0.4)
    expect(ultimateWeaponStatValue('The Dome', 'Block', 15)).toBe(0.6)
    expect(uwPlusUpgradeSections.find(section => section.title === 'Preservation')?.upgrades[0].tiers[10])
      .toEqual({ value: '11', cost: '2500' })
  })
})

describe('released Dome active calculation', () => {
  const base = { blockLevel: 0, amplificationLevel: 0, cooldownLevel: 0, stacks: 0 }

  it('applies live module and perk values and uses the native damage floor', () => {
    const block = findModuleEffect(332)
    const amp = findModuleEffect(334)
    const cd = findModuleEffect(336)
    expect(block).toMatchObject({ category: 'Core', clusterIndex: 75, rarityName: 'Ancestral', benefitValue: 0.05 })
    expect(findModuleEffect(333)).toMatchObject({ clusterIndex: 76, rarityName: 'Mythic', benefitValue: 0.01 })
    expect(amp).toMatchObject({ clusterIndex: 76, rarityName: 'Ancestral', benefitValue: 0.015 })
    expect(findModuleEffect(335)).toMatchObject({ clusterIndex: 77, rarityName: 'Mythic', benefitValue: 5 })
    expect(cd).toMatchObject({ clusterIndex: 77, rarityName: 'Ancestral', benefitValue: 10 })
    expect(findModuleSubstatDefinition('Core', 'The Dome - Block')).toBeTruthy()

    expect(computeTheDome(base)).toEqual({ block: 0.25, amplification: 0.01, cooldownSeconds: 300, damageMultiplier: 0.75 })
    expect(computeTheDome({ ...base, moduleAmplification: amp!.benefitValue, stacks: 2 })?.damageMultiplier)
      .toBeCloseTo(0.713, 3)
    const upgraded = { blockLevel: 35, amplificationLevel: 19, cooldownLevel: 25, stacks: 1 }
    const stats = computeTheDome({
      ...upgraded, moduleBlock: block!.benefitValue, moduleAmplification: amp!.benefitValue,
      moduleCooldownReduction: cd!.benefitValue, cooldownPerkActive: true,
    })
    expect(stats?.block).toBe(0.85)
    expect(stats?.damageMultiplier).toBeCloseTo(0.11775, 8)
    expect(stats?.cooldownSeconds).toBe(32)
    expect(computeTheDome({ ...upgraded, stacks: 100 })?.damageMultiplier).toBe(0.0001)
    expect(computeTheDome({ ...base, blockLevel: 36 })).toBeNull()
    expect(computeTheDome({ ...base, stacks: -1 })).toBeNull()
  })

  it('retains available stacks up to the displayed Preservation level', () => {
    expect(theDomeStacksAfterReset(8, null)).toBe(0)
    expect(theDomeStacksAfterReset(8, 0)).toBe(1)
    expect(theDomeStacksAfterReset(4, 10)).toBe(4)
    expect(theDomeStacksAfterReset(14, 10)).toBe(11)
    expect(theDomeStacksAfterReset(4, 11)).toBeNull()
  })

  it('uses the new perk only at its own index and preserves the source Smite fractions', () => {
    expect(listActivePerkIndices()).toContain(29)
    expect(perkMaxLevel(29)).toBe(1)
    expect(computePerkBenefitUp({ index: 29, quantity: 4, standardPerksBonus: 0.25 })).toBe(0.8)
    expect(perkMaxLevel(30)).toBeNull()
    expect([...Array(12).keys()].map(computeSmiteDamageFraction)).toEqual([
      0.0005, 0.001, 0.0015, 0.002, 0.0025, 0.003, 0.0035, 0.004, 0.0045, 0.005, 0.0055, 0.006,
    ])
  })
})
