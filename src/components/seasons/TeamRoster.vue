<script setup lang="ts">
import Button from 'primevue/button'

import type { Team } from '@/domain/models'

defineProps<{
  teams: Team[]
}>()

defineEmits<{
  rename: [team: Team]
}>()
</script>

<template>
  <section class="team-roster" aria-labelledby="team-roster-title">
    <div class="roster-heading">
      <div>
        <p class="eyebrow">Roster identity</p>
        <h2 id="team-roster-title">Teams</h2>
      </div>
      <span>Names can change without rebuilding the schedule.</span>
    </div>

    <ul class="team-list">
      <li v-for="team in teams" :key="team.id" class="team-row">
        <span>{{ team.name }}</span>
        <Button
          :label="`Rename ${team.name}`"
          icon="pi pi-pencil"
          severity="secondary"
          outlined
          size="small"
          @click="$emit('rename', team)"
        />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.team-roster {
  margin-top: 1.5rem;
  padding: clamp(1.1rem, 3vw, 1.7rem);
  border: 1px solid var(--color-line);
  border-radius: 0.9rem;
  background: var(--color-panel);
}

.roster-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid var(--color-line);
}

.eyebrow {
  margin: 0;
  color: var(--color-muted);
  font: 600 0.7rem/1.4 var(--font-utility);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.roster-heading h2 {
  margin: 0.35rem 0 0;
  font-family: var(--font-headline);
  font-size: 1.7rem;
}

.roster-heading > span {
  color: var(--color-muted);
  font-size: 0.78rem;
}

.team-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 0.55rem;
  margin: 0;
  padding: 1rem 0 0;
  list-style: none;
}

.team-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-width: 0;
  padding: 0.7rem 0.8rem;
  border: 1px solid var(--color-line);
  background: var(--color-panel-deep);
}

.team-row > span {
  overflow: hidden;
  color: var(--color-chalk);
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 560px) {
  .roster-heading {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
