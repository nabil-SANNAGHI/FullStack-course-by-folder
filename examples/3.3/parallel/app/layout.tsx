import type { ReactNode } from "react";

export default function RootLayout({
  children,
  team,
}: {
  children: ReactNode;
  team: ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
        <aside>{team}</aside>
      </body>
    </html>
  );
}
