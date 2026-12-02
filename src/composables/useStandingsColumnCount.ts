import {
  computed,
  onMounted,
  onUnmounted,
  shallowRef,
  toValue,
  type MaybeRefOrGetter,
} from 'vue'

import { getResponsiveStandingsSegmentCount } from '@/components/standings/standingsSegments'

export function useStandingsColumnCount(teamCount: MaybeRefOrGetter<number>) {
  const viewportWidth = shallowRef(
    typeof window === 'undefined' ? 0 : window.innerWidth,
  )

  const updateViewportWidth = () => {
    viewportWidth.value = window.innerWidth
  }

  onMounted(() => {
    updateViewportWidth()
    window.addEventListener('resize', updateViewportWidth)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', updateViewportWidth)
  })

  const columnCount = computed(() =>
    getResponsiveStandingsSegmentCount(toValue(teamCount), viewportWidth.value),
  )

  return { columnCount }
}
