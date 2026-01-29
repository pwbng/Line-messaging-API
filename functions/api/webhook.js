const { onRequest } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const { config, line } = require("../utils/line");
const { handleEvent } = require("../msg/handler");

exports.webhook = onRequest(async (req, res) => {
    if (req.method !== "POST") {
        return res.status(405).send("Method Not Allowed");
    }

    const signature = req.get("x-line-signature");
    const currentChannelSecret = config.channelSecret || process.env.CHANNEL_SECRET;

    if (!currentChannelSecret) {
        logger.error("CHANNEL_SECRET is not set.");
        return res.status(500).send("Server configuration error: CHANNEL_SECRET missing");
    }

    try {
        if (!line.validateSignature(req.rawBody, currentChannelSecret, signature)) {
            logger.error("Invalid Signature");
            return res.status(403).send("Invalid Signature");
        }
    } catch (err) {
        logger.error("Error validating signature", err);
        return res.status(500).send("Error validating signature");
    }

    const events = req.body.events;

    if (!events || events.length === 0) {
        return res.status(200).send("OK");
    }

    try {
        const results = await Promise.all(events.map((event) => handleEvent(event)));
        return res.status(200).json(results);
    } catch (err) {
        logger.error("Error handling events", err);
        return res.status(500).send("Error handling events");
    }
});
