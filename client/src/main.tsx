import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Cache invalidation v2.1 for deployment
createRoot(document.getElementById("root")!).render(<App />);
