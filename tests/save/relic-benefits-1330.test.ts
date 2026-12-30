import { describe, expect, it } from 'vitest'
import { RELIC_BENEFITS_BUILD_1330 } from '../../src/data/relics'
import { readRelicBonusesFromSaveRoot } from '../../src/save/relics'
import { readNativeThemeCoinMultiplierFromSaveRoot } from '../../src/save/themes'

describe('build 1330 numeric ownership benefits',()=>{
  it('covers the complete positional source without requiring artwork identities',()=>{
    expect(RELIC_BENEFITS_BUILD_1330.map(row=>row[0])).toEqual(Array.from({ length:364 },(_,index)=>index))
    expect(RELIC_BENEFITS_BUILD_1330.filter(row=>row[1]===17)).toHaveLength(26)
  })
  it('distinguishes unclaimed state one, owned state two and true zero',()=>{
    const states=Array<number>(364).fill(0);states[2]=2;states[4]=1
    const result=readRelicBonusesFromSaveRoot({ versionNumber:1330,relicsUnlocked:states })!
    expect(result.ownedCount).toBe(1);expect(result.benefitsByType[0]).toBeCloseTo(.03,7);expect(result.benefitsByType[3]).toBeUndefined();expect(result.coinMultiplier).toBe(1)
    expect(readRelicBonusesFromSaveRoot({ versionNumber:1330,relicsUnlocked:Array(364).fill(0) })?.ownedCount).toBe(0)
  })
  it('applies a source-verified tail coin relic and rejects ambiguous or incomplete states',()=>{
    const entry=RELIC_BENEFITS_BUILD_1330.filter(row=>row[1]===17).at(-1)!,states=Array<number>(364).fill(0);expect(entry[0]).toBeGreaterThan(320);states[entry[0]]=2
    expect(readRelicBonusesFromSaveRoot({ versionNumber:1330,relicsUnlocked:states })?.coinMultiplier).toBe(Math.fround(1+entry[2]))
    for(const bad of [states.slice(0,321),Array(364),Array(364).fill(false),states.map((n,i)=>i===4?3:n)])expect(readRelicBonusesFromSaveRoot({ versionNumber:1330,relicsUnlocked:bad })).toBeUndefined()
    expect(readRelicBonusesFromSaveRoot({ versionNumber:1320,relicsUnlocked:states })).toBeUndefined()
  })
})

function themes(){return{ versionNumber:1330,towerUnlocked:[true,false],backgroundUnlocked:[true,false],menuUnlocked:[true,false],profileBannerUnlocked:[true,false],guardianSkinUnlocked:[true,false,false,false],trackAvailable:Array<boolean>(9).fill(false) }}
it('uses the native theme categories, including guardian slot three and only eligible music',()=>{
  const root=themes();expect(readNativeThemeCoinMultiplierFromSaveRoot(root)).toBe(1)
  root.towerUnlocked[1]=true;root.profileBannerUnlocked[1]=true;root.guardianSkinUnlocked[3]=true;root.trackAvailable[0]=true;root.trackAvailable[4]=true
  expect(readNativeThemeCoinMultiplierFromSaveRoot(root)).toBeCloseTo(1.022,6)
})
it('rejects unknown ownership rather than filling missing theme flags with zero',()=>{
  const root=themes();root.trackAvailable=Array(9);expect(readNativeThemeCoinMultiplierFromSaveRoot(root)).toBeUndefined()
  expect(readNativeThemeCoinMultiplierFromSaveRoot({ ...themes(),guardianSkinUnlocked:[false] })).toBeUndefined()
  expect(readNativeThemeCoinMultiplierFromSaveRoot({ ...themes(),versionNumber:1320 })).toBeUndefined()
})
import { readUnpurchasedVaultV30Ids }from'../../src/save/vault/v29-progress'

it('distinguishes an unpurchased Vault node from absent or malformed dictionary data',()=>{
  const root={ versionNumber:1330,vault:{ UpgradesLevel:{ KeyValuePairs:[{ key:200,value:1 }] } } }
  expect(readUnpurchasedVaultV30Ids(root)).not.toContain(200)
  expect(readUnpurchasedVaultV30Ids(root)).toContain(210)
  expect(readUnpurchasedVaultV30Ids({ versionNumber:1330,vault:{} })).toBeUndefined()
  expect(readUnpurchasedVaultV30Ids({ versionNumber:1330,vault:{ UpgradesLevel:{ KeyValuePairs:[{ key:200,value:false }] } } })).toBeUndefined()
  expect(readUnpurchasedVaultV30Ids({ versionNumber:1330,vault:{ UpgradesLevel:{ KeyValuePairs:[{ key:200,value:1 },{ key:200,value:2 }] } } })).toBeUndefined()
})
