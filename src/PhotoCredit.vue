<script setup lang="ts">
import type { Question } from './questions'

defineProps<{ question: Question; showEvidence: boolean }>()
</script>

<template>
  <details class="credit">
    <summary>写真の出典</summary>
    <p>「{{ question.credit.title }}」／ {{ question.credit.author }}</p>
    <p class="credit-links">
      <a :href="question.credit.originalUrl" target="_blank" rel="noopener">原典（Flickr）</a>
      <a :href="question.credit.recordUrl" target="_blank" rel="noopener">Wikimedia Commons</a>
      <a :href="question.credit.license.url" target="_blank" rel="noopener">
        {{ question.credit.license.name }} {{ question.credit.license.version }}
      </a>
    </p>
    <p>加工内容 {{ question.credit.changes }}</p>
    <p v-if="showEvidence">
      撮影座標の根拠 {{ question.coordinateEvidence }}
      <a :href="question.evidenceUrl" target="_blank" rel="noopener">山頂座標の確認資料</a>
    </p>
  </details>
</template>
