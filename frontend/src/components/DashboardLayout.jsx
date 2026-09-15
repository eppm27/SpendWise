import React from "react";
import { Outlet } from "react-router-dom";
import SideBar from "./SideBar";

export default function DashboardLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 transition-colors duration-200 dark:bg-gray-900 md:flex-row">
      <SideBar />
      <div className="flex-1 overflow-auto p-4 sm:p-6 md:p-8">
        <Outlet />
      </div>
    </div>
  );
}
