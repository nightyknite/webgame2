import { describe, expect, it } from 'vitest'
import {
  advanceGame, distanceKm, newGame, scoreDistance, scoreRecord, startGame, submitGuess, totalScore,
} from '../src/game'

const origin = { lat: 0, lng: 0 }
const east = { lat: 0, lng: 1 }
const first = { id: 'first', location: origin }

describe('distance and scoring', () => {
  it('scores the same point at 1,000 and one degree on the equator at about 111.2 km', () => {
    expect(distanceKm(origin, origin)).toBe(0)
    expect(scoreDistance(distanceKm(origin, origin))).toBe(1000)
    expect(distanceKm(origin, east)).toBeCloseTo(111.2, 1)
  })

  it('applies the formula at the 100 m boundary without rounding the input', () => {
    expect(scoreDistance(0.09999)).toBe(1000)
    expect(scoreDistance(0.1)).toBe(1000)
    expect(scoreDistance(0.10001)).toBe(1000)
    expect(scoreDistance(0.1101)).toBe(999)
    // Rounding these distances to 0.1 km would give the same score.
    expect(scoreDistance(0.149)).toBe(998)
    expect(scoreDistance(0.151)).toBe(997)
  })

  it('increases distance and never increases points as the guess gets further away', () => {
    const distances = [0, 0.0008, 0.001, 0.01, 0.1, 1, 10].map(lng => distanceKm(origin, { lat: 0, lng }))
    for (let index = 1; index < distances.length; index += 1) {
      expect(distances[index]).toBeGreaterThan(distances[index - 1])
      expect(scoreDistance(distances[index])).toBeLessThanOrEqual(scoreDistance(distances[index - 1]))
    }
  })
})

describe('game progression', () => {
  it('deduplicates rounds and awards points once per round through the final question', () => {
    const rounds = [first, first, ...[2, 3, 4, 5].map(lng => ({
      id: String(lng), location: { lat: 0, lng },
    }))]
    let game = startGame(newGame(rounds))
    expect(game.rounds).toHaveLength(5)
    for (const round of game.rounds) {
      expect(advanceGame(game)).toBe(game)
      game = submitGuess(game, round.location)
      expect(game.phase).toBe('answer')
      expect(submitGuess(game, round.location)).toBe(game)
      game = advanceGame(game)
    }
    expect(game.phase).toBe('summary')
    expect(submitGuess(game, origin)).toBe(game)
    expect(totalScore(game.results)).toBe(5000)
    expect(new Set(game.results.map(result => result.questionId)).size).toBe(5)
    const replay = startGame(game)
    expect(replay.phase).toBe('question')
    expect(replay.results).toEqual([])
    expect(replay.rounds).toEqual(game.rounds)
  })

  it('finishes a one-question run and keeps its best when storage is inaccessible', () => {
    const getStorage = () => { throw new Error('denied') }
    const record = scoreRecord(getStorage, 'prototype', 1000)
    const finished = advanceGame(submitGuess(startGame(newGame([first])), origin))
    expect(finished.phase).toBe('summary')
    expect(record.save(finished.results)).toBe(1000)
    expect(record.best).toBe(1000)
  })

  it('persists the latest scores and updates a best only within its question-set version', () => {
    const memory = new Map<string, string>()
    const getStorage = () => ({
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => { memory.set(key, value) },
    })
    const record = scoreRecord(getStorage, 'prototype', 1000)
    const game = startGame(newGame([first]))
    const lower = submitGuess(game, east).results
    const higher = submitGuess(game, origin).results
    expect(record.best).toBeNull()
    expect(record.save(lower)).toBe(lower[0].score)
    expect(record.save(higher)).toBe(1000)
    expect(record.save(lower)).toBe(1000)
    expect(JSON.parse(memory.get('mountain-view:results:prototype') ?? '').last).toEqual(lower)
    expect(scoreRecord(getStorage, 'prototype', 1000).best).toBe(1000)
    expect(scoreRecord(getStorage, 'five-rounds', 5000).best).toBeNull()
  })

  it('ignores corrupt storage and tolerates a failed write', () => {
    const record = scoreRecord(() => ({
      getItem: () => '{',
      setItem: () => { throw new Error('quota') },
    }), 'prototype', 1000)
    expect(record.best).toBeNull()
    const game = submitGuess(startGame(newGame([first])), origin)
    expect(record.save(game.results)).toBe(1000)
  })
})
