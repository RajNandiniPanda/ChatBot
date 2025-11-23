
import { GoogleGenAI, Content, Type } from "@google/genai";
import { AccountPlan, AccountPlanSchema } from "../types";

// Initialize client safely
const apiKey = process.env.API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

const RESEARCH_MODEL = 'gemini-2.5-flash'; 
const GENERATION_MODEL = 'gemini-2.5-flash'; 

async function updatePlanSectionInternal(
  currentPlan: AccountPlan,
  sectionName: string,
  userInstruction: string
): Promise<AccountPlan> {
 
  if (!ai) throw new Error("API Key is missing. Please check your .env file.");

  try {
    const prompt = `
      TASK: Update a specific section of the existing Account Plan based on the user's instruction.

      TARGET SECTION: "${sectionName}"
      USER INSTRUCTION: "${userInstruction}"

      EXISTING PLAN JSON:
      ${JSON.stringify(currentPlan)}

      CRITICAL RULES:
      1. You MUST return the FULL Account Plan JSON object starting with { and ending with }.
      2. APPLY the user's instruction ONLY to the "${sectionName}" section.
      3. COPY ALL OTHER SECTIONS EXACTLY AS THEY ARE from the Existing Plan. Do not summarize them.
      4. Ensure the output is strictly valid JSON matching the schema (e.g. 'financials' object MUST have 'revenue', 'growth', 'profitMargin').
    `;

    const response = await ai.models.generateContent({
      model: GENERATION_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: AccountPlanSchema,
      },
    });

     const jsonText = response.text;
    if (!jsonText) throw new Error("No JSON generated from update request");
    
    return JSON.parse(jsonText) as AccountPlan;
  } catch (error) {
    console.error("Update Plan Error:", error);
    throw new Error("Failed to update plan structure. Please try again.");
  }
}

export const geminiService = {
  /**
   
   */
  async sendResearchMessage(
    history: Content[],
    message: string,
    currentPlan?: AccountPlan
  ): Promise<{ text: string; groundingChunks?: any[]; updatedPlan?: AccountPlan; sectionUpdated?: string }> {
  
    if (!ai) throw new Error("API Key is missing. Please check your .env file.");

    try {
     const tools: any[] = [{ googleSearch: {} }];
      
      const systemInstruction = `
        You are an expert Enterprise Account Executive Researcher (Intel Genie). 
        Your goal is to help the user research a target company to build an Account Plan.
        
        Use the Google Search tool to find up-to-date information.

        RESEARCH PROTOCOL:
        1. When asked about a company or topic, IMMEDIATELY perform Google Searches to gather key facts.
        2. Do NOT pause to ask the user if you should "dig deeper" or "verify information". Just do the research and present the best results found.
        3. If you find conflicting data (e.g., varying revenue figures), prioritize the most recent official sources (e.g., latest 10-K, company press releases) and state the most credible figure.
        4. Be proactive. If the user mentions a company, provide a high-level overview of their Financials, Strategic Priorities, and Key Risks.

        ERROR/UNCERTAINTY HANDLING:
        If you generally cannot find information on the topic or if the user's request is confusing/ambiguous AND it is NOT a request to update the plan, respond with:
        "I’m a bit confused. Can you clarify it once more?"
        
        ${currentPlan ? `
        CONTEXT: The user has an existing Account Plan generated.
        
        CRITICAL INSTRUCTION FOR PLAN UPDATES:
        If the user asks to modify, update, correct, or change ANY part of the generated plan (e.g., "Update revenue to 5B", "Add a competitor", "Change the CEO"), you MUST output a specific text block at the END of your response.
        
        Command Format:
        [[UPDATE_PLAN: { "sectionName": "SECTION_NAME", "instruction": "USER_INSTRUCTION" }]]
        
        Allowed SECTION_NAME values: 'Executive Summary', 'Financials', 'Key Decision Makers', 'Strategic Initiatives', 'Competitors', 'Recommended Approach'.
        
        Example:
        User: "Update the revenue to $10B"
        Response: I've found the latest financial reports indicating the revenue change.
        [[UPDATE_PLAN: { "sectionName": "Financials", "instruction": "Update revenue to $10B" }]]
        ` : ''}
        
        Keep responses professional, concise, and focused on sales relevance.
      `;

      const response = await ai.models.generateContent({
        model: RESEARCH_MODEL,
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        config: {
          systemInstruction,
          tools: tools,
        },
      });

      let text = response.text || "";
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      
      let updatedPlan = currentPlan;
      let sectionUpdated: string | undefined;

      // 2. Pattern Matching for Updates
      if (currentPlan) {
        const updateRegex = /\[\[UPDATE_PLAN:\s*({.*?})\]\]/s;
        const match = text.match(updateRegex);

        if (match) {
          try {
            const commandJson = JSON.parse(match[1]);
            if (commandJson.sectionName && commandJson.instruction) {
              console.log(`Executing Pattern-Based Update: ${commandJson.sectionName}`);

              updatedPlan = await updatePlanSectionInternal(currentPlan, commandJson.sectionName, commandJson.instruction);
              sectionUpdated = commandJson.sectionName;

              text = text.replace(match[0], "").trim();

              if (text.length < 5) {
                 text += ` I've updated the ${commandJson.sectionName} section.`;
              }
            }
          } catch (e) {
            console.error("Failed to parse update command from text", e);
          }
        }
      }

      if (!text) text = "I've processed that info.";

      return { text, groundingChunks, updatedPlan, sectionUpdated };
    } catch (error) {
      console.error("Research API Error:", error);
      throw error;
    }
  },

  /**
   */
  async generateAccountPlan(history: Content[]): Promise<AccountPlan> {
    if (!ai) throw new Error("API Key is missing. Please check your .env file.");

    try {
      const prompt = `
        Based on our research conversation so far, generate a structured Account Plan for the target company.
        Synthesize all the information we have discussed. 
        Fill in all fields in the JSON schema. 
        If specific numbers aren't found, use "N/A" or qualitative descriptions.
      `;

      const response = await ai.models.generateContent({
        model: GENERATION_MODEL,
        contents: [...history, { role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: AccountPlanSchema,
        },
      });

      const jsonText = response.text;
      if (!jsonText) throw new Error("No JSON generated");
      
      return JSON.parse(jsonText) as AccountPlan;
    } catch (error) {
      console.error("Plan Generation Error:", error);
      throw error;
    }
  },

  /**
   */
  updatePlanSection: updatePlanSectionInternal
};
