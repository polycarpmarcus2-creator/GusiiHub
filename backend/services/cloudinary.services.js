import { cloudinary, isConfigured } from '../config/cloudinary.js';

export function isStorageConfigured() {
    return isConfigured;
}

export function uploadImageBuffer(buffer, folder) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder, resource_type: 'image' },
            (error, result) => {
                if (error) {
                    return reject(error);
                }
                resolve({ url: result.secure_url, publicId: result.public_id });
            }
        );

        stream.end(buffer);
    });
}

export async function deleteImage(publicId) {
    if (!isConfigured || !publicId) return;
    await cloudinary.uploader.destroy(publicId);
}