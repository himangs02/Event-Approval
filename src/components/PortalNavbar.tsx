"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { User } from "@/lib/types";
import { ROLE_META } from "@/lib/workflow";
import {
  MobileNav,
  MobileNavHeader,
  MobileNavMenu,
  MobileNavToggle,
  NavBody,
  NavItems,
  Navbar,
  NavbarButton,
  NavbarLogo,
  type NavItem,
} from "./ui/resizable-navbar";
import { IconLogOut } from "./Icons";

interface PortalNavbarProps {
  user: User;
  subtitle?: string;
  navItems: NavItem[];
  onLogout: () => void;
  actionButton?: React.ReactNode;
}

export default function PortalNavbar({
  user,
  subtitle = "Event Approval",
  navItems,
  onLogout,
  actionButton,
}: PortalNavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <Navbar>
      {/* Desktop Navigation */}
      <NavBody>
        <NavbarLogo subtitle={subtitle} href="/" />
        <NavItems items={navItems} />
        <div className="flex items-center gap-2.5 shrink-0">
          {actionButton}
          <div className="hidden xl:flex items-center gap-2 text-right pr-1">
            <div>
              <div className="text-xs font-medium text-[#111111] leading-tight">
                {user.name}
              </div>
              <div className="text-[11px] text-[#787774] leading-tight">
                {ROLE_META[user.role].shortLabel}
              </div>
            </div>
            <div className="w-7 h-7 rounded-[6px] bg-[#F7F6F3] text-[#111111] text-xs font-semibold flex items-center justify-center border border-[#EAEAEA]">
              {user.name.charAt(0)}
            </div>
          </div>

          <NavbarButton as="button" type="button" variant="secondary" onClick={onLogout}>
            <IconLogOut className="w-3.5 h-3.5" />
            Sign out
          </NavbarButton>
        </div>
      </NavBody>

      {/* Mobile Navigation */}
      <MobileNav>
        <MobileNavHeader>
          <NavbarLogo subtitle={subtitle} href="/" />
          <MobileNavToggle
            isOpen={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          />
        </MobileNavHeader>

        <MobileNavMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        >
          <div className="w-full pb-2 border-b border-[#EAEAEA] flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-[#111111]">{user.name}</div>
              <div className="text-[11px] text-[#787774]">
                {ROLE_META[user.role].label}
              </div>
            </div>
            <div className="w-7 h-7 rounded-[6px] bg-[#F7F6F3] text-[#111111] text-xs font-semibold flex items-center justify-center border border-[#EAEAEA]">
              {user.name.charAt(0)}
            </div>
          </div>

          <div className="w-full flex flex-col gap-1">
            {navItems.map((item, idx) =>
              item.onClick ? (
                <button
                  key={`mobile-nav-${idx}`}
                  type="button"
                  onClick={() => {
                    item.onClick?.();
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-[6px] text-xs font-medium cursor-pointer transition-colors ${
                    item.active
                      ? "bg-[#F7F6F3] text-[#111111] font-semibold"
                      : "text-[#2F3437] hover:bg-[#FBFBFA]"
                  }`}
                >
                  {item.name}
                </button>
              ) : (
                <Link
                  key={`mobile-nav-${idx}`}
                  href={item.link}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`w-full px-3 py-2 rounded-[6px] text-xs font-medium transition-colors ${
                    item.active
                      ? "bg-[#F7F6F3] text-[#111111] font-semibold"
                      : "text-[#2F3437] hover:bg-[#FBFBFA]"
                  }`}
                >
                  {item.name}
                </Link>
              )
            )}
          </div>

          <div className="w-full pt-2 border-t border-[#EAEAEA] flex flex-col gap-2">
            {actionButton}
            <NavbarButton
              as="button"
              type="button"
              variant="secondary"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onLogout();
              }}
              className="w-full"
            >
              <IconLogOut className="w-3.5 h-3.5" />
              Sign out
            </NavbarButton>
          </div>
        </MobileNavMenu>
      </MobileNav>
    </Navbar>
  );
}
