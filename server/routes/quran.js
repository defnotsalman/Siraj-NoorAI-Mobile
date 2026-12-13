import express from 'express';
import multer from 'multer';
import { getManifest, getSurah, gradeRecitation, proxyAudio } from '../controllers/quranController.js';

// Setup multer for temporary audio file storage
const upload = multer({ dest: 'temp_audio/', limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

const router = express.Router();

router.get('/surahs', getManifest);
router.get('/surah/:number', getSurah);
router.get('/audio', proxyAudio);
router.post('/practice', upload.single('audio'), gradeRecitation);

export default router;
