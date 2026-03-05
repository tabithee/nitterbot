require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const Parser = require('rss-parser');
const fs = require('fs');

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

const parser = new Parser();
const STORAGE_FILE = './lastTweet.json';

// Load last posted tweet
function getLastTweet() {
    if (!fs.existsSync(STORAGE_FILE)) return null;
    return JSON.parse(fs.readFileSync(STORAGE_FILE)).lastLink;
}

// Save last posted tweet
function saveLastTweet(link) {
    fs.writeFileSync(STORAGE_FILE, JSON.stringify({ lastLink: link }));
}

async function checkTweets() {
    const time = new Date().toLocaleTimeString();
    console.log(`[${time}] Checking for new tweets...`);

    try {
        const feed = await parser.parseURL(
            `${process.env.NITTER_INSTANCE}/${process.env.TWITTER_USERNAME}/rss`
        );

        const latest = feed.items[0];

        if (!latest) {
            console.log(`[${time}] RSS loaded but no tweets were found.`);
            return;
        }

        const lastLink = getLastTweet();

        if (latest.link === lastLink) {
            console.log(`[${time}] No new tweets.`);
            return;
        }

        const fxLink = latest.link
            .replace("nitter.net", "fxtwitter.com")
            .replace("x.com", "fxtwitter.com");

        const channel = await client.channels.fetch(process.env.CHANNEL_ID);

        await channel.send(`🐦 New Tweet:\n${fxLink}`);

        saveLastTweet(latest.link);

        console.log(`[${time}] Posted new tweet: ${fxLink}`);

    } catch (err) {
        console.log(`[${time}] RSS error: ${err.message}`);
    }
}

client.once('ready', () => {
    console.log(`Logged in as ${client.user.tag}`);
    console.log("Tweet watcher started.");

    checkTweets(); // run immediately
    setInterval(checkTweets, 15000); // check every 60 seconds
});

client.login(process.env.DISCORD_TOKEN);