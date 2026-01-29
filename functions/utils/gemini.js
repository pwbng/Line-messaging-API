const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require("fs");
const path = require("path");

// Initialize Gemini
// Ensure you have verified your API key configuration
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
// Use the currently available model name for generateContent on v1beta

const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

// Load ByChanaInfo.txt content
let byChanaInfo = null;
function loadByChanaInfo() {
    if (byChanaInfo === null) {
        try {
            const infoPath = path.join(__dirname, "../../ByChanaInfo.txt");
            byChanaInfo = fs.readFileSync(infoPath, "utf8");
        } catch (error) {
            console.error("Error reading ByChanaInfo.txt:", error);
            byChanaInfo = "";
        }
    }
    return byChanaInfo;
}

async function chat(message) {
    try {
        const info = loadByChanaInfo();

        // Create prompt with context from ByChanaInfo.txt
        const prompt = `คุณเป็นผู้ช่วยของร้าน by chana กรุณาตอบคำถามโดยอิงข้อมูลต่อไปนี้เท่านั้น:

${info}

คำถาม: ${message}

กรุณาตอบคำถามโดยอิงข้อมูลข้างต้นเท่านั้น หากข้อมูลที่ถามไม่มีในข้อมูลข้างต้น ให้ตอบว่า "ไม่มีข้อมูลดังกล่าวขออภัยค่ะ"`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const responseText = response.text();

        // Check if response indicates no information found
        if (responseText.toLowerCase().includes("ไม่มีข้อมูล") ||
            responseText.toLowerCase().includes("ไม่พบข้อมูล") ||
            responseText.toLowerCase().includes("ไม่มีในข้อมูล")) {
            return "ไม่มีข้อมูลดังกล่าวขออภัยค่ะ";
        }

        return responseText;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        return "ขออภัย เกิดข้อผิดพลาดในการเชื่อมต่อกับ AI";
    }
}

module.exports = { chat };
