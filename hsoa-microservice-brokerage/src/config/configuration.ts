export default () => ({
  service: {
    port: parseInt(process.env.PORT!, 10) || 3000,
  },
  database: {
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT!, 10) || 5432,
    name: process.env.DATABASE_NAME || 'hsoa_db',
    schema: process.env.DATABASE_SCHEMA || 'brokerage',
    user: process.env.DATABASE_USER || 'admin',
    password: process.env.DATABASE_PASSWORD || 'admin',
    ssl: process.env.DATABASE_SSL === 'true',
  },
});
