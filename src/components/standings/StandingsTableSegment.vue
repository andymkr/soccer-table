<script setup lang="ts">
import type { StandingsRow } from '@/domain/standings'

defineProps<{
  caption: string
  regionLabel: string
  rows: readonly StandingsRow[]
  tableId?: string
}>()

const emit = defineEmits<{ info: [row: StandingsRow] }>()
</script>

<template>
  <div
    class="table-scroll"
    role="region"
    :aria-label="regionLabel"
    tabindex="0"
  >
    <table :id="tableId" class="standings-table" aria-label="Season standings">
      <caption class="visually-hidden">
        {{
          caption
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col" class="position-column">
            <abbr title="Position">POS</abbr>
          </th>
          <th scope="col" class="team-column">Team</th>
          <th scope="col"><abbr title="Played">PLD</abbr></th>
          <th scope="col"><abbr title="Won">W</abbr></th>
          <th scope="col"><abbr title="Drawn">D</abbr></th>
          <th scope="col"><abbr title="Lost">L</abbr></th>
          <th scope="col"><abbr title="Scored for">SF</abbr></th>
          <th scope="col"><abbr title="Scored against">SA</abbr></th>
          <th scope="col"><abbr title="Score difference">SD</abbr></th>
          <th scope="col" class="points-column">
            <abbr title="Points">PTS</abbr>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.teamId">
          <td class="position-cell">{{ row.position }}</td>
          <th scope="row" class="team-cell">
            <span class="team-cell-content">
              <span class="team-name" :title="row.teamName">{{
                row.teamName
              }}</span>
              <button
                type="button"
                class="deduction-trigger"
                :aria-label="`Manage point deductions for ${row.teamName}`"
                @click="emit('info', row)"
              ></button>
            </span>
          </th>
          <td>{{ row.played }}</td>
          <td>{{ row.won }}</td>
          <td>{{ row.drawn }}</td>
          <td>{{ row.lost }}</td>
          <td>{{ row.scoredFor }}</td>
          <td>{{ row.scoredAgainst }}</td>
          <td>{{ row.scoreDifference }}</td>
          <td class="points-cell">
            {{ row.points
            }}<small v-if="row.deductedPoints > 0" class="deduction-note"
              >({{ row.matchPoints }}−{{ row.deductedPoints }})</small
            >
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-scroll {
  min-width: 0;
  /* A fitting table should not create a persistent scrollbar track. */
  overflow-x: clip;
  overscroll-behavior-inline: contain;
}

.standings-table {
  width: 40.5rem;
  min-width: 40.5rem;
  border-collapse: collapse;
  table-layout: fixed;
  font-variant-numeric: tabular-nums;
}

.standings-table th,
.standings-table td {
  height: 2.85rem;
  padding: 0.55rem 0.65rem;
  border-bottom: 1px solid var(--color-line);
  text-align: center;
}

.standings-table thead th {
  height: 2.5rem;
  background: var(--color-panel);
  color: var(--color-muted);
  font: 750 0.65rem/1 var(--font-utility);
  letter-spacing: 0.07em;
}

.standings-table abbr {
  text-decoration: none;
}

.standings-table tbody td {
  color: var(--color-soft);
  font: 650 0.8rem/1 var(--font-utility);
}

.standings-table tbody tr:last-child th,
.standings-table tbody tr:last-child td {
  border-bottom: 0;
}

.standings-table tbody tr:hover {
  background: rgb(100 168 220 / 6%);
}

.position-column {
  width: 3.4rem;
}

.team-column {
  width: 9.5rem;
  text-align: left !important;
}

.points-column {
  width: 4.25rem;
  color: var(--color-floodlight) !important;
}

.position-cell {
  color: var(--color-muted) !important;
}

.team-cell {
  color: var(--color-chalk);
  font: 700 0.9rem/1.2 var(--font-headline);
  text-align: left !important;
}

.team-cell-content {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.3rem;
}

.team-name {
  min-width: 0;
  overflow: hidden;
  flex: 1 1 auto;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The shell leaves less than one 40.5rem segment below this width. */
@media (max-width: 44.5625rem) {
  .table-scroll {
    overflow-x: auto;
  }
}

.points-cell {
  color: var(--color-chalk) !important;
  font-weight: 850 !important;
}

.deduction-trigger {
  flex: 0 0 auto;
  width: 1.25rem;
  height: 1.25rem;
  border: 1px solid var(--color-floodlight);
  border-radius: 50%;
  background: transparent;
  color: var(--color-floodlight);
  cursor: pointer;
  font: 800 0.7rem/1 var(--font-utility);
}

.deduction-trigger::before {
  content: 'i';
}

.deduction-note {
  display: block;
  color: var(--color-muted);
  font-size: 0.58rem;
  font-weight: 600;
}
</style>
