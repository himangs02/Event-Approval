"use client";

import { cn } from "@/lib/utils";
import { IconMenu2, IconX } from "@tabler/icons-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import Link from "next/link";
import React, { useState } from "react";

interface NavbarProps {
  children: React.ReactNode;
  className?: string;
}

interface NavBodyProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

export interface NavItem {
  name: string;
  link: string;
  active?: boolean;
  onClick?: () => void;
}

interface NavItemsProps {
  items: NavItem[];
  className?: string;
  onItemClick?: () => void;
}

interface MobileNavProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface MobileNavHeaderProps {
  children: React.ReactNode;
  className?: string;
}

interface MobileNavMenuProps {
  children: React.ReactNode;
  className?: string;
  isOpen: boolean;
  onClose?: () => void;
}

export const Navbar = ({ children, className }: NavbarProps) => {
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState<boolean>(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setVisible(latest > 48);
  });

  return (
    <motion.header
      className={cn(
        "sticky inset-x-0 top-0 z-40 w-full transition-colors",
        className
      )}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(
              child as React.ReactElement<{ visible?: boolean }>,
              { visible }
            )
          : child
      )}
    </motion.header>
  );
};

export const NavBody = ({ children, className, visible }: NavBodyProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(10px)" : "none",
        boxShadow: visible
          ? "0 2px 12px rgba(17, 17, 17, 0.05)"
          : "none",
        width: visible ? "72%" : "100%",
        y: visible ? 12 : 0,
      }}
      transition={{
        type: "spring",
        stiffness: 220,
        damping: 32,
      }}
      style={{
        minWidth: "760px",
      }}
      className={cn(
        "relative z-[60] mx-auto hidden w-full flex-row items-center justify-between self-start border px-4 sm:px-8 lg:px-10 py-2.5 lg:flex transition-colors",
        visible
          ? "rounded-[8px] border-[#EAEAEA] bg-[#FFFFFF]/90"
          : "max-w-none rounded-none border-x-0 border-t-0 border-b-[#EAEAEA] bg-[#FBFBFA]/90",
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const NavItems = ({ items, className, onItemClick }: NavItemsProps) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <nav
      onMouseLeave={() => setHovered(null)}
      className={cn(
        "hidden flex-row items-center justify-center gap-1 text-xs font-medium text-[#787774] lg:flex",
        className
      )}
    >
      {items.map((item, idx) => {
        const isRoute = item.link.startsWith("/");
        const content = (
          <>
            {(hovered === idx || item.active) && (
              <motion.span
                layoutId="navbar-hovered"
                transition={{ type: "spring", stiffness: 350, damping: 32 }}
                className="absolute inset-0 h-full w-full rounded-[6px] bg-[#F7F6F3] border border-[#EAEAEA]"
              />
            )}
            <span
              className={cn(
                "relative z-20 transition-colors",
                item.active ? "text-[#111111] font-semibold" : "hover:text-[#111111]"
              )}
            >
              {item.name}
            </span>
          </>
        );

        if (item.onClick) {
          return (
            <button
              key={`nav-item-${idx}`}
              type="button"
              onMouseEnter={() => setHovered(idx)}
              onClick={() => {
                item.onClick?.();
                onItemClick?.();
              }}
              className="relative px-3 py-1.5 cursor-pointer"
            >
              {content}
            </button>
          );
        }

        if (isRoute) {
          return (
            <Link
              key={`nav-item-${idx}`}
              href={item.link}
              onMouseEnter={() => setHovered(idx)}
              onClick={onItemClick}
              className="relative px-3 py-1.5"
            >
              {content}
            </Link>
          );
        }

        return (
          <a
            key={`nav-item-${idx}`}
            href={item.link}
            onMouseEnter={() => setHovered(idx)}
            onClick={onItemClick}
            className="relative px-3 py-1.5"
          >
            {content}
          </a>
        );
      })}
    </nav>
  );
};

export const MobileNav = ({ children, className, visible }: MobileNavProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? "blur(10px)" : "none",
        boxShadow: visible
          ? "0 2px 12px rgba(17, 17, 17, 0.05)"
          : "none",
        width: visible ? "94%" : "100%",
        borderRadius: visible ? "8px" : "0px",
        y: visible ? 10 : 0,
      }}
      transition={{
        type: "spring",
        stiffness: 220,
        damping: 32,
      }}
      className={cn(
        "relative z-50 mx-auto flex w-full flex-col items-center justify-between border px-4 py-2.5 lg:hidden",
        visible
          ? "border-[#EAEAEA] bg-[#FFFFFF]/95"
          : "border-x-0 border-t-0 border-b-[#EAEAEA] bg-[#FBFBFA]/95",
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const MobileNavHeader = ({
  children,
  className,
}: MobileNavHeaderProps) => {
  return (
    <div
      className={cn(
        "flex w-full flex-row items-center justify-between",
        className
      )}
    >
      {children}
    </div>
  );
};

export const MobileNavMenu = ({
  children,
  className,
  isOpen,
}: MobileNavMenuProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
          className={cn(
            "absolute inset-x-0 top-14 z-50 flex w-full flex-col items-start justify-start gap-3 rounded-[8px] border border-[#EAEAEA] bg-[#FFFFFF] px-4 py-5 shadow-[0_8px_24px_rgba(17,17,17,0.06)]",
            className
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const MobileNavToggle = ({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
      className="p-1.5 rounded-[6px] border border-[#EAEAEA] bg-[#FFFFFF] text-[#111111] hover:bg-[#F7F6F3] transition-colors cursor-pointer"
    >
      {isOpen ? <IconX className="w-4 h-4" /> : <IconMenu2 className="w-4 h-4" />}
    </button>
  );
};

export const NavbarLogo = ({
  subtitle = "Event Approval",
  href = "/",
}: {
  subtitle?: string;
  href?: string;
}) => {
  return (
    <Link
      href={href}
      className="relative z-20 flex items-center gap-2.5 py-0.5 text-sm text-[#111111] shrink-0"
    >
      <div className="w-8 h-8 rounded-[6px] bg-[#111111] text-[#FFFFFF] flex items-center justify-center font-mono font-semibold text-xs">
        GU
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-sm font-semibold text-[#111111]">
          Geeta University
        </span>
        <span className="hidden sm:inline text-xs text-[#787774]">
          / {subtitle}
        </span>
      </div>
    </Link>
  );
};

export const NavbarButton = ({
  href,
  as: Tag = "a",
  children,
  className,
  variant = "primary",
  ...props
}: {
  href?: string;
  as?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "dark";
} & (
  | React.ComponentPropsWithoutRef<"a">
  | React.ComponentPropsWithoutRef<"button">
)) => {
  const baseStyles =
    "px-3 py-1.5 rounded-[6px] text-xs font-medium relative cursor-pointer active:scale-[0.98] transition inline-flex items-center justify-center gap-1.5";

  const variantStyles = {
    primary: "bg-[#111111] text-[#FFFFFF] hover:bg-[#2F3437]",
    secondary:
      "bg-[#FFFFFF] text-[#2F3437] border border-[#EAEAEA] hover:bg-[#F7F6F3] hover:text-[#111111]",
    dark: "bg-[#111111] text-[#FFFFFF] hover:bg-[#2F3437]",
  };

  return (
    <Tag
      href={href || undefined}
      className={cn(baseStyles, variantStyles[variant], className)}
      {...props}
    >
      {children}
    </Tag>
  );
};
