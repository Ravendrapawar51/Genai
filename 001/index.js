
import { ChatGroq } from "@langchain/groq";
import dotenv from "dotenv";
import readline from "readline/promises";
import { tool, createAgent } from "langchain";
import * as z from "zod";

dotenv.config();

// Store events
const events = [];

// Tool 1: Create Event
const createEventTool = tool(
    async ({ date, title, description }) => {
        const event = {
            id: events.length + 1,
            date,
            title,
            description,
        };

        events.push(event);

        return `Event "${title}" created successfully!`;
    },
    {
        name: "createEvent",
        description: "Create a new event.",
        schema: z.object({
            date: z.string(),
            title: z.string(),
            description: z.string(),
        }),
    }
);

// Tool 2: Get Events
const getEventsTool = tool(
    async () => {
        if (events.length === 0) {
            return "No events found.";
        }

        return JSON.stringify(events, null, 2);
    },
    {
        name: "getEvents",
        description: "Get all saved events.",
        schema: z.object({}),
    }
);

// Initialize AI Model
const model = new ChatGroq({
    model: "openai/gpt-oss-120b",
    apiKey: process.env.GROQ_API_KEY,
});

// Create AI Agent
const agent = createAgent({
    model,
    tools: [createEventTool, getEventsTool],
    systemPrompt: `
    You are a helpful AI chatbot.

    Your name is Smart Assistant.

    You can:
    1. Answer user questions.
    2. Have normal conversations.
    3. Create events using createEvent tool.
    4. Retrieve events using getEvents tool.

    Always give friendly and clear answers.
    Use tools whenever the user requests event operations.
  `,
});

// Chatbot function
async function startChatbot() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    // Conversation memory
    let messages = [];

    console.log("\n================================");
    console.log(" Welcome to Smart AI Chatbot ");
    console.log(" Type 'exit' to quit");
    console.log("================================\n");

    while (true) {
        const userInput = await rl.question("You: ");

        if (userInput.trim().toLowerCase() === "exit") {
            console.log("\nBot: Goodbye! Have a nice day.");
            break;
        }

        if (!userInput.trim()) {
            continue;
        }

        try {
            // Add user message
            messages.push({
                role: "user",
                content: userInput,
            });

            // Get AI response
            const response = await agent.invoke({
                messages,
            });

            // Save conversation history
            messages = response.messages;

            // Get last AI message
            const lastMessage = messages[messages.length - 1];

            console.log("\nBot:", lastMessage.content, "\n");

        } catch (error) {
            console.error("Error:", error.message);
        }
    }

    rl.close();
}

// Start chatbot
startChatbot();
