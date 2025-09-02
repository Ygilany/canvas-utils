# Canvas Utils

A collection of utilities for working with Canvas LMS API, including survey analysis and personalized welcome email generation.

## Prerequisites

1. **Environment Variables**: Create a `.env` file with:
   ```
   CANVAS_API_TOKEN=your_canvas_token_here
   CANVAS_API_URL=https://your-institution.instructure.com
   OPEN_AI_KEY=your_openai_api_key_here
   ```

2. **Dependencies**: Install with `npm install`

## Scripts

### 1. Get Survey Results

Fetches survey responses from Canvas and groups them by student.

```bash
npm run get:survey-results -- --course <courseId> --id <surveyId>
```

**Example:**
```bash
npm run get:survey-results -- --course 1807548 --id 5630579
```

**Output**: JSON array of student records with their survey responses grouped together.

### 2. Generate Welcome Emails

Uses OpenAI to generate personalized welcome emails based on survey responses.

```bash
npm run generate:emails -- --course <courseId> --id <surveyId>
```

**Example:**
```bash
npm run generate:emails -- --course 1807548 --id 5630579
```

**What it does:**
- Fetches survey results using the first script
- Sends each student's responses (without name/ID) to OpenAI
- Generates personalized welcome emails addressing their specific concerns and interests
- Saves all emails to a timestamped file
- Includes student responses below each email for review

**Output**: 
- Console preview of first few emails
- Complete file: `welcome-emails-{courseId}-{surveyId}-{date}.txt`

## File Structure

```
tasks/
├── get-survey-results.ts      # Fetches and groups survey responses
├── generate-welcome-emails.ts # Generates personalized emails using OpenAI
└── ...                        # Other utility scripts

canvas-functions/
└── internals/
    └── canvas-http.ts        # Canvas API HTTP client
```

## How It Works

1. **Survey Results Script**:
   - Fetches survey questions and responses from Canvas
   - Groups responses by student
   - Returns structured data with question text and student responses

2. **Welcome Email Script**:
   - **Directly imports and calls** the survey functions (no terminal spawning)
   - For each student, sends their responses to OpenAI (without identifying info)
   - Generates personalized welcome emails addressing their specific comments
   - Formats output with student name, email content, and original responses for review

## Privacy Note

When sending data to OpenAI, only the survey responses are sent (without student names or IDs). The student identification is added back locally after receiving the AI-generated email content.

## Troubleshooting

- **TypeScript Errors**: The project includes a `tsconfig.json` configured for modern ES2022
- **Canvas API Errors**: Ensure your API token has proper permissions and the course/survey IDs are correct
- **OpenAI Errors**: Verify your API key is valid and has sufficient credits
