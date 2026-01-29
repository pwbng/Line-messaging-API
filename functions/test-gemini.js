require('dotenv').config();
const { chat } = require('./utils/gemini');

async function test() {
    console.log("Testing Gemini API...");
    try {
        const response = await chat("Hello, are you working?");
        console.log("Gemini Response:", response);
    } catch (error) {
        console.error("Test Failed:", error);
    }
}

test();
