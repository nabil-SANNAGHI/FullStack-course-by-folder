// file: examples/2.5/broken/create-context-no-arg.tsx
import { createContext } from "react";

type Tenant = { id: string; currency: string; locale: string };

// Broken: no default value. @types/react 19 requires the argument.
export const TenantContext = createContext<Tenant | null>();
