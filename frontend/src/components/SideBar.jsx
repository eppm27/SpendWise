import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FaHome,
  FaChartLine,
  FaBullseye,
  FaChartBar,
  FaLightbulb,
  FaTrophy,
  FaCog,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";

export default function SideBar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation(); // This hook gives you the current location object

  const menuItems = [
    { name: "Dashboard", icon: <FaHome />, path: "/dashboard" },
    { name: "Expense", icon: <FaChartLine />, path: "/expense" },
    { name: "Spending Goals", icon: <FaBullseye />, path: "/goals" },
    { name: "Reports", icon: <FaChartBar />, path: "/reports" },
    { name: "Suggestions", icon: <FaLightbulb />, path: "/suggestions" },
    { name: "Achievements", icon: <FaTrophy />, path: "/achievements" },
    { name: "Setting", icon: <FaCog />, path: "/settings" },
  ];

  const toggleSidebar = () => {
    setCollapsed(!collapsed);
  };

  return (
    <aside
      className={`flex w-full flex-col bg-gray-100 transition-all duration-300 dark:bg-gray-800 md:h-screen ${
        collapsed ? "md:w-16" : "md:w-64"
      }`}
    >
      <div className="hidden items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700 md:flex">
        <button
          onClick={toggleSidebar}
          className="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white focus:outline-none"
          aria-label={collapsed ? "Expand menu" : "Collapse menu"}
        >
          {collapsed ? (
            <FaChevronRight size={20} />
          ) : (
            <FaChevronLeft size={20} />
          )}
        </button>
        {!collapsed && <span className="font-medium text-gray-800 dark:text-gray-200">Menu</span>}
      </div>

      <nav className="flex-1 overflow-x-auto md:overflow-x-visible" aria-label="Dashboard navigation">
        <ul className="flex min-w-max py-2 md:block md:min-w-0">
          {menuItems.map((item, index) => (
            <li key={index} className="shrink-0">
              <Link
                to={item.path}
                className={`flex items-center whitespace-nowrap border-b-4 border-transparent px-4 py-3 text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:text-gray-300 dark:hover:bg-blue-900/20 dark:hover:text-blue-400 md:border-b-0 ${
                  location.pathname === item.path
                    ? "border-blue-500 bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 md:border-l-4 md:border-b-0 dark:md:border-blue-400"
                    : ""
                }`}
              >
                <div className={`text-xl ${collapsed ? "mx-auto" : "mr-4"}`}>
                  {item.icon}
                </div>
                <span className={collapsed ? "md:hidden" : ""}>{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* <div className="p-4 border-t border-gray-200">
        <div
          className={`flex ${collapsed ? "justify-center" : "items-center"}`}
        >
          {collapsed ? (
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white">
              U
            </div>
          ) : (
            <>
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white mr-3">
                U
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">User Name</p>
                <p className="text-xs text-gray-500">user@example.com</p>
              </div>
            </>
          )}
        </div>
      </div> */}
    </aside>
  );
}
