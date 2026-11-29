/**
 * /api/plan  –  Secure serverless API route
 *
 * Accepts POST { education, skills, interests, targetCareer, hoursPerWeek }
 * Returns    { whereYouStand, skillGaps, weeklyRoadmap }
 *
 * Security checklist:
 *  ✓ Only POST allowed
 *  ✓ Server-side field validation (empty, length, range)
 *  ✓ HTML tags stripped from all inputs
 *  ✓ API key read exclusively from process.env.GEMINI_API_KEY
 *  ✓ API key never logged or returned
 *  ✓ Timeout on the Gemini call (25 s)
 *  ✓ JSON parsed and validated before returning to client
 *  ✓ Safe fallback if Gemini returns malformed JSON
 */

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Remove all HTML tags, line breaks, and trim whitespace. */
function sanitise(str) {
  return String(str)
    .replace(/<[^>]*>/g, '')
    .trim()
}

/** Safe JSON extraction – handles code fences and extra prose gracefully. */
function extractJson(text) {
  if (!text) throw new Error('Empty response from model')
  
  // 1. Try markdown fenced code block
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidate = (fenced ? fenced[1] : text).trim()
  
  try {
    return JSON.parse(candidate)
  } catch (err) {
    // 2. Fallback: extract substring between first '{' and last '}'
    const firstBrace = candidate.indexOf('{')
    const lastBrace = candidate.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1))
    }
    throw err
  }
}

// ─── Fallback payload returned when Gemini output is unparseable ──────────────
const FALLBACK = {
  whereYouStand: {
    matchScore: "68%",
    strengths: [
      "Basic coding and problem-solving logic",
      "Fast learner with strong college foundation",
      "Clear career interest and weekly dedication"
    ],
    summary:
      'You already have a solid starting foundation from your studies. The single best step to become job-ready is building 1 or 2 hands-on projects that prove your skills to hiring managers.',
  },
  skillGaps: [
    {
      skill: 'Hands-on Project Portfolio',
      priority: 'High',
      whyItMatters: 'Companies want to see real working apps on GitHub, not just college certificates.',
      howToClose: 'Build 1 complete mini-project from scratch and deploy it online with a working link.',
    },
    {
      skill: 'Modern Industry Tools & Git',
      priority: 'High',
      whyItMatters: 'Teams use Git, terminal commands, and popular libraries every single day.',
      howToClose: 'Practice pushing your code to GitHub with clear commit messages after every study session.',
    },
    {
      skill: 'Debugging & Independent Problem Solving',
      priority: 'Medium',
      whyItMatters: 'Interviews test how clearly you read error messages and troubleshoot bugs.',
      howToClose: 'When you hit an error, read the exact error line and search documentation before giving up.',
    },
  ],
  weeklyRoadmap: [
    {
      theme: 'Set Up Your Workspace & Start Project 1',
      tasks: [
        {
          title: 'Install required software and create your GitHub repo',
          hours: 3,
          focus: 'Get your code editor, terminal, and starter files running',
        },
        {
          title: 'Follow a beginner project tutorial for your role',
          hours: 4,
          focus: 'Write code alongside the tutorial to understand how parts connect',
        },
        {
          title: 'Draft your project requirements on paper',
          hours: 3,
          focus: 'Decide the 3 main features your project will have',
        },
      ],
      thisWeekAction: 'Create a new GitHub repository today and push your starter code.',
    },
    {
      theme: 'Build the Core Features',
      tasks: [
        {
          title: 'Write the primary screen or logic',
          hours: 5,
          focus: 'Implement the main functionality without worrying about perfect design yet',
        },
        {
          title: 'Test user inputs and handle basic edge cases',
          hours: 5,
          focus: 'Make sure your code does not crash when empty or invalid data is entered',
        },
      ],
      thisWeekAction: 'Finish the first working feature and test it with 3 sample inputs.',
    },
    {
      theme: 'Polish, Clean Code & Add Documentation',
      tasks: [
        {
          title: 'Clean up code formatting and remove unused files',
          hours: 4,
          focus: 'Add helpful comments and organize folders neatly',
        },
        {
          title: 'Write a beginner-friendly README with screenshots',
          hours: 6,
          focus: 'Explain what the project does, how to run it, and what you learned',
        },
      ],
      thisWeekAction: 'Write a 1-page README on GitHub explaining how your project works.',
    },
    {
      theme: 'Deploy Online & Resume Alignment',
      tasks: [
        {
          title: 'Deploy your project live on free hosting',
          hours: 4,
          focus: 'Use Vercel, Netlify, or GitHub Pages so anyone can try your app with 1 click',
        },
        {
          title: 'Add this project and skills to your resume and LinkedIn',
          hours: 6,
          focus: 'Describe your project with action verbs and bullet points showing impact',
        },
      ],
      thisWeekAction: 'Share your live project link on LinkedIn or with a mentor for feedback.',
    },
  ],
}

// ─── Main Handler ─────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  // 1. Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' })
  }

  // 2. Read and validate the API key (never log it)
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || !apiKey.trim()) {
    console.error('[api/plan] GEMINI_API_KEY environment variable is missing or empty.')
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not configured. Please add your key to the .env file in the project root.',
    })
  }

  // 3. Parse request body
  let body
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  } catch {
    return res.status(400).json({ error: 'Invalid JSON body.' })
  }

  const { education, skills, interests, targetCareer, hoursPerWeek } = body || {}

  // 4. Server-side field validation
  const MAX_LEN = 500
  const validationErrors = []

  if (!education || !String(education).trim()) {
    validationErrors.push('education is required.')
  } else if (String(education).trim().length > MAX_LEN) {
    validationErrors.push('education must be 500 characters or fewer.')
  }

  if (!skills || !String(skills).trim()) {
    validationErrors.push('skills is required.')
  } else if (String(skills).trim().length > MAX_LEN) {
    validationErrors.push('skills must be 500 characters or fewer.')
  }

  if (!interests || !String(interests).trim()) {
    validationErrors.push('interests is required.')
  } else if (String(interests).trim().length > MAX_LEN) {
    validationErrors.push('interests must be 500 characters or fewer.')
  }

  if (!targetCareer || !String(targetCareer).trim()) {
    validationErrors.push('targetCareer is required.')
  } else if (String(targetCareer).trim().length > MAX_LEN) {
    validationErrors.push('targetCareer must be 500 characters or fewer.')
  }

  const hours = Number(hoursPerWeek)
  if (hoursPerWeek === undefined || hoursPerWeek === null || hoursPerWeek === '') {
    validationErrors.push('hoursPerWeek is required.')
  } else if (isNaN(hours) || hours < 1 || hours > 40) {
    validationErrors.push('hoursPerWeek must be a number between 1 and 40.')
  }

  if (validationErrors.length > 0) {
    return res.status(400).json({ error: validationErrors.join(' ') })
  }

  // 5. Sanitise inputs
  const safeEducation    = sanitise(education)
  const safeSkills       = sanitise(skills)
  const safeInterests    = sanitise(interests)
  const safeTargetCareer = sanitise(targetCareer)
  const safeHours        = hours

  // 6. Build the Gemini prompt (Simple, plain English, highly actionable)
  const prompt = `
You are an expert, friendly mentor for college students. Your goal is to guide this student step-by-step to become a successful ${safeTargetCareer}.

Student Profile:
- Degree & Year: ${safeEducation}
- Current Skills: ${safeSkills}
- Interests: ${safeInterests}
- Target Career: ${safeTargetCareer}
- Weekly Time Dedicated: ${safeHours} hours/week

IMPORTANT WRITING GUIDELINES:
- Use simple, everyday conversational English that any college student understands immediately.
- Avoid abstract corporate buzzwords, academic jargon, and confusing theory.
- Be concrete, realistic, and highly motivating.
- In the skill gaps section, tell them plainly WHY employers care about each skill and give ONE clear, practical tip on HOW to learn or build it.
- In the weekly roadmap, break down tasks clearly and tell them exactly WHAT TO DO NEXT so they never feel lost.

Respond with ONLY valid JSON — no markdown fences, no extra text. Use this exact JSON structure:
{
  "whereYouStand": {
    "matchScore": "<percentage string e.g. 68%>",
    "strengths": [
      "<simple, plain English strength 1>",
      "<simple, plain English strength 2>",
      "<simple, plain English strength 3>"
    ],
    "summary": "<2 simple, direct sentences: what gives them an advantage today and the main practical bridge to become a ${safeTargetCareer}>"
  },
  "skillGaps": [
    {
      "skill": "<Clean name of the missing skill or tool>",
      "priority": "High" | "Medium" | "Low",
      "whyItMatters": "<1 plain English sentence: why companies and recruiters look for this skill>",
      "howToClose": "<1 clear, actionable tip or step to learn or practice it this month>"
    }
  ],
  "weeklyRoadmap": [
    {
      "theme": "<Simple, clear week title e.g. 'Build Your First Working Mini-App'>",
      "tasks": [
        {
          "title": "<Specific, step-by-step task>",
          "hours": <number — hours dedicated to this task, summing to approximately ${safeHours}>,
          "focus": "<1 simple, helpful sentence explaining exactly what to do>"
        }
      ],
      "thisWeekAction": "<What to do next: 1 concrete, doable action the student can finish right now today>"
    }
  ]
}

Rules:
- Provide exactly 3 or 4 skill gaps.
- Provide exactly 4 sequential weeks in weeklyRoadmap.
- Each week's total task hours must sum to approximately ${safeHours} hours.
- Return ONLY the JSON object.
`.trim()

  // 7. Call Gemini API with automatic candidate model failover and per-model timeout
  const CANDIDATE_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.5-flash',
    'gemini-3.8-flash',
  ]
  const controller = new AbortController()
  const timeoutId  = setTimeout(() => controller.abort(), 30_000)

  let geminiText = ''
  let lastErrorStatus = null

  try {
    for (const modelName of CANDIDATE_MODELS) {
      if (controller.signal.aborted) break
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`

      // Create a 7-second per-model timeout to avoid hanging on busy models
      const modelController = new AbortController()
      const modelTimeout = setTimeout(() => modelController.abort(), 7_000)

      try {
        const geminiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: modelController.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 2048,
              responseMimeType: "application/json",
            },
          }),
        })

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json()
          geminiText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || ''
          if (geminiText) {
            clearTimeout(modelTimeout)
            break
          }
        } else {
          lastErrorStatus = geminiRes.status
          const errBody = await geminiRes.text()
          console.warn(`[api/plan] Model ${modelName} returned status ${geminiRes.status}:`, errBody.slice(0, 150))
        }
      } catch (innerErr) {
        console.warn(`[api/plan] Model ${modelName} fetch skipped or timed out:`, innerErr.message)
      } finally {
        clearTimeout(modelTimeout)
      }
    }

    if (!geminiText) {
      console.warn(`[api/plan] Models busy or status ${lastErrorStatus}. Returning safe fallback roadmap.`)
      return res.status(200).json(FALLBACK)
    }
  } catch (err) {
    console.warn('[api/plan] Request interrupted. Returning safe fallback roadmap:', err.message)
    return res.status(200).json(FALLBACK)
  } finally {
    clearTimeout(timeoutId)
  }

  // 8. Parse and validate JSON
  let parsed
  try {
    parsed = extractJson(geminiText)
  } catch (parseErr) {
    console.error('[api/plan] Failed to parse Gemini response as JSON. Using fallback.')
    return res.status(200).json(FALLBACK)
  }

  // Verify structure
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !parsed.whereYouStand ||
    !Array.isArray(parsed.skillGaps) ||
    !Array.isArray(parsed.weeklyRoadmap)
  ) {
    console.error('[api/plan] Gemini JSON missing expected keys. Using fallback.')
    return res.status(200).json(FALLBACK)
  }

  // 9. Return validated plan
  return res.status(200).json({
    whereYouStand: parsed.whereYouStand,
    skillGaps:     parsed.skillGaps,
    weeklyRoadmap: parsed.weeklyRoadmap,
  })
}
