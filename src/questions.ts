import data from './data/questions.json'
import type { Coordinates } from './game'

export interface Question {
  id: string
  image: string
  imageAlt: string
  location: Coordinates
  place: string
  prefecture: string
  mountains: string[]
  explanation: string
  coordinateEvidence: string
  evidenceUrl: string
  view?: { direction?: string; focalLength35mm?: number }
  credit: {
    title: string
    author: string
    originalUrl: string
    recordUrl: string
    license: { name: string; version: string; url: string }
    changes: string
  }
}

export const questionSet: { version: string; questions: Question[] } = data
