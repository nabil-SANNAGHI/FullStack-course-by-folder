import type { ReactNode } from "react";

export default function RootLayout({
  children,
  modal,
}: {
  children: ReactNode;
  modal: ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
        <aside>{modal}</aside>
      </body>
    </html>
  );
}
