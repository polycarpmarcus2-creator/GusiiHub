import multer from 'multer';

const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { files: 8, fileSize: 1024 * 1024, fieldSize: 16 * 1024 },
    fileFilter: (req, file, callback) => {
        if (!allowed.has(file.mimetype)) return callback(new Error('File format not allowed'));
        callback(null, true);
    }
});

export function missionFrames(req, res, next) {
    upload.array('frames', 8)(req, res, error => {
        if (!error) return next();
        if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Each extracted frame must be 1 MB or smaller' });
        if (error.code === 'LIMIT_FILE_COUNT') return res.status(413).json({ error: 'Choose up to 8 video frames' });
        if (error.message === 'File format not allowed') return res.status(415).json({ error: 'Frames must be jpg, png or webp images' });
        console.warn('[Mission frames] Upload rejected:', error.message);
        return res.status(400).json({ error: 'Could not read the video frames' });
    });
}
