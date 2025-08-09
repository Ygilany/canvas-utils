import 'dotenv/config'
import { post } from '../canvas-functions/internals/canvas-http'

type QuizCreateOptions = {
  title: string
  description?: string
  quiz_type?: 'practice_quiz' | 'assignment' | 'graded_survey' | 'survey'
  assignment_group_id?: number
  time_limit?: number | null
  shuffle_answers?: boolean
  hide_results?: 'always' | 'until_after_last_attempt' | null
  show_correct_answers?: boolean
  show_correct_answers_last_attempt?: boolean
  show_correct_answers_at?: string | null
  hide_correct_answers_at?: string | null
  allowed_attempts?: number
  scoring_policy?: 'keep_highest' | 'keep_latest'
  one_question_at_a_time?: boolean
  cant_go_back?: boolean
  access_code?: string | null
  ip_filter?: string | null
  due_at?: string | null
  lock_at?: string | null
  unlock_at?: string | null
  published?: boolean
  one_time_results?: boolean
  only_visible_to_overrides?: boolean
}

type MultipleChoiceAnswerInput = {
  text?: string
  html?: string
  correct: boolean
  comments?: string
}

type MultipleChoiceQuestionInput = {
  type: 'multiple_choice'
  name?: string
  text: string
  points_possible?: number
  answers: MultipleChoiceAnswerInput[]
}

type MultipleAnswersQuestionInput = {
  type: 'multiple_answers_question'
  name?: string
  text: string
  points_possible?: number
  answers: MultipleChoiceAnswerInput[]
}

type QuestionInput =
  | MultipleChoiceQuestionInput
  | MultipleAnswersQuestionInput

type CreateQuizScriptInput = {
  courseId: string
  quiz: QuizCreateOptions
  questions: QuestionInput[]
}

async function createQuiz(courseId: string, options: QuizCreateOptions) {
  const body = { quiz: options }
  const response = await post(`/courses/${courseId}/quizzes`, body)
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Failed to create quiz: ${response.status} ${response.statusText} - ${errorText}`)
  }
  return response.json() as Promise<{ id: number } & Record<string, unknown>>
}

function buildCanvasQuestionPayload(question: QuestionInput) {
  switch (question.type) {
    case 'multiple_choice': {
      const answers = question.answers.map((answer) => {
        const html = answer.html ?? (answer.text && /<[^>]+>/.test(answer.text) ? answer.text : undefined)
        const text = html ? undefined : answer.text
        return {
          text,
          html,
          // Also provide legacy-style keys some Canvas instances expect
          answer_text: text,
          answer_html: html,
          weight: answer.correct ? 100 : 0,
          comments: answer.comments ?? undefined,
        }
      })

      return {
        question: {
          question_type: 'multiple_choice_question',
          question_name: question.name ?? undefined,
          question_text: question.text,
          points_possible: question.points_possible ?? 1,
          answers,
        },
      }
    }
    case 'multiple_answers_question': {
      const answers = question.answers.map((answer) => ({
        text: answer.text,
        // For multiple answers questions, Canvas uses weights that sum to 100 across correct answers.
        // We'll distribute 100 equally among correct answers and 0 to incorrect.
      }))

      // For multiple_answers_question, Canvas expects each correct answer to have weight=100 (not split)
      const weightedAnswers = question.answers.map((answer) => {
        const html = answer.html ?? (answer.text && /<[^>]+>/.test(answer.text) ? answer.text : undefined)
        const text = html ? undefined : answer.text
        return {
          text,
          html,
          answer_text: text,
          answer_html: html,
          weight: answer.correct ? 100 : 0,
          comments: answer.comments ?? undefined,
        }
      })

      return {
        question: {
          question_type: 'multiple_answers_question',
          question_name: question.name ?? undefined,
          question_text: question.text,
          points_possible: question.points_possible ?? 1,
          answers: weightedAnswers,
        },
      }
    }
    default:
      throw new Error(`Unsupported question type: ${(question as any)?.type}`)
  }
}

async function createQuestion(courseId: string, quizId: number, question: QuestionInput) {
  const body = buildCanvasQuestionPayload(question)
  const response = await post(`/courses/${courseId}/quizzes/${quizId}/questions`, body)
  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(
      `Failed to create question for quiz ${quizId}: ${response.status} ${response.statusText} - ${errorText}`,
    )
  }
  return response.json()
}

function parseArgs(argv: string[]): { courseId?: string; filePath?: string } {
  const parsed: { courseId?: string; filePath?: string } = {}
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i]
    if ((arg === '--course' || arg === '-c') && argv[i + 1]) {
      parsed.courseId = argv[++i]
    } else if ((arg === '--file' || arg === '-f') && argv[i + 1]) {
      parsed.filePath = argv[++i]
    }
  }
  return parsed
}

async function readJson(filePath: string) {
  const fs = await import('fs/promises')
  const raw = await fs.readFile(filePath, 'utf8')
  return JSON.parse(raw)
}

async function main() {
  const { courseId, filePath } = parseArgs(process.argv)

  if (!courseId) throw new Error('Missing required --course <courseId> argument')
  if (!filePath) throw new Error('Missing required --file <path-to-json> argument')

  const input = (await readJson(filePath)) as CreateQuizScriptInput
  input.courseId = courseId
  input.quiz.lock_at = input.quiz.due_at

  if (!input.quiz?.title) throw new Error('Input JSON must include quiz.title')
  if (!Array.isArray(input.questions)) throw new Error('Input JSON must include questions[]')

  const createdQuiz = await createQuiz(input.courseId, input.quiz)
  const quizId = createdQuiz.id
  console.log(`Created quiz ${quizId}`)

  for (const [idx, question] of input.questions.entries()) {
    const created = await createQuestion(input.courseId, quizId, question)
    console.log(`Created question ${idx + 1}: id=${created.id}`)
  }

  console.log('All done')
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})


