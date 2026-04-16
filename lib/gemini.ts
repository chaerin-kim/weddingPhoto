import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GOOGLE_API_KEY || "";
const genAI = new GoogleGenerativeAI(apiKey);

export const geminiModel = genAI.getGenerativeModel({
  model: "gemini-3.1-flash-image-preview",
});

// responseModalities must include 'image' for the image generation model to return image data
export const geminiImageModel = genAI.getGenerativeModel({
  model: "gemini-3.1-flash-image-preview",
  generationConfig: {
    responseModalities: ["image", "text"],
  } as any,
});
