import { createContext } from "react";

// Kept apart from AuthProvider (AuthContext.jsx) and useAuth (useAuth.js):
// React fast refresh only works when a .jsx file exports nothing but components.
export const AuthContext = createContext(null);
