import { describe, expect, it } from 'vitest'
import { build1330KnockbackForceBase, build1330OrbSpeedPreview, build1330OrdinaryMineDamagePreview } from '../../src/mechanics/workshop/native-preview-1330'

describe('Build 1330 Workshop previews', () => {
  it('adds laboratory speed in the ordinary orb engine bank, before Vault and relics', () => {
    expect(build1330OrbSpeedPreview({ workshopLevel: 20, labLevel: 10, moduleDisplaySpeed: 2, vaultFraction: .2, relicFraction: .1 })).toBeCloseTo(8.448,4)
  })
  it('applies the source-backed soft force curve after 5', () => {
    expect(build1330KnockbackForceBase(10)).toBeCloseTo(1.9,4)
    expect(build1330KnockbackForceBase(40)).toBeCloseTo(6.1312,4)
  })
  it('uses absolute damage, ordinary critical cap and supercritical chance, not the display coefficient alone', () => {
    expect(build1330OrdinaryMineDamagePreview({ towerDamage:100, workshopDamageFraction:2, criticalChance:1.3,criticalFactor:3,superCriticalChance:.5,superCriticalFactor:4 })).toBe(2400)
  })
})
