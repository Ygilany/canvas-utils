import 'dotenv/config'
import { get } from '../canvas-functions/internals/canvas-http'

type Args = {
  courseId?: string
  quizId?: string
  searchTerm?: string
  list?: boolean
  questions?: boolean
}

function parseArgs(argv: string[]): Args {
  const args: Args = {}
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i]
    if ((arg === '--course' || arg === '-c') && argv[i + 1]) {
      args.courseId = argv[++i]
    } else if ((arg === '--id' || arg === '-i') && argv[i + 1]) {
      args.quizId = argv[++i]
    } else if ((arg === '--search' || arg === '-s') && argv[i + 1]) {
      args.searchTerm = argv[++i]
    } else if (arg === '--list' || arg === '-l') {
      args.list = true
    } else if (arg === '--questions' || arg === '-q') {
      args.questions = true
    }
  }
  return args
}

async function getQuiz(courseId: string, quizId: string) {
  const response = await get(`/courses/${courseId}/quizzes/${quizId}`)
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Failed to fetch quiz ${quizId}: ${response.status} ${response.statusText} - ${text}`)
  }
  return response.json()
}

async function listQuizzes(courseId: string, searchTerm?: string) {
  const url = new URL(`/courses/${courseId}/quizzes`, 'http://local')
  url.searchParams.set('per_page', '100')
  if (searchTerm) url.searchParams.set('search_term', searchTerm)

  // strip the origin placeholder
  const pathWithQuery = url.pathname + url.search
  const response = await get(pathWithQuery)
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Failed to list quizzes: ${response.status} ${response.statusText} - ${text}`)
  }
  return response.json()
}

async function getQuizQuestions(courseId: string, quizId: string) {
  const url = new URL(`/courses/${courseId}/quizzes/${quizId}/questions`, 'http://local')
  url.searchParams.set('per_page', '100')
  const response = await get(url.pathname + url.search)
  if (!response.ok) {
    const text = await response.text()
    throw new Error(
      `Failed to fetch questions for quiz ${quizId}: ${response.status} ${response.statusText} - ${text}`,
    )
  }
  return response.json()
}

async function main() {
  const { courseId, quizId, searchTerm, list, questions } = parseArgs(process.argv)
  if (!courseId) throw new Error('Missing required --course <courseId>')

  if (quizId) {
    if (questions) {
      const quizQuestions = await getQuizQuestions(courseId, quizId)
      console.log(JSON.stringify(quizQuestions, null, 2))
      return
    }
    const quiz = await getQuiz(courseId, quizId)
    console.log(JSON.stringify(quiz, null, 2))
    return
  }

  // If no quiz id, list quizzes, optionally filtered by searchTerm
  const quizzes = await listQuizzes(courseId, searchTerm)
  console.log(JSON.stringify(quizzes, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})


