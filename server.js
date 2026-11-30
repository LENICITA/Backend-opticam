import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger.js';
import userRoutes from './routes/userRoutes.js';
import authRoutes from './routes/authRoutes.js';
import inventarioRoutes from './routes/inventarioRoutes.js';
import chatbotRoutes from './routes/chatbotRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import distribucionRoutes from './routes/distribucionRoutes.js';
import pagosRoutes from './routes/PagosRoutes.js';
import formulaRoutes from './routes/formulaRoutes.js';
import pedidoRoutes from './routes/pedidoRoutes.js';
import sequelize from './config/database.js';
import contactoRoutes from './routes/contactoRoutes.js';

dotenv.config();

const app = express();

app.disable('x-powered-by');

// Detrás del proxy de Vercel: req.protocol devuelve 'https' y req.ip la IP real
app.set('trust proxy', 1);

const PORT = process.env.PORT || 5000;

const corsOptions = {
  origin: true, // TODO producción: limitar a tu frontend (https://frontend-opticam.vercel.app)
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// ⚠️ Webhook de Bold: parser propio. Debe ir ANTES del express.json() general.
// - type: () => true  → parsea el body sin importar el Content-Type que envíe Bold
// - verify            → guarda el body crudo (req.rawBody), necesario para validar la firma
app.use(
  '/api/pagos/webhook',
  express.json({
    type: () => true,
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    }
  })
);

// Middlewares generales (saltan el webhook porque su body ya fue parseado)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Documentación Swagger
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Óptica Balamb API'
}));

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', userRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/reportes', reportRoutes);
app.use('/api/distribucion', distribucionRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/api/formulas', formulaRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/contacto', contactoRoutes);

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Servidor funcionando correctamente',
    timestamp: new Date().toISOString()
  });
});

export default app;

// Si estamos en local (no en Vercel), levantamos el servidor normal
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, '0.0.0.0', async () => {
    try {
      await sequelize.authenticate();
      console.log('Conexión a la base de datos establecida');
      console.log(`Servidor corriendo en el puerto ${PORT}`);
    } catch (error) {
      console.error('Error al conectar a la base de datos:', error);
    }
  });
}
