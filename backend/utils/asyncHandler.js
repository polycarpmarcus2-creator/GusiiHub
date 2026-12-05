export function asyncHandler(handler) {
    return async function (req, res, next) {
        try {
            await handler(req, res, next);
        } catch (error) {
            console.log(`Error in ${req.method} ${req.originalUrl}:`, error.message);
            res.status(500).json({ error: 'Something went wrong on the server' });
        }
    };
}