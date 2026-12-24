import { describe, expect, it } from 'vitest'
import { LAB_CATALOG, VAULT_V30_GROUPS, findVaultV30Upgrade, getLabMaxLevel, resolveLabResearchForSaveKey } from '../../src/data'
import { computePerkPresetSlots } from '../../src/mechanics'
import {
  buildBattleReportStatFields, buildUltimateWeaponSaveRows, listImportableBattleRuns,
  readPerkChoicesFromSaveRoot, readPerkPresetsFromSaveRoot, readUltimateWeaponsFromSaveRoot,
} from '../../src/save'
import { decodeInflatedSave } from '../../src/save-decoder'

describe('v30 source-backed catalogs and compatible export readers', () => {
  it('exposes the released perk lab research caps and their native upgrade prices', () => {
    const presets = LAB_CATALOG.find(lab => lab.slug === 'card_presets')
    expect(presets?.levels.at(-1)).toEqual({ level: 6, duration: '18d 0h 0m', cost: 350000000000000, name: 'Perk Presets' })
    expect(resolveLabResearchForSaveKey('card_presets')?.levelMax).toBe(6)
    const first = LAB_CATALOG.find(lab => lab.slug === 'first_perk_choice')
    const bans = LAB_CATALOG.find(lab => lab.slug === 'ban_perks')
    expect(getLabMaxLevel(first)).toBe(3)
    expect(getLabMaxLevel(bans)).toBe(9)
    expect(first?.levels).toEqual([
      { level: 1, duration: '111:06:00', cost: 1e9 },
      { level: 2, duration: '480:00:00', cost: 1e12 },
      { level: 3, duration: '1920:00:00', cost: 1e15 },
    ])
    expect(bans?.levels.at(-2)).toEqual({ level: 8, duration: '8000:00:00', cost: 1e15 })
    expect(bans?.levels.at(-1)).toEqual({ level: 9, duration: '16012:00:00', cost: 1e16 })
    expect(resolveLabResearchForSaveKey('primary_module_bonus_generator'))
      .toMatchObject({ index: 255, levelMax: 30, tierUnlock: 23, milestoneUnlock: 15, baseCoinCost: 1e20, baseTime: 1440000 })
  })

  it('reads Vault identities, native requirements and the effect on perk preset slots', () => {
    expect(VAULT_V30_GROUPS).toHaveLength(15)
    expect(VAULT_V30_GROUPS.reduce((count, group) => count + group.upgrades.length, 0)).toBe(120)
    expect(findVaultV30Upgrade(490)?.levels.map(row => row.benefit)).toEqual([20, 40, 60, 80, 100])
    expect(findVaultV30Upgrade(1320)).toMatchObject({ name: 'Elite Balance Toggle', requirements: [{ type: 10, value: 11 }], levels: [{ level: 1, benefit: 1, keyCost: 20 }] })
    for (const group of VAULT_V30_GROUPS.filter(group => group.family === 'enemy')) {
      expect(group.requirements).toEqual([{ type: 30, value: 6 }])
    }
    expect(computePerkPresetSlots(5, true)).toBe(0)
    expect(computePerkPresetSlots(6, false)).toBe(2)
    expect(computePerkPresetSlots(6, true)).toBe(5)
  })

  it('leaves nine-slot exports intact and reads the Dome as the tenth slot', () => {
    const before = readUltimateWeaponsFromSaveRoot({
      ultimateWeaponUnlocked: Array(9).fill(true),
      ultimateWeaponLevel: Array(27).fill(0),
    })
    expect(before?.slots).toHaveLength(9)
    expect(before?.warnings).toEqual([])
    expect(before && buildUltimateWeaponSaveRows(before).at(-1)?.name).toBe('Spotlight')
    const current = readUltimateWeaponsFromSaveRoot({
      ultimateWeaponUnlocked: Array(10).fill(true),
      ultimateWeaponLevel: [...Array(27).fill(0), 35, 19, 25],
      ultimateWeaponPlusLevel: [...Array(9).fill(0), 10],
      ultimateWeaponPlusUnlocked: Array(10).fill(true),
    })
    expect(current?.warnings).toEqual([])
    expect(current && buildUltimateWeaponSaveRows(current).at(-1)).toMatchObject({
      slotIndex: 9, name: 'The Dome', advancedUnlocked: true,
      stats: [
        { name: 'Block', displayValue: '80%' },
        { name: 'Amplification', displayValue: '20%' },
        { name: 'Cooldown', displayValue: '50s' },
        { name: 'Preservation', displayValue: '11', level: 10 },
      ],
    })
  })

  it('normalizes annotated v30 export properties and preserves old readers', () => {
    // Fixture keys come from native annotations and type members. The game-created export was unavailable.
    const decode = (value: Record<string, unknown>) => decodeInflatedSave(new TextEncoder().encode(JSON.stringify(value)))
    const current = decode({
      ResearchLevel: [0],
      FirstPerkIndex: 10,
      FirstPerkIndices: [10, -1, 3],
      CurrentPerkPreset: 1,
      PerkPresets: [null, { PresetName: 'Farm', FirstPerkIndices: [10, 3], BannedPerkIndices: [42, -1, 41], AutoPickOrder: [29, 3] }],
      TotalDamageBySmiteThisRound: 271,
      BattleHistory: [{ Tier: 10, Wave: 3200, SmiteDamage: 17.5, TheDomeBlocked: 2000, DestroyedByOther: 32 }],
    })
    expect(readPerkPresetsFromSaveRoot(current)).toEqual({
      firstPerkIndices: [10, 3], currentPreset: 1,
      presets: [null, { name: 'Farm', firstPerkIndices: [10, 3], bannedIndices: [41, 42], autoPickOrder: [29, 3] }],
    })
    expect(readPerkChoicesFromSaveRoot(current)?.firstPerkIndex).toBe(10)
    expect(current.totalDamageBySmiteThisRound).toBe(271)
    const [round] = listImportableBattleRuns(current)
    expect(buildBattleReportStatFields(round)).toMatchObject({ smiteDamage: '17.5', theDomeBlocked: '2K', destroyedByOther: '32' })
    const legacy = decode({ ResearchLevel: [0], FirstPerkIndex: 10, BattleHistory: [{ Tier: 10, Wave: 200, DestroyedByOther: 6 }] })
    expect(readPerkPresetsFromSaveRoot(legacy)).toBeNull()
    expect(readPerkChoicesFromSaveRoot(legacy)?.firstPerkIndex).toBe(10)
    expect(buildBattleReportStatFields(listImportableBattleRuns(legacy)[0]).destroyedByOther).toBe('6')
  })
})
