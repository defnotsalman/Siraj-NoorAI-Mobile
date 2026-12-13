import express from "express";
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MANIFEST_FILE = path.join(__dirname, '..', 'output', 'stories-manifest.json');

const router = express.Router();
const SAFE_ID = /^[A-Za-z0-9_-]+$/;
let manifestCache = null;
async function loadManifest() {
  if (!manifestCache && await fs.pathExists(MANIFEST_FILE)) {
    manifestCache = await fs.readJson(MANIFEST_FILE);
  }
  return manifestCache;
}

router.get("/", async (req, res) => {
  try {
    const manifest = await loadManifest();
    if (manifest) {
      const audioDir = path.join(__dirname, '..', 'output', 'audio');
      const enriched = await Promise.all(manifest.map(async (s) => ({
        ...s,
        hasAudio: await fs.pathExists(path.join(audioDir, `${s.id}.mp3`)),
        hasTiming: await fs.pathExists(path.join(audioDir, `${s.id}-timing.json`)),
      })));
      res.set('Cache-Control', 'public, max-age=300');
      res.json(enriched);
    } else {
      res.json([]);
    }
  } catch (error) {
    console.error("Error reading manifest:", error);
    res.status(500).json({ error: "Failed to load stories" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const manifest = await loadManifest();
    if (manifest) {
      const story = manifest.find(s => s.id === req.params.id);
      if (story) {
        const indexFile = path.join(__dirname, '..', 'output', 'stories-index', `${story.slug}.json`);
        if (await fs.pathExists(indexFile)) {
          const storyData = await fs.readJson(indexFile);
          res.json({ 
            ...story, 
            content: storyData.fullText,
            englishContent: storyData.englishContent,
            englishTitle: storyData.englishTitle,
            urduTitle: storyData.urduTitle || story.urduTitle
          });
        } else {
          res.json(story);
        }
      } else {
        res.status(404).json({ error: "Story not found" });
      }
    } else {
      res.status(404).json({ error: "Story not found" });
    }
  } catch (error) {
    console.error("Error reading manifest:", error);
    res.status(500).json({ error: "Failed to load story" });
  }
});

router.get("/:id/audio", async (req, res) => {
  if (!SAFE_ID.test(req.params.id)) return res.status(400).json({ error: "Invalid story id" });
  try {
    const audioPath = path.join(__dirname, '..', 'output', 'audio', `${req.params.id}.mp3`);
    
    if (!await fs.pathExists(audioPath)) {
      return res.status(404).json({ error: "Audio for this story isn't ready yet." });
    }

    const stat = await fs.stat(audioPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (!m || (m[1] === '' && m[2] === '')) {
        res.set('Content-Range', `bytes */${fileSize}`);
        return res.status(416).json({ error: "Range not satisfiable" });
      }
      let start, end;
      if (m[1] === '') { // suffix range: last N bytes
        const suffix = parseInt(m[2], 10);
        if (!suffix) { res.set('Content-Range', `bytes */${fileSize}`); return res.status(416).json({ error: "Range not satisfiable" }); }
        start = Math.max(0, fileSize - suffix);
        end = fileSize - 1;
      } else {
        start = parseInt(m[1], 10);
        end = m[2] ? Math.min(parseInt(m[2], 10), fileSize - 1) : fileSize - 1;
      }
      if (start >= fileSize || start > end) {
        res.set('Content-Range', `bytes */${fileSize}`);
        return res.status(416).json({ error: "Range not satisfiable" });
      }

      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(audioPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'audio/mpeg',
      };

      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': 'audio/mpeg',
      };
      res.writeHead(200, head);
      fs.createReadStream(audioPath).pipe(res);
    }
  } catch (error) {
    console.error("Error streaming audio:", error);
    res.status(500).json({ error: "Failed to stream audio" });
  }
});

router.get("/:id/timing", async (req, res) => {
  if (!SAFE_ID.test(req.params.id)) return res.status(400).json({ error: "Invalid story id" });
  try {
    const timingPath = path.join(__dirname, '..', 'output', 'audio', `${req.params.id}-timing.json`);
    
    if (!await fs.pathExists(timingPath)) {
      return res.status(404).json({ error: "Timing data for this story isn't ready yet." });
    }

    const timingData = await fs.readJson(timingPath);
    res.json(timingData);
  } catch (error) {
    console.error("Error sending timing data:", error);
    res.status(500).json({ error: "Failed to load timing data" });
  }
});

export default router;
