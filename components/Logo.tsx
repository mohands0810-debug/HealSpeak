import React from "react";

export function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Speech bubble */}
      <path
        d="M20 4C10.611 4 3 10.716 3 19C3 23.09 4.86 26.8 7.89 29.52L6.2 35.6C6.02 36.25 6.68 36.82 7.3 36.53L13.78 33.48C15.74 34.14 17.83 34.5 20 34.5C29.389 34.5 37 27.784 37 19.5C37 11.216 29.389 4 20 4Z"
        fill="#0F766E"
      />
      {/* Heart + medical cross */}
      <path
        d="M20 27.2C20 27.2 12.5 22.4 12.5 16.9C12.5 14.3 14.5 12.5 16.9 12.5C18.3 12.5 19.4 13.2 20 14.1C20.6 13.2 21.7 12.5 23.1 12.5C25.5 12.5 27.5 14.3 27.5 16.9C27.5 22.4 20 27.2 20 27.2Z"
        fill="#CCFBF1"
      />
      <path
        d="M20 15.6V21.4M17.1 18.5H22.9"
        stroke="#0F766E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
