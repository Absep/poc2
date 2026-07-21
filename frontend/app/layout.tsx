import "./globals.css";

export const metadata = {
  title: "Venture Round Dilution Lab",
  description: "Capital Formation Terminal Layer",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-[#030712]">
      <body className="bg-[#030712] text-gray-100 antialiased selection:bg-[#38bdf8]/30 selection:text-[#38bdf8]">
        {children}
      </body>
    </html>
  );
}