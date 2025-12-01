
import { GoogleGenAI, Type } from "@google/genai";
import { TaskItem, TaskType, DailyPlan } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert blob to base64
export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const analyzeImageForTasks = async (base64Image: string): Promise<TaskItem[]> => {
  try {
    const prompt = `
      Analyze this image (Schedule, Todo List, or Syllabus).
      Extract items into 4 categories:
      1. CLASS: Weekly fixed events (extract days and times).
      2. ROUTINE: Habits/Todos (e.g., "Gym 3x a week", "Read daily"). Extract frequencyCount if visible.
      3. HOMEWORK: Assignments with potential deadlines. Look for "notes" or specific details.
      4. PROJECT: Long term exams/projects with milestones.

      Return JSON array.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              details: { type: Type.STRING, description: "Specific topic or note (e.g. 'Chapter 1')" },
              type: { type: Type.STRING, enum: [TaskType.CLASS, TaskType.ROUTINE, TaskType.HOMEWORK, TaskType.PROJECT] },
              fixedTime: { type: Type.STRING, description: "Format HH:MM-HH:MM" },
              durationMinutes: { type: Type.NUMBER },
              frequencyCount: { type: Type.NUMBER, description: "Times per week" },
              sessionsRequired: { type: Type.NUMBER, description: "How many sessions needed this week for this project" },
              recurrenceDays: { type: Type.ARRAY, items: { type: Type.NUMBER } },
              deadline: { type: Type.STRING, description: "YYYY-MM-DD" },
              milestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { title: { type: Type.STRING }, isCompleted: { type: Type.BOOLEAN } }
                }
              }
            },
            required: ["title", "type"],
          },
        },
      },
    });

    const text = response.text;
    if (!text) {
      console.warn("Empty response from AI");
      return [];
    }
    const data = JSON.parse(text);
    return data.map((item: any) => ({
      ...item,
      id: crypto.randomUUID(),
      progress: item.progress || 0,
      isCompleted: false,
      milestones: item.milestones?.map((m: any) => ({ ...m, id: crypto.randomUUID() })) || []
    }));

  } catch (error) {
    console.error("Error analyzing image:", error);
    throw new Error("Failed to analyze image.");
  }
};

export const generateSmartSchedule = async (
  relevantTasks: TaskItem[],
  dateContext: string,
  fullDateStr: string,
  userNotes: string = ""
): Promise<DailyPlan> => {
  try {
    const prompt = `
      Create a Daily Plan Dashboard for ${fullDateStr}.
      User Notes: ${userNotes}
      Language: Chinese (Simplified).
      
      Tasks available to schedule:
      ${JSON.stringify(relevantTasks, null, 2)}
      
      Instructions:
      1. Group items into 'morning', 'afternoon', 'evening' based on logical flow.
      2. CLASS items MUST be at their fixedTime.
      3. For HOMEWORK/PROJECTS with 'sessionsRequired', schedule ONE session today unless urgent.
      4. Include the 'details' field in the description if present. Leave space for user to fill in details if empty.
      5. Suggest a "Focus of the Day" theme.
      6. Output JSON only. All text fields must be in Chinese.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { text: prompt },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING },
            displayDate: { type: Type.STRING },
            summary: { type: Type.STRING },
            focusOfTheDay: { type: Type.STRING },
            schedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timeRange: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  type: { type: Type.STRING, enum: ['fixed', 'work', 'routine', 'break'] },
                  category: { type: Type.STRING, enum: ['morning', 'afternoon', 'evening'] },
                  suggestion: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No plan generated");

    const result = JSON.parse(text);
    
    // Ensure every item has an ID and completion status
    const resultWithIds = {
        ...result,
        schedule: result.schedule.map((item: any) => ({
            ...item,
            id: crypto.randomUUID(),
            isCompleted: false
        }))
    };
    
    return { ...resultWithIds, date: dateContext };
  } catch (error) {
    console.error("Error generating schedule:", error);
    throw new Error("Failed to generate plan.");
  }
};
