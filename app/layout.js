import "./globals.css";

export const metadata = {
  title: "Skycast | Weather & Assistant",
  description: "Current weather conditions and a helpful weather assistant.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
