import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth';
import { accountsRouter } from './routes/accounts';
import { transactionsRouter } from './routes/transactions';
import { budgetsRouter } from './routes/budgets';
import { alertsRouter } from './routes/alerts';
import { categoriesRouter } from './routes/categories';
import { dashboardRouter } from './routes/dashboard';
import { simulationRouter } from './routes/simulation';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());

// Routes
app.use('/api/auth', authRouter);
app.use('/api/accounts', accountsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/budgets', budgetsRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/simulation', simulationRouter);

app.get('/api/health', (_, res) => res.json({ status: 'ok', version: '1.0.0' }));

app.listen(PORT, () => {
  console.log(`🚀 FinFlow API démarrée sur http://localhost:${PORT}`);
});

export default app;
