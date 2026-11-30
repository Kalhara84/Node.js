import express from 'express';
import cors from 'cors';
import { networkInterfaces } from 'node:os';
import routes from './routes';
import { notFound, errorHandler, requestLogger } from './middleware';

const app = express();
app.use(requestLogger);

// Enable CORS for frontend requests
// Build allowed CORS origins from FRONTEND_URL (comma-separated) plus local/network port 3000
const configuredOrigins = (process.env.FRONTEND_URL ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const networkOrigins = Object.values(networkInterfaces())
    .flat()
    .filter((net): net is NonNullable<typeof net> => !!net && net.family === 'IPv4' && !net.internal)
    .map((net) => `http://${net.address}:3000`);

const allowedOrigins = new Set([
    ...configuredOrigins,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...networkOrigins,
]);

// Enable CORS for local, network, and configured public frontend origins
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.has('*') || allowedOrigins.has(origin)) {
            callback(null, true);
            return;
        }
        callback(null, false);
    },
}));

// Parse incoming JSON payloads
app.use(express.json({ limit: '1mb' }));

// Health-check root endpoint
app.get('/', (_req, res) => {
    res.send('Payroll API is running');
});

// Mount application API routes under /api
app.use('/api', routes);

// 404 handler for unknown endpoints
app.use(notFound);

// Global error handler middleware
app.use(errorHandler);

export default app;
