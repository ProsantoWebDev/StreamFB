// import axios from "axios";
const axios = require('axios')
// import { spawn } from "child_process";
const {spawn} = require('child_process')

// =============== CONFIG =================
const PAGE_ID = "101875279591617";
const PAGE_ACCESS_TOKEN = "EAFpvlVqQBggBQhzekYi2jv78Oy9tvo59BDGioAZA6MW0Rb6oonkiTpU98tpxcI7qNYczifNbqwgiUAyO4a0zBrq5wKZAmZAi2ehMPZAtQkkKuQ54Nd3y8BdXPh8alNVZCh0jXPd7ZCB8gr2XfbMZCsVdLL6amHnvgMV0nFpYFFSj9ZChon6W3t4GfffeZA5EUX8Ur5ZBoTjGio38gMcEyTXZAvvJ5RuHnATSc0fZC2WUAAZDZD";
const VIDEO_PATH = "nezha2.mkv";
const TITLE = "Ne Zha 2 Full movie";
const DESCRIPTION = "Watch our movie premiere live 🎬❤️";
const GRAPH_VERSION = "v19.0";
// ========================================

// 1️⃣ Create Facebook Live
async function createLiveVideo() {
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${PAGE_ID}/live_videos`;

  const res = await axios.post(url, null, {
    params: {
      access_token: PAGE_ACCESS_TOKEN,
      title: TITLE,
      description: DESCRIPTION,
      status: "LIVE_NOW"
    }
  });

  return {
    liveId: res.data.id,
    streamUrl: res.data.stream_url
  };
}

// 2️⃣ Stream local video using FFmpeg
function streamVideo(streamUrl) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", [
      "-re",
      "-i", VIDEO_PATH,
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-maxrate", "3000k",
      "-bufsize", "6000k",
      "-pix_fmt", "yuv420p",
      "-g", "60",
      "-c:a", "aac",
      "-b:a", "128k",
      "-f", "flv",
      streamUrl
    ]);

    ffmpeg.stderr.on("data", d => {
      process.stdout.write(d);
    });

    ffmpeg.on("close", code => {
      if (code === 0) resolve();
      else reject(new Error("FFmpeg exited with code " + code));
    });
  });
}

// 3️⃣ End Live
async function endLiveVideo(liveId) {
  const url = `https://graph.facebook.com/${GRAPH_VERSION}/${liveId}`;
  await axios.post(url, null, {
    params: {
      access_token: PAGE_ACCESS_TOKEN,
      end_live_video: true
    }
  });
}

// =============== RUN =================
(async () => {
  try {
    console.log("Creating Facebook Live...");
    const { liveId, streamUrl } = await createLiveVideo();

    console.log("Streaming video...");
    await streamVideo(streamUrl);

    console.log("Ending live...");
    await endLiveVideo(liveId);

    console.log("Done ✅ Video saved on Page");
  } catch (err) {
    console.error("Error:", err.message);
  }
})();