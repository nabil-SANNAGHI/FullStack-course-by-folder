// file: examples/2.5/solutions/ex-theme-context.tsx
import { createContext, use, type ReactNode } from "react";
import { renderToString } from "react-dom/server";

type Theme = "light" | "dark";
const ThemeContext = createContext<Theme | null>(null); // private: not exported

type ThemeProviderProps = { theme: Theme; children: ReactNode };
export function ThemeProvider({ theme, children }: ThemeProviderProps) {
  return <ThemeContext value={theme}>{children}</ThemeContext>;
}

// Fails fast when no provider is above, and narrows the type to Theme.
export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (theme === null) throw new Error("useTheme must be used inside <ThemeProvider>");
  return theme;
}

function Panel({ label }: { label: string }) {
  return <p>{`${label}: ${useTheme()}`}</p>;
}

console.log(renderToString(
  <ThemeProvider theme="light">
    <Panel label="page" />
    <ThemeProvider theme="dark">
      <Panel label="sidebar" />
    </ThemeProvider>
  </ThemeProvider>,
));

try {
  renderToString(<Panel label="orphan" />); // no provider above
} catch (error) {
  console.log("thrown:", error instanceof Error ? error.message : error);
}
