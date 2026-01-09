import { Command } from '../lib/index.js';
import config from '../config.js';
import express from 'express';

const app = express();
app.get('/', (req, res) => res.send('Pikachu Online'));
app.listen(process.env.PORT || 10000);

const aiStatus = {};
const muadeDB = { status: {}, harem: {}, spawns: {} };
const GROQ_KEY = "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";
const BOT_NAME = "PIKACHU";
const DEV = "Seonghoon";

Command({ pattern: 'menu', type: 'main' }, async (message) => {
    if (config.REACT) await message.react('🃏');
    const list = `⚡ *${BOT_NAME} MENU* ⚡\n\n*Dev:* ${DEV}\n\n*ADMIN:* add, kick, promote, demote, tagall, mute, unmute\n*OWNER:* setprefix, block, unblock, leave\n*DOWNLOAD:* song, video, yts, ig, tiktok\n*STICKER:* sticker, sp, steal, toimg\n*AI:* ai on, ai off, ai [query]\n*GAME:* muade on, muade ws, muade harem\n*UTIL:* ping, alive, runtime`;
    return await message.reply(list);
});

Command({ pattern: 'kick', fromMe: true, type: 'admin' }, async (message) => {
    let jid = message.quoted ? message.quoted.jid : message.mention[0];
    if (!jid) return await message.reply('Tag or reply to someone');
    await message.client.groupParticipantsUpdate(message.jid, [jid], 'remove');
});

Command({ pattern: 'promote', fromMe: true, type: 'admin' }, async (message) => {
    let jid = message.quoted ? message.quoted.jid : message.mention[0];
    await message.client.groupParticipantsUpdate(message.jid, [jid], 'promote');
});

Command({ pattern: 'demote', fromMe: true, type: 'admin' }, async (message) => {
    let jid = message.quoted ? message.quoted.jid : message.mention[0];
    await message.client.groupParticipantsUpdate(message.jid, [jid], 'demote');
});

Command({ pattern: 'mute', fromMe: true, type: 'admin' }, async (message) => {
    await message.client.groupSettingUpdate(message.jid, 'announcement');
    return await message.reply('Group Muted 🃏');
});

Command({ pattern: 'unmute', fromMe: true, type: 'admin' }, async (message) => {
    await message.client.groupSettingUpdate(message.jid, 'not_announcement');
    return await message.reply('Group Unmuted 🃏');
});

Command({ pattern: 'tagall ?(.*)', type: 'admin' }, async (message, match) => {
    const group = await message.client.groupMetadata(message.jid);
    let msg = `📢 *Attention Everyone*\n\n${match || ''}\n\n`;
    group.participants.forEach(p => msg += `@${p.id.split('@')[0]} `);
    return await message.send(msg, { mentions: group.participants.map(p => p.id) });
});

Command({ pattern: 'block', fromMe: true, type: 'owner' }, async (message) => {
    let jid = message.quoted ? message.quoted.jid : message.mention[0];
    await message.client.updateBlockStatus(jid, 'block');
});

Command({ pattern: 'leave', fromMe: true, type: 'owner' }, async (message) => {
    await message.reply('Goodbye! 🃏');
    return await message.client.groupLeave(message.jid);
});

Command({ pattern: 'song ?(.*)', type: 'download' }, async (message, match) => {
    if (!match) return await message.reply('Search?');
    const res = await fetch(`https://api.maher-zubair.tech/download/ytmp3?url=${encodeURIComponent(match)}`);
    const data = await res.json();
    return await message.send(data.result.url, { type: 'audio' });
});

Command({ pattern: 'yts ?(.*)', type: 'search' }, async (message, match) => {
    const res = await fetch(`https://api.maher-zubair.tech/search/yt?q=${encodeURIComponent(match)}`);
    const data = await res.json();
    let txt = `🔎 *Youtube Results*\n\n`;
    data.result.slice(0, 5).forEach(v => txt += `*${v.title}*\n${v.url}\n\n`);
    return await message.reply(txt);
});

Command({ pattern: 'sticker', type: 'sticker' }, async (message) => {
    if (!message.quoted) return await message.reply('Reply to media');
    const buff = await message.quoted.download();
    return await message.send(buff, { type: 'sticker', packname: DEV, author: BOT_NAME });
});

Command({ pattern: 'sp', type: 'sticker' }, async (message) => {
    if (config.REACT) await message.react('🃏');
    for (let i = 0; i < 3; i++) {
        const res = await fetch(`https://nekos.best/api/v2/smile`);
        const data = await res.json();
        await message.send(data.results[0].url, { type: 'sticker', packname: DEV, author: BOT_NAME });
        await new Promise(r => setTimeout(r, 1000));
    }
});

Command({ pattern: 'ai ?(.*)', type: 'ai' }, async (message, match) => {
    const input = (match || "").toLowerCase();
    if (input === 'on') { aiStatus[message.jid] = true; return await message.reply('AI Listening 🃏'); }
    if (input === 'off') { delete aiStatus[message.jid]; return await message.reply('AI Off.'); }
    if (match) return await message.reply(await getGroqResponse(match));
});

Command({ on: 'text', fromMe: false }, async (message) => {
    const text = (message.text || message.body || "").trim();
    if (aiStatus[message.jid] && text && !text.startsWith(config.PREFIX)) {
        const res = await getGroqResponse(text);
        if (res) {
            if (config.REACT) await message.react('🃏');
            await message.reply(res);
        }
    }
});

async function getGroqResponse(p) {
    try {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: { "Authorization": `Bearer ${GROQ_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages: [{ role: "user", content: p }] })
        });
        const d = await res.json();
        return d.choices[0].message.content;
    } catch (e) { return null; }
}
