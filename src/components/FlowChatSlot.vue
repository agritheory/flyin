<template>
  <div ref="host" class="flyin-flow-chat-host" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { attachFlowIsland, parkFlowIsland } from '../desk/flow-island'

const props = defineProps<{
  path?: string
  asked?: string
}>()

const host = ref<HTMLElement | null>(null)

function showChat() {
  if (!host.value) return
  attachFlowIsland(host.value, { path: props.path, asked: props.asked })
}

onMounted(showChat)
watch(() => [props.path, props.asked] as const, showChat)
onBeforeUnmount(() => {
  parkFlowIsland()
})
</script>
