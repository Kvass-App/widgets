<script setup>
import { ref, watch } from 'vue'
import { Checkbox } from '@kvass/ui'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  items: {
    type: Array,
    default: () => [],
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

const isChecked = (item) => multipleState.value.some((v) => v[item.id])

const onChange = (item, checked) => {
  const others = multipleState.value.filter((v) => !v[item.id])
  multipleState.value = checked
    ? [...others, { [item.id]: true, label: item.label }]
    : others
}
</script>

<template>
  <Checkbox
    v-for="item in items"
    :key="item.id"
    :modelValue="isChecked(item)"
    :label="item.label"
    @update:modelValue="(checked) => onChange(item, checked)"
  />
</template>

<style lang="scss"></style>
