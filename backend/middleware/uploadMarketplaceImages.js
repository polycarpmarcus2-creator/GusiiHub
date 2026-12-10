import multer from 'multer';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 2 },
    fileFilter: (req, file, callback) => {
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) callback(null, true);
        else callback(new Error('INVALID_FILE_TYPE'));
    }
});

export function uploadMarketplaceImages(req, res, next) {
    upload.array('images', 2)(req, res, error => {
        if (!error) return next();
        if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Each photo must be 5 MB or smaller.' });
        if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') return res.status(413).json({ error: 'You can upload at most two photos.' });
        if (error.message === 'INVALID_FILE_TYPE') return res.status(415).json({ error: 'Only JPG, PNG, and WebP photos are allowed.' });
        return res.status(400).json({ error: 'Could not read the uploaded photos.' });
    });
}
