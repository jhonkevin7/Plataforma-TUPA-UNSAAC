require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./models');

const PORT = process.env.PORT || 4000;

async function iniciar() {
  try {
    const produccion = process.env.NODE_ENV === 'production';
    if (produccion) {
      for (const key of ['DB_HOST','DB_PORT','DB_USER','DB_PASSWORD','DB_NAME']) {
        if (!process.env[key]) throw new Error('Falta ' + key);
      }
      if ((process.env.JWT_SECRET || '').trim().length < 32) throw new Error('Revisa JWT_SECRET (mínimo 32 caracteres).');
    }
    await sequelize.authenticate();
    console.log('✅ Conexión a MySQL establecida.');

    // Crear tablas ausentes sin reconstruir las existentes.
    await sequelize.sync();
    await require('./migrations/dependenciaActiva')(sequelize);
    await require('./migrations/versionSesion')(sequelize);
    if (produccion) await require('./seed/inicializar')(process.env);
    console.log('✅ Modelos sincronizados con la base de datos.');

    app.listen(PORT, () => {
      console.log(`🚀 API PLADDES escuchando en http://localhost:${PORT}`);
      console.log(`   Prueba: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('❌ No se pudo iniciar el servidor:', err.message);
    console.error('   Verifica que MySQL esté corriendo y que .env tenga los datos correctos.');
    process.exit(1);
  }
}

iniciar();
