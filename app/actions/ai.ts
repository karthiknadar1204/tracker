import OpenAI from "openai";

export async function generateAIContent(
  prompt: string,
  modelId: string = "gpt-4o-mini"
): Promise<string> {
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const stream = await openai.chat.completions.create({
      model: modelId,
      messages: [
        { 
          role: "system", 
          content: "You are an expert software engineer and code reviewer. Provide detailed, technical analysis of code changes." 
        },
        { 
          role: "user", 
          content: prompt 
        }
      ],
      temperature: 0.7,
      max_tokens: 1000,
      stream: true
    });

    let fullResponse = "";
    for await (const chunk of stream) {
      fullResponse += chunk.choices[0]?.delta?.content ?? "";
    }

    return fullResponse.trim() || "AI response was empty.";
  } catch (error) {
    console.error("OpenAI review failed", error instanceof OpenAI.APIError ? error.status : "unknown");
    return "Error generating AI response. Please try again.";
  }
}

export function generateCodeReviewPrompt(
  changes: { file: string; type: string; line: string }[]
): string {
  let prompt = `You are an expert software engineer and code reviewer. Your task is to analyze a GitHub Pull Request and provide a structured report. The analysis should include:
  
1️⃣ **Summary**: Explain the purpose of the changes.  
2️⃣ **Impact**: Describe the impact of these changes on the codebase.  
3️⃣ **Improvements**: Suggest any potential optimizations or best practices.  

Below is the list of changes:\n\n`;

  changes.forEach((change) => {
    prompt += `📂 **File**: ${change.file}\n`;
    prompt += `🔄 **Change Type**: ${change.type === "add" ? "➕ Addition" : "➖ Removal"}\n`;
    prompt += `💻 **Code Snippet**:\n\`\`\`\n${change.line}\n\`\`\`\n\n`;
  });

  prompt += `\n📌 Please provide your detailed insights in a **structured and technical** format.\n`;

  return prompt;
}

export async function analyzeDiff(
  changes: { file: string; type: string; line: string }[]
): Promise<string> {
  const prompt = generateCodeReviewPrompt(changes);
  return await generateAIContent(prompt);
}
