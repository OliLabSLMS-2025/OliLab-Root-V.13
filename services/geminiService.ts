import { GoogleGenAI } from "@google/genai";
import { Item, LogEntry, User } from '../types';

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || " " });

export const generateInventoryReport = async (items: Item[], logs: LogEntry[], users: User[]): Promise<string> => {
  if (!process.env.API_KEY) {
    return "Error: API_KEY is not configured. Please set the API_KEY environment variable to use this feature.";
  }

  const prompt = `
    You are a professional lab manager's assistant. Your task is to generate a concise, insightful, and well-formatted inventory status report based on the provided JSON data.

    **Instructions:**
    1.  Start with a brief, encouraging overview of the lab's status.
    2.  Create a "Low Stock Alert" section. Identify items where the available quantity is less than 20% of the total quantity. List them clearly. If no items are low on stock, state that everything is well-stocked.
    3.  Create a "Recent Activity" section. Summarize the 5 most recent borrowing or returning activities. Mention the item, the user, the action, and the quantity.
    4.  Create a "Most Active Items" section. Identify the top 3 most frequently borrowed items from the logs.
    5.  Conclude with a positive and forward-looking statement.
    6.  Format the entire output as clean Markdown. Use headings, bullet points, and bold text for readability.

    **JSON Data:**
    *   **Inventory:** ${JSON.stringify(items)}
    *   **Logs:** ${JSON.stringify(logs)}
    *   **Users:** ${JSON.stringify(users)}
  `;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating report:", error);
    return "An error occurred while generating the report. Please check the console for details.";
  }
};

export const getHelpfulGuide = async (pageContext: string, question: string): Promise<string> => {
    if (!process.env.API_KEY) {
        return "Error: API_KEY is not configured. The AI Help feature is unavailable.";
    }

    const prompt = `
    You are "Oli", a friendly and helpful AI assistant for the OliLab Science Laboratory Management System. Your goal is to provide clear, concise, and encouraging guidance to users.

    **App Context:**
    OliLab is a web app for managing a science lab. It has two user roles: "Admin" (teachers, lab managers) and "Member" (students).
    Key features include:
    - **Inventory Management:** Admins can add, edit, and delete items. Both users can view inventory.
    - **Borrowing System:** Members request to borrow items. Admins must approve or deny these requests. Denials require a reason. Approvals can have an optional reason.
    - **User Management:** Admins manage a list of users, including approving new sign-ups.
    - **QR Codes:** Admins can generate QR codes for items. A scanner page lets users find items quickly.
    - **Suggestions:** Members can suggest new items for the lab. Admins approve or deny these suggestions.

    **User's Current Situation:**
    - The user is currently on the "${pageContext}" page.
    - The user's question is: "${question}"

    **Your Task:**
    1.  Based on the user's question and their current page, provide a helpful answer.
    2.  Keep your response friendly and easy to understand. Use simple language.
    3.  Structure your response using Markdown (headings, bold text, bullet points) for readability.
    4.  If the user's question is vague, provide general guidance about the current page's features.
    5.  If the question is outside the scope of OliLab, politely state that you can only help with questions about the application.
    6.  Start your response with a friendly greeting, like "Hello there!" or "I can help with that!".
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error generating helpful guide:", error);
        return "I'm sorry, I encountered an error while trying to help. Please try again in a moment.";
    }
};
