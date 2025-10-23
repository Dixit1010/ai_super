// utils/livekitClient.js
const { connect } = require('livekit-client');
require('dotenv').config();

const LIVEKIT_URL = process.env.LIVEKIT_URL;
const API_KEY = process.env.LIVEKIT_API_KEY;
const API_SECRET = process.env.LIVEKIT_API_SECRET;

const initLiveKit = async () => {
  const room = await connect(LIVEKIT_URL, {
    apiKey: API_KEY,
    apiSecret: API_SECRET,
    name: 'AI_Agent', // optional username
  });
  console.log('Connected to LiveKit room:', room.name);
  return room;
};

module.exports = initLiveKit;
