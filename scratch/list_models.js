const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config({ path: '.env.local' });

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
  const models = await genAI.listModels();
  console.log("Available Models:");
  models.models.forEach(m => {
    console.log(`Name: ${m.name}, Methods: ${m.supportedGenerationMethods.join(", ")}`);
  });
}

listModels().catch(console.error);
