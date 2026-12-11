import React from "react";
import { motion } from "motion/react";

interface LobbyIconProps {
  size?: number;
  className?: string;
  isHovered?: boolean;
}

/**
 * Custom arched theatre-lobby entrance icon.
 * On hover, the double doors subtly part and a warm amber lobby glow appears inside.
 */
export function LobbyIcon({
  size = 14,
  className = "",
  isHovered = false,
}: LobbyIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Warm amber lobby threshold glow */}
      <motion.path
        d="M7 20V10C7 7.23858 9.23858 5 12 5C14.7614 5 17 7.23858 17 10V20H7Z"
        fill="#D97706"
        initial={{ opacity: 0.14 }}
        animate={{ opacity: isHovered ? 0.36 : 0.14 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      />

      {/* Outer cinema arch */}
      <path
        d="M5 20V10C5 6.13401 8.13401 3 12 3C15.866 3 19 6.13401 19 10V20"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Left swinging door */}
      <motion.path
        d="M7.5 20V10.5C7.5 8.1 9.4 6.2 11.75 6.02V20"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ x: isHovered ? -1.1 : 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* Right swinging door */}
      <motion.path
        d="M16.5 20V10.5C16.5 8.1 14.6 6.2 12.25 6.02V20"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ x: isHovered ? 1.1 : 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      />

      {/* Threshold floor */}
      <path
        d="M3.5 20H20.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
