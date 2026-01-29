// ไฟล์ functions/check-key.js
require("dotenv").config();

const apiKey = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

console.log("กำลังตรวจสอบ API Key และรายชื่อโมเดล...");
console.log("Key ที่อ่านได้ (4 ตัวท้าย): ...", apiKey ? apiKey.slice(-4) : "หาไม่เจอ");

fetch(url)
  .then(response => response.json())
  .then(data => {
    if (data.error) {
      console.error("❌ เกิดข้อผิดพลาด:", data.error.message);
    } else {
      console.log("✅ เชื่อมต่อสำเร็จ! โมเดลที่มีให้ใช้คือ:");
      // กรองเอาเฉพาะชื่อโมเดลมาแสดง
      const modelNames = data.models?.map(m => m.name) || [];
      console.log(modelNames.join("\n"));
    }
  })
  .catch(error => console.error("❌ Error เชื่อมต่อไม่ได้:", error));