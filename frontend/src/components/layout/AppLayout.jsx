import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { getWorkspacePreferences } from "../../services/auth";

export default function AppLayout({ children }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [compact, setCompact] = useState(() => getWorkspacePreferences().compact);

    useEffect(() => {
        const sync = () => setCompact(getWorkspacePreferences().compact);
        window.addEventListener("bugwise-settings-change", sync);
        return () => window.removeEventListener("bugwise-settings-change", sync);
    }, []);

    const closeSidebar = () => setIsSidebarOpen(false);

    return (
        <div className="flex h-dvh overflow-hidden bg-[#080e1a] text-slate-100">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={closeSidebar}
            />

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <Topbar
                    onMenuClick={() => setIsSidebarOpen(true)}
                />

                <main className={`min-h-0 flex-1 overflow-y-auto bg-[#080e1a] ${compact ? "p-3 sm:p-4" : "p-4 sm:p-6 lg:p-8"}`}>
                    <div className="mx-auto w-full max-w-[1600px] animate-fade-up">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
