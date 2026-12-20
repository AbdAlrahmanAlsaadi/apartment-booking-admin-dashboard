
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app/App";
import { ThemeProvider } from "./shared/theme/ThemeContext";
import { LanguageProvider } from "./shared/i18n/LanguageContext";
import "./styles/global.css";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 10000 } } });
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter><LanguageProvider><ThemeProvider><App /></ThemeProvider></LanguageProvider></BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
