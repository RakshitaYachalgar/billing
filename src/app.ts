import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import healthRoutes from './routes/index';

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('tiny'));

app.use('/', healthRoutes);

export default app;
