import './globals.css';

export const metadata = {
  title: 'Portal de Seguimiento en Vivo',
  description: 'Seguimiento de reparaciones en tiempo real para talleres y services.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}