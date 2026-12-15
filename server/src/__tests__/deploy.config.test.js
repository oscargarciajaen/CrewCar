import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../../../');

describe('Configuración de despliegue (Issue 5)', () => {
  describe('server/package.json', () => {
    const pkg = JSON.parse(readFileSync(path.join(root, 'server/package.json'), 'utf8'));

    it('define el script "start" para arrancar la API en producción (Render)', () => {
      expect(pkg.scripts).toHaveProperty('start');
      expect(pkg.scripts.start).toBe('node src/server.js');
    });

    it('incluye la dependencia jsonwebtoken requerida por los controladores de auth', () => {
      expect(pkg.dependencies).toHaveProperty('jsonwebtoken');
    });
  });

  describe('client/vercel.json', () => {
    const vercel = JSON.parse(readFileSync(path.join(root, 'client/vercel.json'), 'utf8'));

    it('configura el build de Vite con output en dist/', () => {
      expect(vercel.buildCommand).toBe('npm run build');
      expect(vercel.outputDirectory).toBe('dist');
      expect(vercel.framework).toBe('vite');
    });

    it('redirige todas las rutas a index.html (SPA de React Router)', () => {
      const spaRoute = vercel.routes.find(
        (r) => r.src === '/(.*)' && r.dest === '/index.html'
      );
      expect(spaRoute).toBeDefined();
    });
  });

  describe('render.yaml', () => {
    const renderYaml = readFileSync(path.join(root, 'render.yaml'), 'utf8');

    it('define un servicio web Node en el directorio server/', () => {
      expect(renderYaml).toContain('rootDir: server/');
      expect(renderYaml).toContain('env: node');
      expect(renderYaml).toContain('type: web');
    });

    it('arranca la API con npm start', () => {
      expect(renderYaml).toContain('startCommand: npm start');
    });

    it('declara la variable de entorno MONGODB_URI para Atlas', () => {
      expect(renderYaml).toContain('MONGODB_URI');
    });
  });
});
