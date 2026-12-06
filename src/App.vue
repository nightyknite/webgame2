<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import GameMap from './GameMap.vue'
import PhotoCredit from './PhotoCredit.vue'
import {
  advanceGame, MAX_SCORE, newGame, scoreRecord, startGame, submitGuess, totalScore,
} from './game'
import type { Coordinates } from './game'
import { questionSet } from './questions'

const { questions, version } = questionSet
const questionsById = new Map(questions.map(question => [question.id, question]))
const game = ref(newGame(questions))
const record = scoreRecord(() => window.localStorage, version, game.value.rounds.length * MAX_SCORE)
const best = ref(record.best)
const guess = ref<Coordinates | null>(null)
const step = ref<'photo' | 'map'>('photo')
const heading = ref<HTMLElement>()
const photoDialog = ref<HTMLDialogElement>()
const photoScroll = ref<HTMLElement>()
const zoom = ref(1)
const roundCount = game.value.rounds.length
const roundNumber = computed(() => game.value.results.length + (game.value.phase === 'answer' ? 0 : 1))
const question = computed(() => questionsById.get(game.value.rounds[roundNumber.value - 1]?.id))
const result = computed(() => game.value.results.at(-1))
const total = computed(() => totalScore(game.value.results))
const showingMap = computed(() => game.value.phase === 'answer' || step.value === 'map')
const number = new Intl.NumberFormat('ja-JP')
const imageUrl = (path: string) => import.meta.env.BASE_URL + path
const formatDistance = (km: number) => km < 1
  ? `${number.format(Math.round(km * 1000))} m`
  : `${km.toFixed(1)} km`

function focusHeading() {
  void nextTick(() => {
    heading.value?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  })
}

function begin() {
  game.value = startGame(game.value)
  guess.value = null
  step.value = 'photo'
  focusHeading()
}

function changeStep(next: 'photo' | 'map') {
  step.value = next
  focusHeading()
}

function selectGuess(point: Coordinates) {
  guess.value = { lat: point.lat, lng: point.lng }
}

function confirmGuess() {
  if (!guess.value || game.value.phase !== 'question') return
  game.value = submitGuess(game.value, guess.value)
  if (game.value.results.length === roundCount) best.value = record.save(game.value.results)
  focusHeading()
}

function advance() {
  game.value = advanceGame(game.value)
  guess.value = null
  step.value = 'photo'
  focusHeading()
}

function openPhoto() {
  zoom.value = 1
  photoDialog.value?.showModal()
  photoScroll.value?.scrollTo(0, 0)
}
</script>

<template>
  <header class="site-header">
    <div class="site-header__inner">
      <div class="brand"><span class="brand-mark" aria-hidden="true">▲</span> 山の視点</div>
      <span class="region">関東・甲信越</span>
    </div>
  </header>

  <main class="shell">
    <section v-if="game.phase === 'start'" class="intro" aria-labelledby="intro-title">
      <div class="intro-copy">
        <p class="eyebrow">{{ roundCount }}問の試遊版</p>
        <h1 id="intro-title" ref="heading" tabindex="-1">この景色、<br>どこから？</h1>
        <p class="intro-description">
          関東・甲信越の山の写真を見て、撮影者が立っていた場所を地図で当てよう。
        </p>
        <button type="button" class="button button--primary" @click="begin">試遊をはじめる <span aria-hidden="true">→</span></button>
        <p v-if="best !== null" class="best">自己ベスト <strong>{{ number.format(best) }} 点</strong></p>
      </div>
      <figure v-if="questions[0]" class="intro-photo">
        <img :src="imageUrl(questions[0].image)" :alt="questions[0].imageAlt" width="1600" height="1067">
        <figcaption><PhotoCredit :question="questions[0]" :show-evidence="false" /></figcaption>
      </figure>
    </section>

    <section v-else-if="question && (game.phase === 'question' || game.phase === 'answer')" :aria-label="`第${roundNumber}問`">
      <div class="round-header">
        <p class="eyebrow">第{{ roundNumber }}問 / {{ roundCount }}問</p>
        <h1 v-if="game.phase === 'question'" ref="heading" tabindex="-1">
          {{ step === 'photo' ? '写真を観察' : '撮影地点を選ぶ' }}
        </h1>
        <h1 v-else ref="heading" tabindex="-1">答え合わせ</h1>
        <nav v-if="game.phase === 'question'" class="steps" aria-label="問題の画面">
          <button type="button" :aria-pressed="step === 'photo'" @click="changeStep('photo')">写真を見る</button>
          <button type="button" :aria-pressed="step === 'map'" @click="changeStep('map')">地図で選ぶ</button>
        </nav>
      </div>

      <div v-show="!showingMap" class="photo-panel">
        <img :src="imageUrl(question.image)" :alt="question.imageAlt" width="1600" height="1067">
        <div class="photo-actions">
          <button type="button" class="button button--quiet" @click="openPhoto">写真を拡大</button>
          <button type="button" class="button button--primary" @click="changeStep('map')">地図を開く <span aria-hidden="true">→</span></button>
        </div>
      </div>

      <div v-if="game.phase === 'answer' && result" class="result-metrics">
        <div><span>撮影地点まで</span><strong>{{ formatDistance(result.distanceKm) }}</strong></div>
        <div><span>得点</span><strong>{{ number.format(result.score) }} <small>点</small></strong></div>
      </div>

      <GameMap
        v-show="showingMap"
        :key="question.id"
        :visible="showingMap"
        :guess="guess"
        :answer="game.phase === 'answer' ? question.location : null"
        @select="selectGuess"
      />

      <div v-if="game.phase === 'question' && showingMap" class="answer-actions">
        <p role="status">{{ guess ? '仮ピンを設置しました。タップで置き直せます。' : '地図に仮ピンを置いてください。' }}</p>
        <button type="button" class="button button--primary" :disabled="!guess" @click="confirmGuess">ここで回答</button>
      </div>

      <div v-if="game.phase === 'answer'" class="explanation">
        <p class="eyebrow">実際の撮影地</p>
        <h2>{{ question.place }}</h2>
        <p class="mountains">写っている山 {{ question.mountains.join('、') }}</p>
        <p>{{ question.explanation }}</p>
      </div>
      <PhotoCredit :question="question" :show-evidence="game.phase === 'answer'" />
      <button v-if="game.phase === 'answer'" type="button" class="button button--primary next-button" @click="advance">
        {{ roundNumber === roundCount ? '合計を見る' : '次の問題へ' }} <span aria-hidden="true">→</span>
      </button>

      <dialog ref="photoDialog" class="photo-dialog" aria-labelledby="photo-dialog-title">
        <div class="photo-dialog__toolbar">
          <h2 id="photo-dialog-title">拡大写真</h2>
          <div class="zoom-buttons">
            <button type="button" class="button button--quiet" :disabled="zoom <= 1" aria-label="写真を縮小" @click="zoom -= 0.5">−</button>
            <span aria-live="polite">{{ zoom * 100 }}%</span>
            <button type="button" class="button button--quiet" :disabled="zoom >= 3" aria-label="写真をさらに拡大" @click="zoom += 0.5">＋</button>
          </div>
          <form method="dialog">
            <button class="button button--quiet" autofocus>閉じる</button>
          </form>
        </div>
        <div ref="photoScroll" class="photo-scroll" tabindex="0" aria-label="写真の表示範囲">
          <img :src="imageUrl(question.image)" :alt="question.imageAlt" :style="{ width: `${zoom * 100}%` }">
        </div>
      </dialog>
    </section>

    <section v-else-if="game.phase === 'summary'" class="summary" aria-labelledby="summary-title">
      <h1 id="summary-title" ref="heading" tabindex="-1">合計得点</h1>
      <p class="total"><strong>{{ number.format(total) }}</strong> / {{ number.format(roundCount * MAX_SCORE) }} 点</p>
      <p class="best">自己ベスト <strong>{{ number.format(best ?? total) }} 点</strong></p>
      <ol class="score-list">
        <li v-for="item in game.results" :key="item.questionId">
          <span>{{ questionsById.get(item.questionId)?.place }}</span>
          <span>{{ formatDistance(item.distanceKm) }} ／ {{ number.format(item.score) }} 点</span>
        </li>
      </ol>
      <button type="button" class="button button--primary" @click="begin">もう一度遊ぶ <span aria-hidden="true">↻</span></button>
    </section>
  </main>
</template>
