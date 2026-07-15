import { HashRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Library from "./pages/Library";
import Builder from "./pages/Builder";
import WorkflowDetail from "./pages/WorkflowDetail";
import Templates from "./pages/Templates";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/library" element={<Library />} />
          <Route path="/builder" element={<Builder />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/workflow/:id" element={<WorkflowDetail />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
