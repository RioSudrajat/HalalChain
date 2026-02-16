import "./globals.css";
import { Web3Provider } from "@/context/Web3Context";
import { ToastProvider } from "@/components/Toast";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "HalalChain - Decentralized Halal Certification",
  description: "Sistem pelacakan sertifikasi halal terdesentralisasi berbasis Blockchain yang menjamin integritas data dan transparansi.",
  keywords: "halal, certification, blockchain, IPFS, polygon, decentralized",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <Web3Provider>
          <ToastProvider>
            <div className="app-container">
              <Navbar />
              <main className="main-content">
                {children}
              </main>
            </div>
          </ToastProvider>
        </Web3Provider>
      </body>
    </html>
  );
}
