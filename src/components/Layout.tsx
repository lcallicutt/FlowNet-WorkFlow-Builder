import { NavLink, Outlet } from "react-router-dom";

const NAV = [
  { to: "/", label: "Dashboard", icon: "▦" },
  { to: "/library", label: "Workflow Library", icon: "🗂" },
  { to: "/builder", label: "Workflow Builder", icon: "＋" },
  { to: "/templates", label: "Templates", icon: "📋" },
];

export default function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white sm:flex">
        <div className="border-b border-slate-200 px-5 py-4">
          <p className="text-lg font-bold tracking-tight text-slate-900">
            Flow<span className="text-brand-600">Net</span>
          </p>
          <p className="text-xs text-slate-500">Workflow Builder</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <p className="border-t border-slate-200 p-4 text-[11px] leading-4 text-slate-400">
          Design, document, price, and manage automations. Execution stays in n8n, GoHighLevel,
          Make, or Zapier.
        </p>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:hidden">
          <p className="text-lg font-bold tracking-tight">
            Flow<span className="text-brand-600">Net</span>
          </p>
          <nav className="flex gap-3 text-sm">
            {NAV.map((i) => (
              <NavLink
                key={i.to}
                to={i.to}
                end={i.to === "/"}
                className={({ isActive }) => (isActive ? "font-semibold text-brand-700" : "text-slate-600")}
              >
                {i.label.split(" ")[0]}
              </NavLink>
            ))}
          </nav>
        </div>
        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
