<script setup lang="ts">
import { ref, computed, provide } from 'vue'
import {
  getLabel as getLabelFactory,
  format as formatFactory,
  getLanguage,
  Translate,
} from '../../utils/index.js'
import { Button } from '@kvass/ui'
import Slider from './Slider.vue'

export interface Props {
  logo?: string
  equityPercentDefault?: number
  equityPercentMin?: number
  equityPercentMax?: number
  nominelInterestRateDefault?: number
  nominelInterestRateMin?: number
  nominelInterestRateMax?: number
  feeEstablishing?: number
  feeMonthly?: number
  insuranceRate?: number
  purchaseCosts?: number
  repaymentPeriodDefault?: number
  repaymentPeriodMax?: number
  repaymentPeriodMin?: number
  purchasePriceFixed?: boolean
  purchasePrice: number
  jointDebt?: number
  ctaLink?: string
  ctaLabel?: string
  labels?: string | Record<string, string>
  locale?: string
  currency?: string
}

const {
  equityPercentDefault = 0.3,
  equityPercentMin = 0.1,
  equityPercentMax = 0.9,
  nominelInterestRateDefault = 4.5,
  nominelInterestRateMin = 0,
  nominelInterestRateMax = 10,
  feeEstablishing = 0,
  feeMonthly = 0,
  insuranceRate = 0,
  purchaseCosts = 0,
  repaymentPeriodDefault = 25,
  repaymentPeriodMax = 30,
  repaymentPeriodMin = 1,
  purchasePrice,
  jointDebt,
  labels = {},
  locale = getLanguage(),
  currency: currencyProp = 'NOK',
} = defineProps<Props>()

const t = getLabelFactory(labels, {
  purchasePrice: Translate('purchasePrice'),
  equity: Translate('equity'),
  nominalInterestRate: Translate('nominalInterestRate'),
  nominalInterestRateShort: Translate('nominalInterestRateShort'),
  effectiveInterestRateShort: Translate('effectiveInterestRateShort'),
  effectiveInterestRateShortTitle: Translate('effectiveInterestRateShortTitle'),
  repaymentPeriod: Translate('repaymentPeriod'),
  monthlyEstimate: Translate('monthlyEstimate'),
  loanCalculator: Translate('loanCalculator'),
  purchasePriceExclJointDebt: Translate('purchasePriceExclJointDebt'),
})

const translateWithValues = (key, values) => Translate(key, 1, values)

const currency = formatFactory('currency', {
  locale,
  currency: currencyProp,
})

const percent = formatFactory('percent', {
  locale,
  maximumFractionDigits: 2,
})
const years = formatFactory('year', { locale })

const root = ref(null)

provide(
  'metadata',
  computed(() => ({ root, locale, currency: currencyProp })),
)

const purchasePriceInput = ref(purchasePrice)

const equityLimits = computed(() => ({
  min: Math.round(purchasePriceInput.value * equityPercentMin),
  max: Math.round(purchasePriceInput.value * equityPercentMax),
}))

const clampEquity = (value) => {
  const { min, max } = equityLimits.value
  return Math.min(max, Math.max(min, value))
}

const equity = ref(clampEquity(purchasePrice * equityPercentDefault))
const repaymentPeriod = ref(repaymentPeriodDefault)
const nominelInterestRate = ref(nominelInterestRateDefault)

const loanAmount = computed(
  () => purchasePriceInput.value + purchaseCosts - equity.value,
)
const monthlyInsurance = computed(
  () => (loanAmount.value * insuranceRate) / 100 / 12,
)
const monthlyCost = computed(() => {
  const nominalRatePerMonth = nominelInterestRate.value / 12 / 100
  const numberOfPayments = repaymentPeriod.value * 12

  if (!nominalRatePerMonth) {
    return (
      loanAmount.value / numberOfPayments + feeMonthly + monthlyInsurance.value
    )
  }

  // Calculate monthly installment using annuity formula
  return (
    (loanAmount.value *
      nominalRatePerMonth *
      Math.pow(1 + nominalRatePerMonth, numberOfPayments)) /
      (Math.pow(1 + nominalRatePerMonth, numberOfPayments) - 1) +
    feeMonthly +
    monthlyInsurance.value
  )
})
const totalCost = computed(() => {
  const numberOfPayments = repaymentPeriod.value * 12
  return (
    monthlyCost.value * numberOfPayments + feeEstablishing - loanAmount.value
  )
})
const effectiveRate = computed(() => {
  const loan = loanAmount.value - feeEstablishing // Loan principal minus establishment fee
  const totalPeriods = repaymentPeriod.value * 12 // Total months
  const paymentPerMonth = monthlyCost.value // Monthly payment including fees

  // Solve for the monthly interest rate using annuity formula:
  const calculateMonthlyRate = () => {
    const A = paymentPerMonth // Monthly Payment
    const P = loan // Principal (Loan Amount)
    const n = totalPeriods // Number of Payments

    // Iteratively solve for r:
    let low = 0 // Lower bound for interest rate
    let high = 1 // Upper bound for interest rate (100% monthly, an absurd limit)
    let mid
    const tolerance = 0.0000001 // High precision tolerance

    while (high - low > tolerance) {
      mid = (low + high) / 2
      const estimate =
        (P * mid * Math.pow(1 + mid, n)) / (Math.pow(1 + mid, n) - 1)
      if (estimate > A) {
        high = mid
      } else {
        low = mid
      }
    }
    return mid // Solved monthly rate
  }

  const monthlyRate = calculateMonthlyRate() // Calculate monthly rate using binary search
  const effectiveAnnualRate = Math.pow(1 + monthlyRate, 12) - 1 // Convert to annual effective rate
  return effectiveAnnualRate * 100 // Return percentage
})

const loanAmountLabel = computed(() => {
  const amount = currency(loanAmount.value)
  if (jointDebt) {
    return translateWithValues('loanAmountExclJointDebtValue', [amount])
  }
  return translateWithValues('loanAmountValue', [amount])
})

const onPurchasePriceInput = () => {
  equity.value = clampEquity(equity.value)
}
</script>

<template>
  <div class="kvass-loan-calculator" ref="root">
    <img v-if="logo" :src="logo" />
    <div data-part="title">{{ t('loanCalculator') }}</div>

    <Slider
      v-model="purchasePriceInput"
      @update:model-value="onPurchasePriceInput"
      :label="jointDebt ? t('purchasePriceExclJointDebt') : t('purchasePrice')"
      :min="Math.round(purchasePrice / 2)"
      :max="Math.round(purchasePrice * 2)"
      :disabled="purchasePriceFixed"
      format="currency"
    />
    <Slider
      v-model="equity"
      :label="t('equity')"
      :min="equityLimits.min"
      :max="equityLimits.max"
      format="currency"
    />
    <Slider
      :label="t('repaymentPeriod')"
      :min="Math.round(repaymentPeriodMin)"
      :max="Math.round(repaymentPeriodMax)"
      format="year"
      v-model="repaymentPeriod"
    />
    <Slider
      :label="t('nominalInterestRate')"
      :min="nominelInterestRateMin"
      :max="nominelInterestRateMax"
      :step="0.1"
      format="percent"
      v-model="nominelInterestRate"
    />

    <div data-part="costs">
      <div>{{ t('monthlyEstimate') }}</div>
      <div data-part="cost">{{ currency(monthlyCost) }}</div>
      <div>
        {{ percent(effectiveRate) }} {{ t('effectiveInterestRateShort') }} /
        {{ percent(nominelInterestRate) }} {{ t('nominalInterestRateShort') }}
      </div>
      <div>{{ loanAmountLabel }}</div>
      <div v-if="purchaseCosts">
        {{
          translateWithValues('purchaseCostsValue', [currency(purchaseCosts)])
        }}
      </div>
      <div v-if="insuranceRate">
        {{
          translateWithValues('insurancePerMonthValue', [
            currency(monthlyInsurance),
          ])
        }}
      </div>
    </div>

    <div data-part="summary">
      <div>
        {{ t('effectiveInterestRateShortTitle') }}
        {{ percent(effectiveRate) }}, {{ currency(loanAmount) }} /
        {{ years(repaymentPeriod) }}.
      </div>
      <div>
        {{
          translateWithValues('costAndTotalValue', [
            currency(totalCost),
            currency(totalCost + loanAmount),
          ])
        }}
      </div>
    </div>

    <Button
      v-if="ctaLabel && ctaLink"
      :label="ctaLabel"
      is="a"
      :href="ctaLink"
      target="_blank"
      variant="primary"
    />
  </div>
</template>

<style lang="scss">
@import url('@kvass/ui/style.css');

@mixin setVar($name, $default) {
  --k-scoped-loan-#{$name}: var(--k-loan-#{$name}, #{$default});
}
@function useVar($name) {
  @return var(--k-scoped-loan-#{$name});
}
@function contrastVar($name) {
  @return lch(from #{useVar($name)} calc((50 - l) * infinity) 0 0);
}
@function lightenVar($name, $delta) {
  @return color-mix(in srgb, #{useVar($name)}, white $delta);
}
@function darkenVar($name, $delta) {
  @return color-mix(in srgb, #{useVar($name)}, black $delta);
}

.kvass-loan-calculator {
  @include setVar(primary, var(--k-ui-color-primary));
  @include setVar(background-color, white);
  @include setVar(border, useVar(primary));
  @include setVar(padding, var(--k-ui-spacing-xxl));
  @include setVar(gap, var(--k-ui-spacing-lg));
  @include setVar(border-radius, var(--k-ui-rounding));
  @include setVar(logo-width, 150px);
  @include setVar(thumb-size, 20px);
  @include setVar(thumb-border-width, 7px);
  @include setVar(cta-alignment, 'flex-start');
  @include setVar(cta-border-radius, var(--k-loan-border-radius));
  @include setVar(slider-track-background, rgb(0 0 0 / 0.2));
  @include setVar(title-weight, 600);
  @include setVar(title-size, 2rem);
  @include setVar(title-font, inherit);
  @include setVar(result-weight, 600);
  @include setVar(result-size, 2rem);
  @include setVar(result-font, inherit);

  --k-slider-range-background: #{useVar(primary)};
  --k-slider-track-background: #{useVar(slider-track-background)};
  --k-slider-thumb-background: #{useVar(background-color)};
  --k-slider-thumb-border-color: var(--k-slider-range-background);
  --k-slider-thumb-border-width: #{useVar(thumb-border-width)};
  --k-slider-thumb-size: calc(
    #{useVar(thumb-size)} - var(--k-slider-thumb-border-width)
  );

  --k-button-primary-background: #{useVar(primary)};
  --k-button-primary-background-hover: #{darkenVar(primary, 10%)};
  --k-button-primary-background-active: #{darkenVar(primary, 15%)};
  --k-button-primary-text: #{contrastVar(primary)};
  --k-button-border-radius: #{useVar(cta-border-radius)};

  display: flex;
  flex-direction: column;

  background-color: useVar(background-color);
  color: contrastVar(background-color);

  padding: useVar(padding);
  gap: useVar(gap);
  border-radius: useVar(border-radius);

  line-height: 1.42;

  img {
    max-width: useVar('logo-width');
  }

  [data-part='title'] {
    font-family: useVar('title-font');
    font-size: useVar('title-size');
    font-weight: useVar('title-weight');
  }

  &-slider--disabled {
    margin-bottom: calc(useVar(padding) * -0.5);
  }

  .k-button {
    align-self: useVar('cta-alignment');

    &__content {
      text-align: center;
    }
  }

  [data-part='cost'] {
    font-family: useVar('result-font');
    font-size: useVar('result-size');
    font-weight: useVar('result-weight');
  }

  [data-part='summary'] {
    opacity: 0.4;
  }

  [data-part='costs'],
  [data-part='summary'] {
    font-size: 0.8em;
  }
}
</style>
