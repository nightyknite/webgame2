export interface Coordinates {
  lat: number
  lng: number
}

export interface RoundResult {
  questionId: string
  guess: Coordinates
  distanceKm: number
  score: number
}

interface Round {
  id: string
  location: Coordinates
}

export interface Game {
  rounds: Round[]
  results: RoundResult[]
  phase: 'start' | 'question' | 'answer' | 'summary'
}

export const MAX_SCORE = 1000
const earthRadiusKm = 6371.0088
const fullScoreKm = 0.1
const radians = (degrees: number) => degrees * Math.PI / 180

export function distanceKm(from: Coordinates, to: Coordinates): number {
  const latitude = radians(to.lat - from.lat)
  const longitude = radians(to.lng - from.lng)
  const haversine = Math.sin(latitude / 2) ** 2
    + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(longitude / 2) ** 2

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(Math.min(1, haversine)))
}

export function scoreDistance(distance: number): number {
  if (distance <= fullScoreKm) return MAX_SCORE
  return Math.round(MAX_SCORE * Math.exp(-(distance - fullScoreKm) / 20))
}

export function newGame(rounds: Round[]): Game {
  const uniqueRounds = [...new Map(rounds.map(round => [round.id, round])).values()]
  return { rounds: uniqueRounds, results: [], phase: 'start' }
}

export function startGame(game: Game): Game {
  return { ...game, results: [], phase: game.rounds.length ? 'question' : 'summary' }
}

export function submitGuess(game: Game, guess: Coordinates): Game {
  if (game.phase !== 'question') return game
  const round = game.rounds[game.results.length]
  const distance = distanceKm(guess, round.location)
  return {
    ...game,
    phase: 'answer',
    results: [...game.results, {
      questionId: round.id,
      guess: { ...guess },
      distanceKm: distance,
      score: scoreDistance(distance),
    }],
  }
}

export function advanceGame(game: Game): Game {
  if (game.phase !== 'answer') return game
  return { ...game, phase: game.results.length === game.rounds.length ? 'summary' : 'question' }
}

export function totalScore(results: RoundResult[]): number {
  return results.reduce((total, result) => total + result.score, 0)
}

type ScoreStorage = Pick<Storage, 'getItem' | 'setItem'>

export function scoreRecord(getStorage: () => ScoreStorage, version: string, maxScore: number) {
  const key = `mountain-view:results:${version}`
  let best: number | null = null
  try {
    const value = getStorage().getItem(key)
    const savedBest: unknown = value === null ? null : JSON.parse(value)?.best
    if (typeof savedBest === 'number' && Number.isInteger(savedBest) && savedBest >= 0 && savedBest <= maxScore) {
      best = savedBest
    }
  } catch {
    // Storage can be unavailable in some browsing modes.
  }

  return {
    get best() { return best },
    save(results: RoundResult[]) {
      const total = totalScore(results)
      best = Math.max(best ?? 0, total)
      try {
        getStorage().setItem(key, JSON.stringify({ best, last: results }))
      } catch {
        // Keep the session best available even if persistence fails.
      }
      return best
    },
  }
}
