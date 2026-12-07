<script setup>
import { ref, computed, watch } from 'vue'
import { Checkbox } from '@kvass/ui'
import { Translate } from '../../../utils'

const t = (i, options) => Translate(i, 1, options)

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  items: {
    type: Array,
    default: () => [],
  },
  min: {
    type: Number,
  },
  max: {
    type: Number,
  },
})
const emit = defineEmits(['update:modelValue'])

const multipleState = ref([])

watch(
  multipleState,
  (newValue) => {
    emit('update:modelValue', newValue)
  },
  { immediate: true },
)

const hint = computed(() => {
  const { min, max } = props
  if (min && max) {
    return min === max
      ? t('selectExactly', [min])
      : t('selectBetween', [min, max])
  }
  if (min) return t('selectAtLeast', [min])
  if (max) return t('selectUpTo', [max])
})

const isMaxReached = computed(
  () => Boolean(props.max) && multipleState.value.length >= props.max,
)

const isChecked = (item) => multipleState.value.some((v) => v[item.id])

const onChange = (item, checked) => {
  const others = multipleState.value.filter((v) => !v[item.id])
  multipleState.value = checked
    ? [...others, { [item.id]: true, label: item.label }]
    : others
}
</script>

<template>
  <span v-if="hint" class="kvass-form__checklist-hint">{{ hint }}</span>
  <Checkbox
    v-for="item in items"
    :key="item.id"
    :modelValue="isChecked(item)"
    :label="item.label"
    :disabled="isMaxReached && !isChecked(item)"
    @update:modelValue="(checked) => onChange(item, checked)"
  />
</template>

<style lang="scss"></style>
