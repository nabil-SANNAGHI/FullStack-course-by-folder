import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SearchDialog } from "@/components/SearchDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BOOK_TITLE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: BOOK_TITLE, template: `%s · ${BOOK_TITLE}` },
  description:
    "A complete course-book for senior full-stack developers: JavaScript, TypeScript, " +
    "React, Next.js, Node.js, databases, security, system design and testing.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#16181d" },
  ],
};

// Runs before first paint, so a saved theme never flashes the other one.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden="true">
              SF
            </span>
            <span className="brand-text">
              <span className="brand-title">Senior Full-Stack Developer</span>
              <span className="brand-sub">The Complete Course</span>
            </span>
          </Link>
          <nav className="site-nav" aria-label="Site">
            <Link href="/">Contents</Link>
            <Link href="/glossary/">Glossary</Link>
            <SearchDialog />
            <ThemeToggle />
          </nav>
        </header>
        {children}
        <footer className="site-footer">
          <p>
            {BOOK_TITLE}. Every code example in this book was run; its output is real.
          </p>
        </footer>
      </body>
    </html>
  );
}
