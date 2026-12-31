import { describe, expect, it } from 'vitest'
import { readCardsFromSaveRoot } from '../../src/save/cards/read'
import { readToolExportJson } from '../../src/save'

describe('official flat card preset matrices', () => {
  const names = ['Preset A', 'Farm', 'Empty']
  const slots = [[0, 1, 2], [3, 4, 0], [4, 5, 6]]
  const flags = [[true, false, true], [true, true, true], [false, false, false]]
  const fixture = { presetName: names, slotsUnlocked: 2, currentPreset: 1, cardLevel: [1, 1, 1, 1, 1, 1, 1] }
  const slotsFor = (root: Record<string, unknown>) => readCardsFromSaveRoot(root)!.presetSlots.map(({presetIndex,slotIndex,cardIndex}) => ({presetIndex,slotIndex,cardIndex}))
  it('matches nested format in row-major order despite paid slot count being smaller than row stride', () => {
    const nested = slotsFor({...fixture,slotPresetCardInt:slots,slotPresetCardAssignedBool:flags})
    const flat = slotsFor({...fixture,slotPresetCardInt:slots.flat(),slotPresetCardAssignedBool:flags.flat()})
    expect(flat).toEqual(nested)
    expect(flat.filter(row => row.presetIndex === 1).map(row => row.cardIndex)).toEqual([3,4,0])
    expect(flat.filter(row => row.presetIndex === 2).map(row => row.cardIndex)).toEqual([null,null,null])
  })
  it('keeps assigned index zero and ignores unassigned padded integers', () => {
    expect(slotsFor({...fixture,slotPresetCardInt:slots.flat(),slotPresetCardAssignedBool:flags.flat()})[0]?.cardIndex).toBe(0)
    expect(slotsFor({...fixture,slotPresetCardInt:slots.flat(),slotPresetCardAssignedBool:flags.flat()})[1]?.cardIndex).toBeNull()
  })
  it('does not invent rows for missing names, mismatched dimensions or missing/invalid assignment flags', () => {
    for (const changed of [
      {presetName:[]}, {presetName:['A','B']}, {slotPresetCardAssignedBool:flags.flat().slice(1)},
      {slotPresetCardAssignedBool:undefined}, {slotPresetCardAssignedBool:[1,...flags.flat().slice(1)]},
      {slotPresetCardInt:[-1,...slots.flat().slice(1)]},
    ]) {
      const result = readCardsFromSaveRoot({...fixture,slotPresetCardInt:slots.flat(),slotPresetCardAssignedBool:flags.flat(),...changed})!
      expect(result.presetSlots).toEqual([])
      expect(result.warnings.some(warning => warning.includes('inconsistent dimensions'))).toBe(true)
    }
  })
  it('supports official PascalCase flat export without synthetic row-normalization by consumers', () => {
    const root=readToolExportJson(Buffer.from(JSON.stringify({VersionNumber:1330,ResearchLevel:[0],PresetName:names,SlotsUnlocked:2,CurrentPreset:1,CardLevel:fixture.cardLevel,
      SlotPresetCardInt:slots.flat(),SlotPresetCardAssignedBool:flags.flat()})))
    expect(root).not.toBeNull()
    expect(readCardsFromSaveRoot(root)!.presetSlots.filter(row=>row.presetIndex===1).map(row=>row.cardIndex)).toEqual([3,4,0])
  })
})
