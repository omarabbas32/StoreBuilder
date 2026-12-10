const multer = require('multer');
const AppError = require('../utils/AppError');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 10,
        fields: 0,
        parts: 11,
    },
    fileFilter(req, file, callback) {
        if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.mimetype)) {
            return callback(new AppError('Only JPEG, PNG, and WebP images are supported', 415));
        }
        callback(null, true);
    }
});

const uploadMultipleImages = upload.array('images', 10);
module.exports = { upload, uploadMultipleImages };
