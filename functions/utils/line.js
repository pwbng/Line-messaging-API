const line = require("@line/bot-sdk");

const config = {
    channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN,
    channelSecret: process.env.CHANNEL_SECRET,
};

let client;
const getClient = () => {
    if (!client) {
        if (!config.channelAccessToken || !config.channelSecret) {
            config.channelAccessToken = process.env.CHANNEL_ACCESS_TOKEN;
            config.channelSecret = process.env.CHANNEL_SECRET;

            if (!config.channelAccessToken || !config.channelSecret) {
                // Warning only, handled in webhook
                console.warn("CHANNEL_ACCESS_TOKEN or CHANNEL_SECRET missing from env");
            }
        }
        client = new line.Client(config);
    }
    return client;
};

module.exports = {
    config,
    getClient,
    line // Export line sdk for signature validation
};
