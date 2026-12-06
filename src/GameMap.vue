<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as L from 'leaflet'
import type { Coordinates } from './game'

const props = defineProps<{
  visible: boolean
  guess: Coordinates | null
  answer: Coordinates | null
}>()
const emit = defineEmits<{ select: [point: Coordinates] }>()
const element = ref<HTMLDivElement>()
const failed = ref(false)
const ready = ref(false)
let map: L.Map | undefined
let tiles: L.TileLayer | undefined
let guessMarker: L.Marker | undefined
let answerMarker: L.Marker | undefined
let line: L.Polyline | undefined
let observer: ResizeObserver | undefined
let retry = 0

const initialBounds: L.LatLngBoundsExpression = [[34.7, 137.4], [38.6, 141.1]]
const tileUrl = 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png'
const pin = (kind: string, label: string) => L.divIcon({
  className: `map-pin map-pin--${kind}`,
  html: `<span aria-hidden="true">${label}</span>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
})

function loadTiles() {
  if (!map) return
  tiles?.off().remove()
  failed.value = false
  tiles = L.tileLayer(retry ? `${tileUrl}?retry=${retry}` : tileUrl, {
    attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院</a>',
    maxZoom: 18,
    noWrap: true,
  })
  tiles.on('tileerror', () => { failed.value = true })
  tiles.addTo(map)
}

function retryTiles() {
  retry += 1
  loadTiles()
}

function selectCenter() {
  if (map && !props.answer) emit('select', map.getCenter())
}

function drawMarkers() {
  if (!map) return
  guessMarker?.remove()
  answerMarker?.remove()
  line?.remove()

  if (props.guess) {
    guessMarker = L.marker(props.guess, {
      icon: pin('guess', '予'), title: 'あなたの予想', keyboard: false, interactive: false,
    }).addTo(map)
  }
  if (props.answer && props.guess) {
    answerMarker = L.marker(props.answer, {
      icon: pin('answer', '正'), title: '実際の撮影地', keyboard: false, interactive: false,
    }).addTo(map)
    line = L.polyline([props.guess, props.answer], {
      color: '#2a403b', weight: 3, dashArray: '6 7', interactive: false,
    }).addTo(map)
  }
}

function showAnswer() {
  if (map && props.answer && props.guess) {
    map.fitBounds(L.latLngBounds(props.guess, props.answer), { padding: [36, 36], maxZoom: 15 })
  }
}

function showMap() {
  if (!props.visible || !element.value) return
  if (map) {
    map.invalidateSize({ pan: false })
    return
  }
  map = L.map(element.value, {
    minZoom: 5,
    maxZoom: 18,
    maxBounds: [[31.5, 132], [42, 146]],
    maxBoundsViscosity: 0.9,
    scrollWheelZoom: false,
    zoomControl: false,
  }).fitBounds(initialBounds)
  L.control.zoom({ zoomInTitle: '地図を拡大', zoomOutTitle: '地図を縮小' }).addTo(map)
  map.attributionControl.setPrefix(false)
  map.on('click', (event: L.LeafletMouseEvent) => {
    if (!props.answer) emit('select', event.latlng)
  })
  loadTiles()
  drawMarkers()
  showAnswer()
  ready.value = true
}

watch(() => props.visible, async () => {
  await nextTick()
  showMap()
})
watch(() => props.guess, drawMarkers)
watch(() => props.answer, async () => {
  await nextTick()
  drawMarkers()
  showAnswer()
})
onMounted(() => {
  showMap()
  observer = new ResizeObserver(() => {
    if (props.visible) map?.invalidateSize({ pan: false })
  })
  if (element.value) observer.observe(element.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  map?.remove()
})
</script>

<template>
  <div>
    <div class="map-frame">
      <div
        ref="element"
        class="map-canvas"
        role="region"
        aria-label="撮影地点を選ぶ地図"
        :aria-describedby="answer ? undefined : 'map-help'"
      ></div>
      <span v-if="!answer" class="map-crosshair" aria-hidden="true">+</span>
    </div>
    <div v-if="failed" class="tile-warning">
      <span role="status">地図の一部を読み込めませんでした。</span>
      <button type="button" class="button button--quiet" @click="retryTiles">地図を再読み込み</button>
    </div>
    <div v-if="!answer" class="map-tools">
      <p id="map-help">タップで仮ピンを配置。矢印キーで地図を移動できます。</p>
      <button type="button" class="button button--quiet" :disabled="!ready" @click="selectCenter">
        地図の中心に置く
      </button>
    </div>
    <div v-else class="map-legend">
      <span><b class="legend-guess">予</b> あなたの予想</span>
      <span><b class="legend-answer">正</b> 実際の撮影地</span>
    </div>
  </div>
</template>
