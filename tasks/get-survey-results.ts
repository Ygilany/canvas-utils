import 'dotenv/config'
import { get } from '../canvas-functions/internals/canvas-http'

type Args = {
  courseId?: string
  surveyId?: string
}

function parseArgs(argv: string[]): Args {
  const args: Args = {}
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i]
    if ((arg === '--course' || arg === '-c') && argv[i + 1]) {
      args.courseId = argv[++i]
    } else if ((arg === '--id' || arg === '-i') && argv[i + 1]) {
      args.surveyId = argv[++i]
    }
  }
  return args
}

export async function getSurveyQuestions(courseId: string, surveyId: string) {
  const questionsResponse = await get(`/courses/${courseId}/quizzes/${surveyId}/questions`)
  if (!questionsResponse.ok) {
    const text = await questionsResponse.text()
    throw new Error(`Failed to fetch survey questions for ${surveyId}: ${questionsResponse.status} ${questionsResponse.statusText} - ${text}`)
  }
  
  const questions = await questionsResponse.json() as any[]
  return questions
}

export async function getSurveyResponses(courseId: string, surveyId: string) {
  console.log(`Fetching submissions for survey ID: ${surveyId}`)
  
  // First get the submissions list
  const submissionsResponse = await get(`/courses/${courseId}/quizzes/${surveyId}/submissions?include[]=submission&include[]=submission_history&include[]=user`)
  if (!submissionsResponse.ok) {
    if (submissionsResponse.status === 404) {
      console.warn(`Survey ${surveyId} not found or has no submissions`)
      return []
    }
    const text = await submissionsResponse.text()
    throw new Error(`Failed to fetch survey submissions for ${surveyId}: ${submissionsResponse.status} ${submissionsResponse.statusText} - ${text}`)
  }
  
  const response = await submissionsResponse.json() as any
  console.log(`Raw API response for survey ${surveyId}:`, JSON.stringify(response, null, 2))
  
  // Canvas API returns { "quiz_submissions": [...], "submissions": [...] }
  // We need the detailed submissions array that contains submission_history and user info
  const submissions = response.submissions || []
  
  // Check if submissions is an array and has content
  if (!Array.isArray(submissions)) {
    console.log(`No submissions found for survey ${surveyId} (response: ${JSON.stringify(response)})`)
    return []
  }
  
  console.log(`Found ${submissions.length} submissions for survey ${surveyId}`)
  
  return submissions
}

export function groupResponsesByStudent(responses: any[], questions: any[]): Array<{
  student_id: any;
  student_name: string;
  responses: Array<{
    question_id: any;
    question_text: string;
    response: string;
  }>;
}> {
  const studentMap = new Map()
  
  // Create a map of question_id to question_text for quick lookup
  const questionMap = new Map()
  for (const question of questions) {
    // Canvas API might use different field names for question text
    const questionText = question.question_text || 
                        question.question_name || 
                        question.question || 
                        question.name ||
                        'Unknown Question'
    questionMap.set(question.id, questionText)
  }
  
  for (const submission of responses) {
    const studentId = submission.user_id
    const studentName = submission.user?.name || 'Unknown'
    
    // Initialize student entry if not exists
    if (!studentMap.has(studentId)) {
      studentMap.set(studentId, {
        student_id: studentId,
        student_name: studentName,
        responses: []
      })
    }
    
    // Get the submission history to access the submission_data
    if (submission.submission_history && submission.submission_history.length > 0) {
      const latestSubmission = submission.submission_history[0]
      
      if (latestSubmission.submission_data && Array.isArray(latestSubmission.submission_data)) {
        for (const questionData of latestSubmission.submission_data) {
          // Only include text responses (questions with text field that contain HTML content)
          // Filter out multiple choice answers that just have answer_id as text
          if (questionData.text && 
              typeof questionData.text === 'string' && 
              questionData.text.startsWith('<p>') && 
              questionData.text.endsWith('</p>')) {
            
            const studentEntry = studentMap.get(studentId)
            studentEntry.responses.push({
              question_id: questionData.question_id,
              question_text: questionMap.get(questionData.question_id) || 'Unknown Question',
              response: questionData.text
            })
          }
        }
      }
    }
  }
  
  // Convert map to array
  return Array.from(studentMap.values())
}

async function main() {
  const { courseId, surveyId } = parseArgs(process.argv)
  if (!courseId) throw new Error('Missing required --course <courseId>')
  if (!surveyId) throw new Error('Missing required --id <surveyId>')

  // Fetch both questions and responses
  const [questions, responses] = await Promise.all([
    getSurveyQuestions(courseId, surveyId),
    getSurveyResponses(courseId, surveyId)
  ])
  
  console.log(`Found ${questions.length} questions for survey ${surveyId}`)
  console.log('Questions structure:', JSON.stringify(questions.slice(0, 2), null, 2))
  
  // Process the responses to extract survey data with question text
  const surveyResults = groupResponsesByStudent(responses, questions)
  console.log('Survey Results:')
  console.log(JSON.stringify(surveyResults, null, 2))
  
  return surveyResults
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
