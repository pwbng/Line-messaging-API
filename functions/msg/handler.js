const { getClient } = require("../utils/line");
const { chat } = require("../utils/gemini");
const fs = require("fs");
const path = require("path");

async function handleEvent(event) {
    // Handle postback events
    if (event.type === "postback") {
        const postbackData = event.postback.data;
        
        // Check if postback data contains action=check_map
        if (postbackData && postbackData.includes("action=check_map")) {
            return getClient().replyMessage(event.replyToken, [
                {
                    type: "imagemap",
                    baseUrl: "https://i.imgur.com/Oi0p76M.png",
                    altText: "กดเพื่อดูสถานที่",
                    baseSize: {
                        width: 867,
                        height: 556
                    },
                    actions: [
                        {
                            type: "uri",
                            area: {
                                x: 16,
                                y: 15,
                                width: 841,
                                height: 521
                            },
                            linkUri: "https://maps.app.goo.gl/S4goxoDgCESBpCYu5"
                        }
                    ]
                },
                {
                    type: "location",
                    title: "my location",
                    address: "FXG8+JF7 ปากพูน อำเภอเมืองนครศรีธรรมราช นครศรีธรรมราช",
                    latitude: 8.476692480347856,
                    longitude: 99.96614863558239
                }
            ]);
        }
        
        // Check if postback data contains action=check_tel
        if (postbackData && postbackData.includes("action=check_tel")) {
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: "เบอร์โทรติดต่อ: 087-271-5995"
            });
        }
        
        // Check if postback data contains action=qr
        if (postbackData && postbackData.includes("action=qr")) {
            const imageBaseUrl = getImageBaseUrl();
            const qrImageUrl = `${imageBaseUrl}/QRcode.jpg`;
            
            return getClient().replyMessage(event.replyToken, {
                type: "image",
                originalContentUrl: qrImageUrl,
                previewImageUrl: qrImageUrl,
            });
        }
        
        // Check if postback data contains action=bot
        if (postbackData && postbackData.includes("action=bot")) {
            const userId = event.source.userId;
            botModeUsers.add(userId);
            
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: "✨ เริ่มโหมดตอบกลับอัตโนมัติจากข้อมูลร้านแล้วค่ะ 🤖\n💬 เลือกคำถาม\n -ราคาอาหารกล่อง\n -สนใจชุดอาหารว่าง\n -คิดค่าส่งยังไง \n -สั่งล่วงหน้านาแค่ไหน \n -ร้านอยู่ที่ไหน\n\nหรือพิมพ์คำถามอะไรก็ได้ที่อยากรู้เกี่ยวกับร้านค่ะ 😊",
                quickReply: {
                    items: [
                        {
                            type: "action",
                            action: {
                                type: "message",
                                label: "ราคาอาหารกล่อง",
                                text: "ราคาอาหารกล่อง",
                            },
                        },
                        {
                            type: "action",
                            action: {
                                type: "message",
                                label: "ชุดอาหารว่าง",
                                text: "ชุดอาหารว่าง",
                            },
                        },
                        {
                            type: "action",
                            action: {
                                type: "message",
                                label: "ค่าส่ง",
                                text: "คิดค่าส่งยังไง",
                            },
                        },
                        {
                            type: "action",
                            action: {
                                type: "message",
                                label: "สั่งล่วงหน้า",
                                text: "สั่งล่วงหน้านานแค่ไหน",
                            },
                        },
                        {
                            type: "action",
                            action: {
                                type: "message",
                                label: "ที่อยู่ร้าน",
                                text: "ร้านอยู่ที่ไหน",
                            },
                        },
                    ],
                },
            });
        }
        
        // Check if postback data contains action=exitbot
        if (postbackData && postbackData.includes("action=exitbot")) {
            const userId = event.source.userId;
            if (botModeUsers.has(userId)) {
                botModeUsers.delete(userId);
                return getClient().replyMessage(event.replyToken, {
                    type: "text",
                    text: "ออกจากโหมด Bot แล้วค่ะ",
                });
            }
            // If not in bot mode, just return null
            return Promise.resolve(null);
        }
        
        // For other postback events, return null
        return Promise.resolve(null);
    }

    // Handle message events
    if (event.type !== "message") {
        return Promise.resolve(null);
    }

    const message = event.message;

    switch (message.type) {
        case "text":
            return handleTextMessage(event);

        case "image":
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: "ได้รับรูปภาพแล้ว",
            });

        case "sticker":
            return getClient().replyMessage(event.replyToken, {
                type: "sticker",
                packageId: "446",
                stickerId: "1988",
            });

        default:
            return Promise.resolve(null);
    }
}

// Store bot mode state per user (in-memory, will reset on function restart)
const botModeUsers = new Set();


function getImageBaseUrl() {
    // Default URL ที่ถูกต้อง (แก้โดเมนให้ไม่มีช่องว่าง)
    const defaultUrl = "https://csc490-2823e.web.app/menu-images";

    const raw = process.env.MENU_IMAGE_BASE_URL || defaultUrl;


    const sanitized = raw.replace(/\s+/g, "");

    return sanitized;
}

// Menu categories
const menuCategories = {
    "แกง": ["แกงเขียวหวาน", "แกงเหลือง", "ขนมจีนแกงเขียวหวาน", "ขนมจีนน้ำยา", "ข้าวแกงกะทิหมูหน่อไม้", "ข้าวแกงพริกไก่ทอด", "ข้าวคั่วกลิ้งหมู", "ข้าวฉูฉี่ปลาทู", "ข้าวฉูฉี่ปลานิล", "ข้าวผัดพริกแกง", "ข้าวน้ำพริกปลาทูปลานิน"],
    "เผ็ด": ["แกงเขียวหวาน", "แกงเหลือง", "ขนมจีนแกงเขียวหวาน", "ขนมจีนน้ำยา", "ข้าวแกงกะทิหมูหน่อไม้", "ข้าวแกงพริกไก่ทอด", "ข้าวคั่วกลิ้งหมู", "ข้าวฉูฉี่ปลาทู", "ข้าวฉูฉี่ปลานิล", "ข้าวผัดพริกแกง", "ข้าวน้ำพริกปลาทูปลานิน"],
    "น้ำพริก": ["แกงเขียวหวาน", "แกงเหลือง", "ขนมจีนแกงเขียวหวาน", "ขนมจีนน้ำยา", "ข้าวแกงกะทิหมูหน่อไม้", "ข้าวแกงพริกไก่ทอด", "ข้าวคั่วกลิ้งหมู", "ข้าวฉูฉี่ปลาทู", "ข้าวฉูฉี่ปลานิล", "ข้าวผัดพริกแกง", "ข้าวน้ำพริกปลาทูปลานิน"],
    "ผัด": ["ข้าวผัดกระเพราไก่", "ข้าวผัดกะปิ", "ข้าวผัดกุ้ง", "ข้าวรวมผัดVIP", "ผัดซีอิ๋วไส้กรอก", "ผัดมาม่า", "สปาเก็ตตี้ผัดขี้เมา", "หมี่ผัดกะทิ", "หมี่ผัดหมู", "หมูผัดกระเทียมพริกไทย"],
    "เส้น": ["ข้าวผัดกระเพราไก่", "ข้าวผัดกะปิ", "ข้าวผัดกุ้ง", "ข้าวรวมผัดVIP", "ผัดซีอิ๋วไส้กรอก", "ผัดมาม่า", "สปาเก็ตตี้ผัดขี้เมา", "หมี่ผัดกะทิ", "หมี่ผัดหมู", "หมูผัดกระเทียมพริกไทย"],
    "ทอด": ["ข้าวไก่ทอด", "ข้าวไก่เทอริยากิ", "ข้าวไก่ย่าง", "ข้าวไข่เจียวชะอมน้ำพริก", "ข้าวคอหมูย่างน้ำจิ้มแจ๋ว", "ข้าวปลานิลทอด", "ข้าวหมกไก่ทอด", "ข้าวหมูกรอบ", "นักเก็ตไก่ทอด", "สามชั้นทอดน้ำจิเมแจ๋ว"],
    "ย่าง": ["ข้าวไก่ทอด", "ข้าวไก่เทอริยากิ", "ข้าวไก่ย่าง", "ข้าวไข่เจียวชะอมน้ำพริก", "ข้าวคอหมูย่างน้ำจิ้มแจ๋ว", "ข้าวปลานิลทอด", "ข้าวหมกไก่ทอด", "ข้าวหมูกรอบ", "นักเก็ตไก่ทอด", "สามชั้นทอดน้ำจิเมแจ๋ว"],
    "ต้ม": ["ข้าวไก่ต้มน้ำปลา", "ข้าวไข่ข้น", "ข้าวมันไก่", "ข้าวหมกไก่", "ข้าวหมูหวานไข่ต้ม"],
    "ข้าว": ["ข้าวไก่ต้มน้ำปลา", "ข้าวไข่ข้น", "ข้าวมันไก่", "ข้าวหมกไก่", "ข้าวหมูหวานไข่ต้ม"],
    "ของว่าง": ["ขนมปังฮอทดอก", "ครัวซองทูนา", "แซนวิชไข่ดาวไส้กรอก", "เบอร์เกอร์", "สลัดผัก"],
    "เบเกอรี่": ["ขนมปังฮอทดอก", "ครัวซองทูนา", "แซนวิชไข่ดาวไส้กรอก", "เบอร์เกอร์", "สลัดผัก"],
    "สลัด": ["ขนมปังฮอทดอก", "ครัวซองทูนา", "แซนวิชไข่ดาวไส้กรอก", "เบอร์เกอร์", "สลัดผัก"],
    "ของหวาน": ["ชาเย็น", "เต้าฮวยผลไม้", "ผลไม้รวม"],
    "ผลไม้": ["ชาเย็น", "เต้าฮวยผลไม้", "ผลไม้รวม"],
    "เครื่องดื่ม": ["ชาเย็น", "เต้าฮวยผลไม้", "ผลไม้รวม"],
};

// Function to create flex message carousel from menu items
function createFlexCarousel(menuItems, imageBaseUrl, categoryName) {
    if (menuItems.length === 0) {
        return null;
    }

    // Limit to 10 items per carousel (LINE API limit)
    const limitedItems = menuItems.slice(0, 10);

    const bubbles = limitedItems.map((item) => {
        const imageUrl = imageBaseUrl 
            ? `${imageBaseUrl}/${encodeURIComponent(item.imageFile)}`
            : `https://via.placeholder.com/300x200?text=${encodeURIComponent(item.name)}`;
        
        return {
            type: "bubble",
            hero: {
                type: "image",
                url: imageUrl,
                size: "full",
                aspectRatio: "20:13",
                aspectMode: "cover",
            },
            body: {
                type: "box",
                layout: "vertical",
                contents: [
                    {
                        type: "text",
                        text: String(item.name || ""),
                        weight: "bold",
                        size: "xl",
                        wrap: true,
                    },
                    {
                        type: "text",
                        // ต้องเป็นข้อความไม่ว่างเสมอ
                        text: String(item.description && item.description.trim()
                            ? item.description
                            : "เมนูแนะนำ"),
                        size: "sm",
                        color: "#666666",
                        margin: "md",
                        wrap: true,
                    },
                    {
                        type: "box",
                        layout: "vertical",
                        margin: "md",
                        contents: [
                            {
                                type: "box",
                                layout: "baseline",
                                contents: [
                                    {
                                        type: "text",
                                        text: String(item.price || ""),
                                        size: "xl",
                                        weight: "bold",
                                        color: "#1DB446",
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            footer: {
                type: "box",
                layout: "vertical",
                spacing: "sm",
                contents: [
                    {
                        type: "button",
                        style: "primary",
                        height: "sm",
                        action: {
                            // เมื่อกดปุ่มให้ส่งชื่อเมนูเป็นข้อความในแชท
                            type: "message",
                            label: "สั่งอาหาร",
                            text: String(item.name || ""),
                        },
                        color: "#1DB446",
                    },
                ],
            },
        };
    });

    const cleanBubbles = bubbles.map(bubble => JSON.parse(JSON.stringify(bubble)));

    return {
        type: "flex",
        altText: `เมนู${categoryName} - ร้าน by chana`,
        contents: {
            type: "carousel",
            contents: cleanBubbles,
        },
    };
}

async function handleTextMessage(event) {
    const text = event.message.text.trim();
    const lowerText = text.toLowerCase();
    const userId = event.source.userId;

    if (lowerText === "flex") {
        botModeUsers.delete(userId); // Exit bot mode
        
        const imageBaseUrl = getImageBaseUrl();
        
        // Read menu images from public/menu-images folder
        const menuFolderPath = path.join(__dirname, "../../public/menu-images");
        let menuItems = [];
        
        try {
            if (fs.existsSync(menuFolderPath)) {
                const menuFiles = fs.readdirSync(menuFolderPath)
                    .filter(file => {
                        const ext = file.toLowerCase();
                        return (ext.endsWith('.jpg') || ext.endsWith('.jpeg') || ext.endsWith('.png')) &&
                               file !== 'desktop.ini';
                    })
                    .slice(0, 10); // LINE API limits carousel to 10 bubbles
                
                if (menuFiles.length > 0) {
                    menuItems = menuFiles.map(file => ({
                        name: file.replace(/\.(jpg|jpeg|png)$/i, ''),
                        description: "ราดข้าว 50 บาท",
                        price: "฿50",
                        imageFile: file,
                    }));
                }
            }
        } catch (error) {
            console.error("Error reading menu folder:", error);
            // Return error message if folder not found
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: "ไม่พบโฟลเดอร์ menu-images กรุณาตรวจสอบ path",
            });
        }

        // If no menu items found, return error
        if (menuItems.length === 0) {
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: "ไม่พบไฟล์รูปภาพเมนูในโฟลเดอร์ menu-images",
            });
        }

        // Create carousel bubbles - create fresh objects to avoid serialization issues
        const bubbles = menuItems.map((item) => {
            // Construct image URL
            const imageUrl = imageBaseUrl 
                ? `${imageBaseUrl}/${encodeURIComponent(item.imageFile)}`
                : `https://via.placeholder.com/300x200?text=${encodeURIComponent(item.name)}`;
            
            // Create bubble object directly without intermediate variables
            return {
                type: "bubble",
                hero: {
                    type: "image",
                    url: imageUrl,
                    size: "full",
                    aspectRatio: "20:13",
                    aspectMode: "cover",
                },
                body: {
                    type: "box",
                    layout: "vertical",
                    contents: [
                        {
                            type: "text",
                            text: String(item.name || ""),
                            weight: "bold",
                            size: "xl",
                            wrap: true,
                        },
                        {
                            type: "text",
                            text: String(item.description && item.description.trim()
                                ? item.description
                                : "เมนูแนะนำ"),
                            size: "sm",
                            color: "#666666",
                            margin: "md",
                            wrap: true,
                        },
                        {
                            type: "box",
                            layout: "vertical",
                            margin: "md",
                            contents: [
                                {
                                    type: "box",
                                    layout: "baseline",
                                    contents: [
                                        {
                                            type: "text",
                                            text: String(item.price || ""),
                                            size: "xl",
                                            weight: "bold",
                                            color: "#1DB446",
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
                footer: {
                    type: "box",
                    layout: "vertical",
                    spacing: "sm",
                    contents: [
                        {
                            type: "button",
                            style: "primary",
                            height: "sm",
                            action: {
                                type: "message",
                                label: "สั่งอาหาร",
                                text: String(item.name || ""),
                            },
                            color: "#1DB446",
                        },
                    ],
                },
            };
        });

        // Clean and validate bubbles before creating flex message
        const cleanBubbles = bubbles.map(bubble => {
            // Create a clean copy by stringifying and parsing
            return JSON.parse(JSON.stringify(bubble));
        });

        const flexMessage = {
            type: "flex",
            altText: "เมนูอาหารร้าน by chana",
            contents: {
                type: "carousel",
                contents: cleanBubbles,
            },
        };

        try {
            return await getClient().replyMessage(event.replyToken, flexMessage);
        } catch (error) {
            console.error("Error sending flex message:", error);
            // Log error details from LINE (through originalError if present)
            const apiErrorData =
                (error.originalError && error.originalError.response && error.originalError.response.data) ||
                (error.response && error.response.data);
            if (apiErrorData) {
                console.error(
                    "LINE API error response:",
                    JSON.stringify(apiErrorData, null, 2)
                );
            }
            // Don't try to send error message as replyToken may already be used
            // Just log the error
            return Promise.resolve(null);
        }
    }

    // Check if user typed "เมนู" to show menu categories
    if (lowerText === "เมนู") {
        botModeUsers.delete(userId); // Exit bot mode
        
        return getClient().replyMessage(event.replyToken, {
            type: "text",
            text: "เลือกหมวดเมนูที่ต้องการดูค่ะ$$",
            emojis: [
                {
                    index: 28,
                    productId: "5ac1bfd5040ab15980c9b435",
                    emojiId: "043"
                },
                {
                    index: 29,
                    productId: "5ac1bfd5040ab15980c9b435",
                    emojiId: "225"
                }
            ],
            quickReply: {
                items: [
                    {
                        type: "action",
                        action: {
                            type: "message",
                            label: "เมนูแนะนำ",
                            text: "เมนูแนะนำ",
                        },
                    },
                    {
                        type: "action",
                        action: {
                            type: "message",
                            label: "แกง",
                            text: "แกง",
                        },
                    },
                    {
                        type: "action",
                        action: {
                            type: "message",
                            label: "ผัด",
                            text: "ผัด",
                        },
                    },
                    {
                        type: "action",
                        action: {
                            type: "message",
                            label: "ทอด",
                            text: "ทอด",
                        },
                    },
                    {
                        type: "action",
                        action: {
                            type: "message",
                            label: "ต้ม",
                            text: "ต้ม",
                        },
                    },
                    {
                        type: "action",
                        action: {
                            type: "message",
                            label: "ของว่าง",
                            text: "ของว่าง",
                        },
                    },
                    {
                        type: "action",
                        action: {
                            type: "message",
                            label: "ของหวาน",
                            text: "ของหวาน",
                        },
                    },
                  
                ],
            },
        });
    }

    // Recommended menu ("เมนูแนะนำ")
    if (lowerText === "เมนูแนะนำ") {
        botModeUsers.delete(userId);

        const imageBaseUrl = getImageBaseUrl();
        const menuFolderPath = path.join(__dirname, "../../public/menu-images");

        // ใช้ชื่อไฟล์ (ไม่มีนามสกุล) ให้ตรงกับไฟล์รูปในโฟลเดอร์
        const recommendedNames = [
            "ข้าวผัดกะปิ",
            "ข้าวน้ำพริกปลาทูปลานิน",
            "ข้าวไก่เทอริยากิ",
            "ข้าวคอหมูย่างน้ำจิ้มแจ๋ว",
        ];

        let menuItems = [];

        try {
            if (fs.existsSync(menuFolderPath)) {
                const allMenuFiles = fs.readdirSync(menuFolderPath)
                    .filter(file => {
                        const ext = file.toLowerCase();
                        return (ext.endsWith('.jpg') || ext.endsWith('.jpeg') || ext.endsWith('.png')) &&
                               file !== 'desktop.ini';
                    });

                menuItems = allMenuFiles
                    .filter(file => {
                        const menuName = file.replace(/\.(jpg|jpeg|png)$/i, '');
                        return recommendedNames.includes(menuName);
                    })
                    .map(file => ({
                        name: file.replace(/\.(jpg|jpeg|png)$/i, ''),
                        description: "เมนูแนะนำประจำร้าน",
                        price: "฿50",
                        imageFile: file,
                    }));
            }
        } catch (error) {
            console.error("Error reading menu folder (recommended):", error);
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: "ไม่พบโฟลเดอร์ menu-images กรุณาตรวจสอบ path",
            });
        }

        if (menuItems.length === 0) {
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: "ไม่พบรูปเมนูแนะนำ กรุณาตรวจสอบชื่อไฟล์รูปในโฟลเดอร์ menu-images",
            });
        }

        const flexMessage = createFlexCarousel(menuItems, imageBaseUrl, "แนะนำ");

        try {
            return await getClient().replyMessage(event.replyToken, flexMessage);
        } catch (error) {
            console.error("Error sending flex message (recommended):", error);
            const apiErrorData =
                (error.originalError && error.originalError.response && error.originalError.response.data) ||
                (error.response && error.response.data);
            if (apiErrorData) {
                console.error("LINE API error response:", JSON.stringify(apiErrorData, null, 2));
            }
            return Promise.resolve(null);
        }
    }

    // Check for menu category commands
    if (menuCategories[lowerText]) {
        botModeUsers.delete(userId); // Exit bot mode
        
        const imageBaseUrl = getImageBaseUrl();
        const menuFolderPath = path.join(__dirname, "../../public/menu-images");
        const categoryMenus = menuCategories[lowerText];
        
        let menuItems = [];
        
        try {
            if (fs.existsSync(menuFolderPath)) {
                const allMenuFiles = fs.readdirSync(menuFolderPath)
                    .filter(file => {
                        const ext = file.toLowerCase();
                        return (ext.endsWith('.jpg') || ext.endsWith('.jpeg') || ext.endsWith('.png')) &&
                               file !== 'desktop.ini';
                    });
                
                // Filter menu items that match the category
                menuItems = allMenuFiles
                    .filter(file => {
                        const menuName = file.replace(/\.(jpg|jpeg|png)$/i, '');
                        return categoryMenus.includes(menuName);
                    })
                    .map(file => ({
                        name: file.replace(/\.(jpg|jpeg|png)$/i, ''),
                        description: "",
                        price: "฿50",
                        imageFile: file,
                    }));
            }
        } catch (error) {
            console.error("Error reading menu folder:", error);
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: "ไม่พบโฟลเดอร์ menu-images กรุณาตรวจสอบ path",
            });
        }

        if (menuItems.length === 0) {
            return getClient().replyMessage(event.replyToken, {
                type: "text",
                text: `ไม่พบเมนูในหมวด${lowerText} กรุณาลองใหม่อีกครั้ง`,
            });
        }

        // ใช้รูปแบบ Flex เดียวกับคำสั่ง "flex" เพื่อให้โครงสร้างเหมือนกัน
        const bubbles = menuItems.slice(0, 10).map((item) => {
            const imageUrl = imageBaseUrl 
                ? `${imageBaseUrl}/${encodeURIComponent(item.imageFile)}`
                : `https://via.placeholder.com/300x200?text=${encodeURIComponent(item.name)}`;

            return {
                type: "bubble",
                hero: {
                    type: "image",
                    url: imageUrl,
                    size: "full",
                    aspectRatio: "20:13",
                    aspectMode: "cover",
                },
                body: {
                    type: "box",
                    layout: "vertical",
                    contents: [
                        {
                            type: "text",
                            text: String(item.name || ""),
                            weight: "bold",
                            size: "xl",
                            wrap: true,
                        },
                        {
                            type: "text",
                            text: String(item.description && item.description.trim()
                                ? item.description
                                : "เมนูแนะนำ"),
                            size: "sm",
                            color: "#666666",
                            margin: "md",
                            wrap: true,
                        },
                        {
                            type: "box",
                            layout: "vertical",
                            margin: "md",
                            contents: [
                                {
                                    type: "box",
                                    layout: "baseline",
                                    contents: [
                                        {
                                            type: "text",
                                            text: String(item.price || ""),
                                            size: "xl",
                                            weight: "bold",
                                            color: "#1DB446",
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
                footer: {
                    type: "box",
                    layout: "vertical",
                    spacing: "sm",
                    contents: [
                        {
                            type: "button",
                            style: "primary",
                            height: "sm",
                            action: {
                                type: "message",
                                label: "สั่งอาหาร",
                                text: String(item.name || ""),
                            },
                            color: "#1DB446",
                        },
                    ],
                },
            };
        });

        const cleanBubbles = bubbles.map(bubble => JSON.parse(JSON.stringify(bubble)));

        const flexMessage = {
            type: "flex",
            altText: `เมนู${lowerText} - ร้าน by chana`,
            contents: {
                type: "carousel",
                contents: cleanBubbles,
            },
        };

        try {
            return await getClient().replyMessage(event.replyToken, flexMessage);
        } catch (error) {
            console.error("Error sending flex message:", error);
            const apiErrorData =
                (error.originalError && error.originalError.response && error.originalError.response.data) ||
                (error.response && error.response.data);
            if (apiErrorData) {
                console.error(
                    "LINE API error response:",
                    JSON.stringify(apiErrorData, null, 2)
                );
            }
            return Promise.resolve(null);
        }
    }

    // If user is in bot mode, send message to Gemini
    if (botModeUsers.has(userId)) {
        const aiResponse = await chat(text);
        return getClient().replyMessage(event.replyToken, {
            type: "text",
            text: aiResponse,
        });
    }

    // For other messages, return null (no response)
    return Promise.resolve(null);
}

module.exports = {
    handleEvent
};
