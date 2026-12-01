import mongoose from 'mongoose';

const uri = process.env.MONGODB_URI;
const port = Number(process.env.PORT) || 3000;

async function connect() {
  if (!uri) {
    console.error('Falta la variable de entorno MONGODB_URI. Revisa server/.env');
    process.exit(1);
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log('MongoDB connected');
  } catch (error) {
    console.error('Error conectando a MongoDB:', error.message);
    process.exit(1);
  }
}

export { uri, port, connect };
