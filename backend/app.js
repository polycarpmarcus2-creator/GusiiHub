import express from 'express';
import cors from 'cors';
import pool from './config/db.js';
import routes from './routes/index.js';
import { requireCronSecret } from './middleware/requireCronSecret.js';

const app = express();
app.set('trust proxy', 1);

app.use(cors());
app.use(express.json());



app.get('/', (req, res) => {
    res.json({ message: 'GusiiHub API is running' });
});

function sendHealthStatus(req, res) {
    res.set('Cache-Control', 'no-store');
    res.json({ status: 'ok', service: 'GusiiHub', timestamp: new Date().toISOString() });
}

// Public readiness probe for Render's own health-check setting.
app.get('/api/health', sendHealthStatus);

// Authenticated endpoint for an external cron/uptime service to ping.
app.get('/api/cron/health', requireCronSecret, sendHealthStatus);

app.get('/api/test-db', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json(result.rows[0]);
    } catch (error) {
        console.log('Database error:', error.message);
        res.status(500).json({ error: 'Could not connect to the database' });
    }
});

app.use('/api', routes);

export default app;
