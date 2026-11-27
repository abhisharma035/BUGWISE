
import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppLayout({ children }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const closeSidebar = () => setIsSidebarOpen(false);

    return (
        <div className="flex h-dvh overflow-hidden bg-[#080e1a] text-slate-100">
            {isSidebarOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={closeSidebar}
                    className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
                />
            )}

            <Sidebar
                isOpen={isSidebarOpen}
                onClose={closeSidebar}
            />

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <Topbar
                    onMenuClick={() => setIsSidebarOpen(true)}
                />

                <main className="min-h-0 flex-1 overflow-y-auto bg-[#080e1a] p-4 sm:p-6 lg:p-8">
                    <div className="mx-auto w-full max-w-[1600px] animate-fade-up">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
