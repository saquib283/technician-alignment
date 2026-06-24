'use server';

import OpenAI from 'openai';
import { auth } from '@/lib/auth';

export async function summarizeTicketWithAI(ticketContent: string) {
  const session = await auth();
  if (!session?.user) {
    return { error: 'Unauthorized' };
  }

  if (!process.env.OPEN_AI_API_KEY) {
    return { error: 'AI features are not configured on this server.' };
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPEN_AI_API_KEY });

    const prompt = `
You are an expert field service operations manager. Your task is to analyze the following customer support ticket and convert it into structured instructions directly for a field service technician.

Read the ticket content and provide a JSON response with:
1. "description": A clear, concise, actionable summary of what the technician needs to do (max 3-4 sentences). Write this DIRECTLY to the technician (e.g., "You need to visit CP BRANCH to inspect..."). Use simple, direct language that is easy to understand on the field.
2. "priority": Determine if the job is "Low", "Medium", "High", or "Urgent" based on the ticket's severity and urgency.
3. "tasks": An array of suggested checklist tasks. Do NOT limit the number of tasks (capture all distinct actionable items requested). Keep the task titles minimal. Each task must have a "title" and a short 1-sentence "description" explaining exactly what to check or fix. Set "isMandatory" to false for all tasks. Include "requiredMedia" as "None" if not specified.

Ticket Content:
${ticketContent}
    `;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const text = response.choices[0]?.message?.content;

    if (!text) {
      throw new Error('No text returned from OpenAI');
    }

    const data = JSON.parse(text);
    
    // Ensure all tasks have requiredMedia set to 'None' by default if missing
    if (data.tasks && Array.isArray(data.tasks)) {
      data.tasks = data.tasks.map((t: any) => ({
        ...t,
        isMandatory: false,
        requiredMedia: t.requiredMedia || 'None'
      }));
    }

    return { success: true, data };
  } catch (error: any) {
    console.error('AI Summarization error:', error);
    return { error: error.message || 'Failed to generate summary' };
  }
}
