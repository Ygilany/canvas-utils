import 'dotenv/config'
import { get } from '../canvas-functions/internals/canvas-http'

type Args = {
  courseId?: string
  surveyId?: string
  list?: boolean
}

function parseArgs(argv: string[]): Args {
  const args: Args = {}
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i]
    if ((arg === '--course' || arg === '-c') && argv[i + 1]) {
      args.courseId = argv[++i]
    } else if ((arg === '--id' || arg === '-i') && argv[i + 1]) {
      args.surveyId = argv[++i]
    } else if (arg === '--list' || arg === '-l') {
      args.list = true
    }
  }
  return args
}

async function getSurvey(courseId: string, surveyId: string) {
  console.log(`Fetching survey details for ID: ${surveyId}`)
  const response = await get(`/courses/${courseId}/quizzes/${surveyId}`)
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`Survey ${surveyId} not found`)
    }
    const text = await response.text()
    throw new Error(`Failed to fetch survey ${surveyId}: ${response.status} ${response.statusText} - ${text}`)
  }
  const data = await response.json()
  console.log(`Found survey: ${data.title}`)
  return data
}

async function getSurveyResponses(courseId: string, surveyId: string) {
  console.log(`Fetching submissions for survey ID: ${surveyId}`)
  
  // First get the submissions list
  const submissionsResponse = await get(`/courses/${courseId}/quizzes/${surveyId}/submissions`)
  if (!submissionsResponse.ok) {
    if (submissionsResponse.status === 404) {
      console.warn(`Survey ${surveyId} not found or has no submissions`)
      return []
    }
    const text = await submissionsResponse.text()
    throw new Error(`Failed to fetch survey submissions for ${surveyId}: ${submissionsResponse.status} ${submissionsResponse.statusText} - ${text}`)
  }
  
  const response = await submissionsResponse.json()
  console.log(`Raw API response for survey ${surveyId}:`, JSON.stringify(response, null, 2))
  
  // Canvas API returns { "quiz_submissions": [...] }
  const submissions = response.quiz_submissions || []
  
  // Check if submissions is an array and has content
  if (!Array.isArray(submissions)) {
    console.log(`No submissions found for survey ${surveyId} (response: ${JSON.stringify(response)})`)
    return []
  }
  
  console.log(`Found ${submissions.length} submissions for survey ${surveyId}`)
  
  // For each submission, get the actual question responses
  const detailedResponses: any[] = []
  for (const submission of submissions) {
          try {
        console.log(`Fetching detailed submission for ${submission.id}`)
        // Try the submission details endpoint first
        const submissionResponse = await get(`/courses/${courseId}/quizzes/${surveyId}/submissions/${submission.id}`)
        
        if (submissionResponse.ok) {
          const submissionData = await submissionResponse.json()
          console.log(`Submission ${submission.id} details:`, JSON.stringify(submissionData, null, 2))
          detailedResponses.push({
            submission_id: submission.id,
            user_id: submission.user_id,
            attempt: submission.attempt,
            score: submission.score,
            submitted_at: submission.submitted_at,
            submission_details: submissionData
          })
        } else {
          const errorText = await submissionResponse.text()
          console.warn(`Failed to fetch submission details for ${submission.id}: ${submissionResponse.status} ${submissionResponse.statusText} - ${errorText}`)
          detailedResponses.push(submission) // Fallback to basic submission data
        }
      } catch (error) {
        console.warn(`Error fetching responses for submission ${submission.id}:`, error)
        detailedResponses.push(submission) // Fallback to basic submission data
      }
  }
  
  return detailedResponses
}

async function listSurveys(courseId: string) {
  const url = new URL(`/courses/${courseId}/quizzes`, 'http://local')
  url.searchParams.set('per_page', '100')
  url.searchParams.set('search_term', 'survey')
  
  // strip the origin placeholder
  const pathWithQuery = url.pathname + url.search
  const response = await get(pathWithQuery)
  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Failed to list surveys: ${response.status} ${response.statusText} - ${text}`)
  }
  const quizzes = await response.json()
  
  // Filter for quizzes that are graded surveys
  const surveys = quizzes.filter((quiz: any) => quiz.quiz_type === 'graded_survey')
  console.log(`Found ${surveys.length} graded surveys out of ${quizzes.length} total quizzes`)
  
  return surveys
}

async function getCourseSurveyResponses(courseId: string) {
  const surveys = await listSurveys(courseId)
  
  if (surveys.length === 0) {
    return { message: 'No surveys found for this course', surveys: [] }
  }
  
  console.log(`Found ${surveys.length} surveys in course ${courseId}`)
  
  // Get responses for all surveys in the course
  const allResponses: any[] = []
  
  for (const survey of surveys) {
    console.log(`Fetching responses for survey: ${survey.title} (ID: ${survey.id})`)
    try {
      const surveyResponses = await getSurveyResponses(courseId, survey.id.toString())
      allResponses.push({
        survey_id: survey.id,
        survey_title: survey.title,
        responses: surveyResponses
      })
    } catch (error) {
      console.warn(`Failed to fetch responses for survey ${survey.id}:`, error)
      allResponses.push({
        survey_id: survey.id,
        survey_title: survey.title,
        responses: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  }
  
  return {
    course_id: courseId,
    surveys: surveys,
    responses: allResponses
  }
}

async function main() {
  const { courseId, surveyId, list } = parseArgs(process.argv)
  if (!courseId) throw new Error('Missing required --course <courseId>')

  if (surveyId) {
    if (list) {
      // Get survey details and responses
      const [survey, responses] = await Promise.all([
        getSurvey(courseId, surveyId),
        getSurveyResponses(courseId, surveyId)
      ])
      console.log(JSON.stringify({ survey, responses }, null, 2))
      return
    }
    // Get just the survey responses
    const responses = await getSurveyResponses(courseId, surveyId)
    console.log(JSON.stringify(responses, null, 2))
    return
  }

  // If no survey id, list surveys and their responses for the course
  const results = await getCourseSurveyResponses(courseId)
  console.log(JSON.stringify(results, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
