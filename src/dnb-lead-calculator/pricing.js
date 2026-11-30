// DNB-fordelspriser (NOK eks. mva). Etablering og boligvelger øker med prosjektstørrelsen.
export const prices = Object.freeze({
  base: 1050,
  onboarding: 12250,
  tiers: [
    { maxUnits: 29, license: 900, establishment: 20000, selector: 5250 },
    { maxUnits: 80, license: 900, establishment: 20000, selector: 10500 },
    { maxUnits: 200, license: 1500, establishment: 40000, selector: 24500 },
    { maxUnits: 400, license: 2500, establishment: 50000, selector: 44500 },
  ],
  // Per påbegynte 200 enheter over største trinn.
  addOn: { units: 200, license: 1000, establishment: 10000, selector: 20000 },
  packages: { dnb: 5900, custom: 12900, self: 0 },
})
export function validUnits(value) {
  return (
    value !== '' && Number.isSafeInteger(Number(value)) && Number(value) > 0
  )
}
export function calculatePrice(units, packageId, rates = prices) {
  if (!validUnits(units)) return null
  const count = Number(units)
  const last = rates.tiers[rates.tiers.length - 1]
  const tier = rates.tiers.find((t) => count <= t.maxUnits) ?? last
  const addOns =
    count > last.maxUnits
      ? Math.ceil((count - last.maxUnits) / rates.addOn.units)
      : 0
  const license = tier.license + addOns * rates.addOn.license
  const establishmentFull =
    tier.establishment + addOns * rates.addOn.establishment
  const selector = tier.selector + addOns * rates.addOn.selector
  return {
    license,
    monthly: license + rates.base,
    establishmentFull,
    establishment: Math.ceil(establishmentFull * 0.5),
    selector,
    setup:
      packageId === 'makr' || !packageId
        ? null
        : packageId === 'self'
          ? 0
          : selector + rates.packages[packageId],
  }
}
