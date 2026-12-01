import { useEffect, useState } from 'react';

export default function App() {
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState('Consultando la API...');

  useEffect(() => {
    let ignorar = false;

    async function consultarSalud() {
      try {
        const res = await fetch('/api/health');
        if (!ignorar) {
          if (res.ok) {
            setMensaje('La API responde y MongoDB también.');
          } else {
            setMensaje('La API responde, pero MongoDB no está disponible.');
          }
        }
      } catch {
        if (!ignorar) {
          setMensaje('No se ha podido consultar la API.');
        }
      } finally {
        if (!ignorar) {
          setCargando(false);
        }
      }
    }

    consultarSalud();
    return () => {
      ignorar = true;
    };
  }, []);

  return (
    <main>
      <h1>CrewCar</h1>
      <p>Recambios de coche, técnicos y seguros.</p>
      <p data-testid="mensaje-api">{cargando ? 'Consultando la API...' : mensaje}</p>
    </main>
  );
}
