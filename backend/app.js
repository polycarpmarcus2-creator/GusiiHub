import express from 'express';
import cors from 'cors';
import pool from './config/db.js';
import routes from './routes/index.js';

const app = express();

app.use(cors());
app.use(express.json());



app.get('/', (req, res) => {
    res.json({ message: 'GusiiHub API is running' });
});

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
