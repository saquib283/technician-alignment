'use server';

import OpenAI from 'openai';
import { auth } from '@/lib/auth';

interface VendorInfo {
  id: string;
  name: string;
}

interface JobTypeInfo {
  id: string;
  name: string;
}

export async function generateJobFromPromptAction(
  prompt: string,
  vendors: VendorInfo[],
  jobTypes: JobTypeInfo[]
) {
  const session = await auth();
  if (!session?.user) {
    return { error: 'Unauthorized' };
  }

  if (!process.env.OPEN_AI_API_KEY) {
    return { error: 'AI features are not configured on this server.' };
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });

    const systemPrompt = `
You are an expert field service operations AI assistant. Your task is to analyze a natural language request from a user to create a new service job/ticket, and map it into structured configuration fields.

The current date and time is: ${new Date().toISOString()}

You have access to the following arrays of valid IDs and Names. You MUST strictly use the IDs from these arrays if the user's prompt implies them.
Valid Job Types:
${JSON.stringify(jobTypes, null, 2)}

Valid Vendors (If the user asks for a technician without a specific company, select "external_technician" assignment. If they name a company, select "vendor" assignment and use the matching ID):
${JSON.stringify(vendors, null, 2)}

Analyze the user's prompt and extract the following:
1. "assignmentType": Determine if this should be sent to a specific "vendor" (if the prompt mentions a company name) or left for an "external_technician" (if it's a general request without a specific vendor, e.g. "assign a technician"). Return exactly "vendor" or "external_technician".
2. "vendorId": If you chose "vendor" and the prompt mentions a vendor that closely matches a name in the Valid Vendors list, provide its exact string ID. Otherwise, return an empty string "".
3. "jobTypeId": Pick the most appropriate ID from the Valid Job Types list based on the nature of the request. If none match perfectly, make your best guess or return an empty string "".
4. "priority": "Low", "Medium", "High", or "Urgent" based on words like "urgent", "emergency", "asap", etc. Defaults to "Medium".
5. "scheduledStart": ISO 8601 string for the job start time if the prompt mentions when to start (e.g. "tomorrow morning"). Return empty string if not mentioned.
6. "scheduledEnd": ISO 8601 string for the job end time if the prompt mentions duration or end time. Return empty string if not mentioned.
7. "description": A clear, professional description of the job instructions for the technician, derived from the prompt.
8. "tasks": An array of checklist tasks the technician should do. Infer logical tasks from the prompt. Each task must have:
    - "title": Short title
    - "description": Short detail
    - "isMandatory": boolean (true if the prompt says "must", "required", etc. default false)
    - "requiredMedia": "none", "image", "video", "audio", or "any" (e.g., if prompt says "take a photo of the leak", set to "image")

User's Prompt:
"${prompt}"

Return a JSON object with exactly these keys: assignmentType, vendorId, jobTypeId, priority, scheduledStart, scheduledEnd, description, tasks.
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: systemPrompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const text = response.choices[0]?.message?.content;

    if (!text) {
      throw new Error('No text returned from OpenAI');
    }

    const data = JSON.parse(text);
    return { success: true, data };
  } catch (error: any) {
    console.error('AI Job Generation error:', error);
    return { error: error.message || 'Failed to generate job configuration' };
  }
}
