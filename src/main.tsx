import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { HashRouter, Routes, Route } from "react-router-dom";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { store } from "./store";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <HashRouter>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/tools" element={<App />} />
          <Route path="/history" element={<App />} />
          <Route path="/tool/:toolSlug" element={<App />} />
          <Route path="*" element={<App />} />
        </Routes>
      </HashRouter>
    </Provider>
    <SpeedInsights />
  </StrictMode>,
);
