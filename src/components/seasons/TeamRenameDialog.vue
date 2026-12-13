<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import { computed, shallowRef, watch } from 'vue'

import { freeTextInputAttributes } from '@/components/forms/editableInputAttributes'
import { validateName } from '@/domain/validation'
import type { Team } from '@/domain/models'

const props = defineProps<{
  team?: Team
  teams: Team[]
  errorMessage?: string | null
  submitting?: boolean
}>()

const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{
  submit: [name: string]
}>()
const name = shallowRef('')
const localError = shallowRef<string | null>(null)
const errorMessage = computed(
  () => localError.value ?? props.errorMessage ?? null,
)

watch(
  visible,
  (isVisible) => {
    if (!isVisible) return
    name.value = props.team?.name ?? ''
    localError.value = null
  },
  { immediate: true },
)

function submit(): void {
  const result = validateName(name.value, 'Team name')
  const duplicate = props.teams.some(
    (team) =>
      team.id !== props.team?.id &&
      team.name.toLocaleLowerCase() ===
        (result.valid ? result.value : '').toLocaleLowerCase(),
  )

  if (!result.valid) {
    localError.value = result.error
    return
  }
  if (duplicate) {
    localError.value = `Team name must be unique within the season: ${result.value}`
    return
  }

  localError.value = null
  emit('submit', result.value)
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    header="Rename team"
    class="team-rename-dialog"
  >
    <form class="name-form" @submit.prevent="submit">
      <label class="field-label" for="team-name">Team name</label>
      <InputText
        v-bind="freeTextInputAttributes"
        id="team-name"
        v-model="name"
        autofocus
        autocomplete="off"
        :disabled="submitting"
        :invalid="Boolean(errorMessage)"
        :aria-describedby="errorMessage ? 'team-name-error' : undefined"
        class="name-input"
      />
      <Message
        v-if="errorMessage"
        id="team-name-error"
        severity="error"
        size="small"
        variant="simple"
      >
        {{ errorMessage }}
      </Message>
      <div class="form-actions">
        <Button
          label="Cancel"
          severity="secondary"
          text
          type="button"
          :disabled="submitting"
          @click="visible = false"
        />
        <Button
          label="Save team name"
          type="submit"
          :loading="submitting"
          :disabled="submitting"
        />
      </div>
    </form>
  </Dialog>
</template>

<style scoped>
.name-form {
  display: grid;
  gap: 0.75rem;
  width: min(28rem, calc(100vw - 4rem));
  padding-top: 0.5rem;
}

.field-label {
  color: var(--color-chalk);
  font-size: 0.86rem;
  font-weight: 700;
}

.name-input {
  width: 100%;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
</style>
