import { describe,expect,it } from 'vitest'
import { decodeModuleSaveEffect } from '../../src/save/modules/decode'
import { getModuleEffectRow } from '../../src/data/modules/effect-resolver'
describe('native module roll display',()=>{
  it('uses the game asset multiplier at every Damage per Meter rarity instead of the stale percent chart',()=>{
    for(const id of [25,26,27,28,29,30]) expect(decodeModuleSaveEffect(id,'Cannon')?.displayValue).toBe('+'+getModuleEffectRow(id)!.benefit+'x')
  })
  it('matches all eight effects in the owner-supplied game reference without account-specific branches',()=>{
    const ids=[30,54,67,39,18,71,6,35],expected=['+0.15x','+12%','+10%','+4','+15x','+7x','+5','+13%']
    expect(ids.map(id=>decodeModuleSaveEffect(id,'Cannon')?.displayValue)).toEqual(expected)
  })
})
