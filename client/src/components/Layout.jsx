import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

const Layout = () => {
    return (
        <div className="flex h-screen bg-canvas overflow-hidden">
            <Sidebar />
            <main className="flex-1 overflow-auto">
                <div className="max-w-[1480px] mx-auto px-5 sm:px-8 pt-20 pb-10 lg:pt-8 lg:pb-12">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
