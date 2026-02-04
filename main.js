import axios from "axios";
import ffmpeg from "fluent-ffmpeg";
import ffmpegStatic from "ffmpeg-static";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
// const axios = require('axios')
// const ffmpeg = require('fluent-ffmpeg')
// const ffmpegStatic = require('ffmpeg-static')
// const {fileURLToPath} = require('url')
// const {dirname, join} = require('path')

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Set FFmpeg path for fluent-ffmpeg
ffmpeg.setFfmpegPath(ffmpegStatic);

// =============== CONFIG ================= 
const PAGE_ID = ""
const PAGE_ACCESS_TOKEN = ""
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

  console.log("✅ Live created. ID:", res.data.id);
  
  return {
    liveId: res.data.id,
    streamUrl: res.data.stream_url
  };
}

// 2️⃣ Stream using fluent-ffmpeg
function streamVideo(streamUrl) {
  return new Promise((resolve, reject) => {
    console.log("🚀 Starting stream to Facebook...");
    
    ffmpeg(VIDEO_PATH)
      .inputOptions(['-re'])
      .videoCodec('libx264')
      .videoBitrate('3000k')
      .outputOptions([
        '-preset veryfast',
        '-maxrate 3000k',
        '-bufsize 6000k',
        '-pix_fmt yuv420p',
        '-g 60',
        '-r 30'
      ])
      .audioCodec('aac')
      .audioBitrate('128k')
      .audioFrequency(44100)
      .format('flv')
      .output(streamUrl)
      .on('start', (commandLine) => {
        console.log('📝 FFmpeg command:', commandLine);
      })
      .on('progress', (progress) => {
        if (progress.percent) {
          process.stdout.write(`\r📊 Progress: ${progress.percent.toFixed(2)}%`);
        }
      })
      .on('end', () => {
        console.log('\n✅ Stream completed successfully!');
        resolve();
      })
      .on('error', (err) => {
        console.error('\n❌ FFmpeg error:', err.message);
        reject(err);
      })
      .run();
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
  console.log("✅ Live ended successfully");
}

// =============== RUN =================
(async () => {
  try {
    console.log("🎥 Starting Facebook Live Stream");
    
    console.log("\n1️⃣ Creating Facebook Live...");
    const { liveId, streamUrl } = await createLiveVideo();

    console.log("\n2️⃣ Streaming video to Facebook...");
    await streamVideo(streamUrl);

    console.log("\n3️⃣ Ending live stream...");
    await endLiveVideo(liveId);

    console.log("\n✅ Stream completed! Video saved on Page");
    
  } catch (err) {
    console.error("\n❌ Error:", err.message);
    process.exit(1);
  }
})();