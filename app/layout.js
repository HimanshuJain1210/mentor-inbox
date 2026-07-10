import './globals.css';

export const metadata = {
  title: 'Mentor Inbox',
  description: 'A private line to your mentor.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
