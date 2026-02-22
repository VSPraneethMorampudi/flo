// AI service - stub implementations

export const generateTaskDescription = async (title: string): Promise<string> => {
  return `**Task:** ${title}\n\nAdd a detailed description and acceptance criteria for this task.`;
};

export const chatWithAiAssistant = async (message: string, context: string): Promise<string> => {
  return "AI assistance is not configured. Connect an AI provider to enable this feature.";
};
