import multer from 'multer';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp'];

        if (allowed.includes(file.mimetype)) {
            callback(null, true);
        } else {
            callback(new Error('INVALID_FILE_TYPE'));
        }
    }
});

export function uploadImage(req, res, next) {
    upload.single('image')(req, res, (error) => {
        if (!error) {
            return next();
        }

        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ error: 'Image must be 5 MB or smaller' });
        }

        if (error.message === 'INVALID_FILE_TYPE') {
            return res.status(415).json({ error: 'Only jpg, png and webp images are allowed' });
        }

        console.log('Upload error:', error.message);
        res.status(400).json({ error: 'Could not read the uploaded image' });
    });
}