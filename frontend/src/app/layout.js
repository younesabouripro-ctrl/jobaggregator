import { ClerkProvider } from '@clerk/nextjs';
import Providers from "./providers";
import "./globals.css";

export const metadata = {
  title: "JobAggregator | Votre Portail d'Offres Tech",
  description: "Plateforme d'agrégation d'offres tech",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html lang="fr">
        <body className="antialiased">
          <Providers>{children}</Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}