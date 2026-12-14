<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import Dialog from 'primevue/dialog'

import type { PointDeduction, Team } from '@/domain/models'
import { freeTextInputAttributes } from '@/components/forms/editableInputAttributes'
import { validateName, validateNonNegativeInteger } from '@/domain/validation'

const props = defineProps<{
  team?: Team
  deductions: PointDeduction[]
  errorMessage?: string | null
  submitting?: boolean
}>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{
  save: [values: { amount: number; explanation: string; id?: string }]
  remove: [deduction: PointDeduction]
}>()
const amount = shallowRef('')
const explanation = shallowRef('')
const editingId = shallowRef<string>()
const localError = shallowRef<string | null>(null)
const errorMessage = computed(
  () => localError.value ?? props.errorMessage ?? null,
)

watch(
  visible,
  (isVisible) => {
    if (!isVisible) return
    amount.value = ''
    explanation.value = ''
    editingId.value = undefined
    localError.value = null
  },
  { immediate: true },
)

function edit(deduction: PointDeduction): void {
  editingId.value = deduction.id
  amount.value = String(deduction.amount)
  explanation.value = deduction.explanation
  localError.value = null
}

function save(): void {
  const amountResult = validateNonNegativeInteger(
    amount.value,
    'Deduction amount',
  )
  const explanationResult = validateName(
    explanation.value,
    'Deduction explanation',
  )
  if (!amountResult.valid) return void (localError.value = amountResult.error)
  if (!explanationResult.valid)
    return void (localError.value = explanationResult.error)
  localError.value = null
  emit('save', {
    amount: amountResult.value,
    explanation: explanationResult.value,
    id: editingId.value,
  })
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    :header="`${team?.name ?? 'Team'} point deductions`"
  >
    <div class="deduction-dialog">
      <p
        v-for="deduction in deductions"
        :key="`summary-${deduction.id}`"
        class="deduction-summary"
      >
        {{ team?.name }} lost {{ deduction.amount }} points for the following
        reason: {{ deduction.explanation }}
      </p>
      <p v-if="deductions.length === 0">
        No administrative deductions recorded.
      </p>
      <ul v-else class="deduction-list">
        <li v-for="deduction in deductions" :key="deduction.id">
          <span
            ><strong>−{{ deduction.amount }} points</strong> —
            {{ deduction.explanation }}</span
          >
          <span
            ><button type="button" @click="edit(deduction)">Edit</button
            ><button type="button" @click="emit('remove', deduction)">
              Remove
            </button></span
          >
        </li>
      </ul>
      <form class="deduction-form" @submit.prevent="save">
        <h3>{{ editingId ? 'Edit deduction' : 'Add deduction' }}</h3>
        <label for="deduction-amount">Points deducted</label>
        <input
          v-bind="freeTextInputAttributes"
          id="deduction-amount"
          v-model="amount"
          inputmode="numeric"
          :disabled="submitting"
        />
        <label for="deduction-explanation">Explanation</label>
        <textarea
          v-bind="freeTextInputAttributes"
          id="deduction-explanation"
          v-model="explanation"
          rows="3"
          :disabled="submitting"
        />
        <p v-if="errorMessage" role="alert" class="form-error">
          {{ errorMessage }}
        </p>
        <button type="submit" :disabled="submitting">
          {{ editingId ? 'Save deduction' : 'Add deduction' }}
        </button>
      </form>
    </div>
  </Dialog>
</template>

<style scoped>
.deduction-dialog {
  display: grid;
  gap: 1rem;
  width: min(34rem, calc(100vw - 4rem));
}
.deduction-list {
  display: grid;
  gap: 0.65rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.deduction-list li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 0.65rem;
  border-bottom: 1px solid var(--color-line);
}
.deduction-list button {
  margin-left: 0.5rem;
  border: 0;
  background: transparent;
  color: var(--color-floodlight);
  cursor: pointer;
  font-weight: 700;
}
.deduction-form {
  display: grid;
  gap: 0.5rem;
}
.deduction-form h3 {
  margin: 0;
}
.deduction-form input,
.deduction-form textarea {
  width: 100%;
  padding: 0.6rem;
  border: 1px solid var(--color-line-strong);
  background: var(--color-panel-deep);
  color: var(--color-chalk);
}
.deduction-form button {
  width: fit-content;
  padding: 0.6rem 0.9rem;
  border: 0;
  background: var(--color-floodlight-strong);
  color: white;
  cursor: pointer;
  font-weight: 700;
}
.form-error {
  margin: 0;
  color: #ff9b9b;
}
</style>
