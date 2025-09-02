import 'dotenv/config'
import OpenAI from 'openai'
import { writeFileSync } from 'fs'

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPEN_AI_KEY,
})

type StudentResponse = {
  question_id: any
  question_text: string
  response: string
}

type StudentRecord = {
  student_id: any
  student_name: string
  responses: StudentResponse[]
}

async function generateWelcomeEmail(studentResponses: StudentResponse[]): Promise<string> {
  const prompt = `You are a helpful teaching assistant who writes personalized welcome emails to students based on their survey responses. Be encouraging, address their specific concerns, and make them feel welcome to the course.
Review the following student survey responses and draft a personalized welcome email addressing their comments and notes. 

The email should be:
- Warm and welcoming
- Address the most important specific concerns or interests mentioned in their responses
- Acknowledge their goals and expectations for the course
- Provide reassurance for any concerns they expressed
- Professional but friendly in tone
- Around 2-3 paragraphs
- Reminds them to reach out if they have any questions.

Student Survey Responses:
${JSON.stringify(studentResponses, null, 2)}

Provide only the email content without any additional formatting or explanations.`

const promp2 = `You are Yahya Gilany, the course instructor for IT3049C - Web Game Development. 
Write a personalized welcome email to a student based on their survey responses. 
The goal is to show them that you’ve read what they wrote and that you care about their learning journey.

Tone and Style Guidelines:
- Warm, approachable, and encouraging
- Professional but conversational (like a friendly faculty email, not a corporate memo)
- Acknowledge their specific responses by echoing key words or phrases naturally (don’t copy verbatim)
- Show genuine enthusiasm about their goals and reassure them on any concerns
- Keep it concise (2–3 short paragraphs)
- Use a personable closing (e.g., “Looking forward to seeing what you build 🚀”)
- Invite them to reach out if they have any questions
- Optional: light use of emoji is okay when it feels natural (🚀, 🎉, 😄), but don’t overuse

Student Survey Responses:
${JSON.stringify(studentResponses, null, 2)}

Output:
Provide only the email body text (no subject line, no explanations).`

  try {
    const response = await openai.responses.create({
      model: "gpt-5-nano",
      input: prompt
    })

    return response.output_text || 'Failed to generate email'
  } catch (error) {
    console.error('Error generating email with OpenAI:', error)
    return 'Error: Failed to generate personalized email'
  }
}

function formatEmailOutput(studentName: string, emailContent: string, studentResponses: StudentResponse[]): string {
  return `# Welcome Email for ${studentName}

${emailContent}

## Student Survey Responses for Review

${studentResponses.map(response => 
  `**Question ${response.question_id}:** ${response.question_text}\n\n**Response:** ${response.response}`
).join('\n\n')}

---

`
}

// Import the functions directly from get-survey-results.ts
import { getSurveyQuestions, getSurveyResponses, groupResponsesByStudent } from './get-survey-results'

async function main() {
  try {
    // Check if OPEN_AI_KEY is set
    if (!process.env.OPEN_AI_KEY) {
      throw new Error('OPEN_AI_KEY is not set in .env file')
    }

    // Parse command line arguments
    const args = process.argv.slice(2)
    let courseId = ''
    let surveyId = ''

    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--course' && args[i + 1]) {
        courseId = args[++i]
      } else if (args[i] === '--id' && args[i + 1]) {
        surveyId = args[++i]
      }
    }

    if (!courseId || !surveyId) {
      console.log('Usage: npm run generate-emails -- --course <courseId> --id <surveyId>')
      console.log('Or: npx ts-node tasks/generate-welcome-emails.ts --course <courseId> --id <surveyId>')
      process.exit(1)
    }

    console.log(`Generating welcome emails for course ${courseId}, survey ${surveyId}...`)
    
    // Fetch survey results directly using the imported functions
    const [questions, responses] = await Promise.all([
      getSurveyQuestions(courseId, surveyId),
      getSurveyResponses(courseId, surveyId)
    ])
    
    // Process the responses to extract survey data with question text
    const surveyResults = groupResponsesByStudent(responses, questions)
    
    console.log(`Found ${surveyResults.length} students with responses`)
    
    // Generate emails for each student
    const allEmails: string[] = []
    
    for (const student of surveyResults) {
      console.log(`\nGenerating email for ${student.student_name}...`)
      
      // Generate email content (without student name/ID for privacy)
      const emailContent = await generateWelcomeEmail(student.responses)
      
      // Format the complete output
      const formattedOutput = formatEmailOutput(student.student_name, emailContent, student.responses)
      allEmails.push(formattedOutput)
      
      // Add a small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
    
    // Save all emails to a file
    const outputFile = `welcome-emails-${courseId}-${surveyId}-${new Date().toISOString().split('T')[0]}.txt`
    const fullOutput = allEmails.join('\n\n')
    writeFileSync(outputFile, fullOutput, 'utf8')
    
    console.log(`\n✅ Generated ${surveyResults.length} welcome emails`)
    console.log(`📁 Emails saved to: ${outputFile}`)
    console.log('\nFirst few emails preview:')
    console.log(allEmails.slice(0, 2).join('\n\n'))
    
  } catch (error) {
    console.error('Error:', error)
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
