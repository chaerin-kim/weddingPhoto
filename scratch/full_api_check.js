const axios = require('axios');
require('dotenv').config({ path: '.env.local' });

async function checkApi() {
  const key = process.env.GOOGLE_API_KEY;
  console.log("Checking API with key prefix:", key ? key.substring(0, 7) : "None");
  
  try {
    const response = await axios.get(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
    console.log("Status:", response.status);
    console.log("Models found:", response.data.models.length);
    const modelNames = response.data.models.map(m => m.name);
    console.log("Model Names (first 5):", modelNames.slice(0, 5));
    
    // Check if gemini-1.5-flash is in there
    const hasFlash = modelNames.some(n => n.includes('gemini-1.5-flash'));
    console.log("Has gemini-1.5-flash:", hasFlash);

    require('fs').writeFileSync('api_check_result.json', JSON.stringify({
        status: response.status,
        modelNames: modelNames
    }, null, 2));

  } catch (error) {
    const errorData = error.response ? error.response.data : error.message;
    console.error("API Error:", JSON.stringify(errorData, null, 2));
    require('fs').writeFileSync('api_check_error.json', JSON.stringify(errorData, null, 2));
  }
}

checkApi();
