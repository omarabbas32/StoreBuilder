const cloudinary = require('../config/cloudinary');
const AppError = require('../utils/AppError');

const uploadTimeout = 15000;

/**
 * UploadService - File upload management for Cloudinary
 */
class UploadService {
    /**
     * Upload buffer to Cloudinary (used for AI generated images)
     */
    async uploadBuffer(buffer, folder = 'storely/ai-generated', contentType = 'image/png', options = {}) {
        const { cloud_name, api_key, api_secret } = cloudinary.config();
        if (!cloud_name || !api_key || !api_secret) {
            throw new AppError('Image storage is unavailable', 503);
        }

        try {
            const base64 = buffer.toString('base64');
            const dataUrl = `data:${contentType};base64,${base64}`;
            const result = await cloudinary.uploader.upload(dataUrl, {
                folder,
                resource_type: 'image',
                timeout: uploadTimeout,
                ...options
            });
            return {
                url: result.secure_url,
                publicId: result.public_id,
                size: result.bytes,
                format: result.format
            };
        } catch (error) {
            const timedOut = error.http_code === 499 || error.code === 'ETIMEDOUT';
            console.error('[UploadService] Cloudinary upload failed', {
                status: error.http_code,
                code: error.code
            });
            throw new AppError(timedOut ? 'Image storage timed out. Please try again.' : 'Image storage could not accept the upload.', timedOut ? 504 : 502);
        }
    }

    /**
     * Upload a validated multipart file.
     */
    async uploadFile(file) {
        if (!file) {
            throw new AppError('No file provided', 400);
        }

        const result = await this.uploadBuffer(file.buffer, 'storely/products', file.mimetype, {
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            transformation: [{ width: 1000, height: 1000, crop: 'limit' }]
        });
        return {
            ...result,
            originalName: file.originalname,
            format: file.mimetype
        };
    }

    /**
     * Process multiple uploaded files
     */
    async uploadMultiple(files) {
        if (!files || files.length === 0) {
            throw new AppError('No files provided', 400);
        }

        const results = await Promise.allSettled(files.map(file => this.uploadFile(file)));
        const failed = results.find(result => result.status === 'rejected');
        if (failed) {
            for (const result of results) {
                if (result.status === 'fulfilled') {
                    this.discardUploadedFile(result.value.publicId);
                }
            }
            throw failed.reason;
        }
        return results.map(result => result.value);
    }

    discardUploadedFile(publicId) {
        cloudinary.uploader.destroy(publicId, { timeout: uploadTimeout })
            .catch(() => console.error('[UploadService] Failed to clean up a newly uploaded file'));
    }

    /**
     * Delete file from cloud storage
     */
    async deleteFile(publicId) {
        if (!publicId) {
            throw new AppError('Public ID required', 400);
        }

        // TODO: Implement Cloudinary delete
        // await this.cloudinary.uploader.destroy(publicId);

        return {
            success: true,
            message: 'File deleted successfully'
        };
    }

    /**
     * Get file metadata
     */
    async getFileInfo(publicId) {
        // TODO: Get file info from Cloudinary
        // const resource = await this.cloudinary.api.resource(publicId);

        return {
            publicId,
            url: `https://res.cloudinary.com/.../${publicId}`,
            format: 'jpg',
            size: 0
        };
    }
}

module.exports = UploadService;
