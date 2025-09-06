
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
    LayoutDashboard, Landmark, CircleDollarSign, ArrowRightLeft, 
    Lock, Wallet, Users, Trophy, Gift, LifeBuoy, Settings, 
    LogOut, ChevronsLeft, X 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { SheetClose } from "./ui/sheet";
import { Logo } from "./logo";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/deposit", icon: Landmark, label: "Deposit" },
  { href: "/withdrawal", icon: CircleDollarSign, label: "Withdrawal" },
  { href: "/transfer", icon: ArrowRightLeft, label: "Transfer" },
  { href: "/premium-deposit", icon: Lock, label: "Premium Deposit" },
  { href: "/gift-crate", icon: Gift, label: "Gift Crate" },
  { href: "/wallet", icon: Wallet, label: "Wallet Address" },
  { href: "/referrals", icon: Users, label: "My Referrals" },
  { href: "/support", icon: LifeBuoy, label: "Support" },
  { href: "/profile", icon: Settings, label: "Settings" },
];

interface UserProfile {
    uid?: string;
    name?: string;
    email?: string;
    avatarUrl?: string;
}

const NavLink = ({ item, isMobile, onLinkClick }: { item: typeof navItems[0], isMobile: boolean, onLinkClick: (href: string) => void }) => {
  const pathname = usePathname();
  const isActive = pathname === item.href;

  const link = (
    <Link
      href={item.href}
      onClick={() => onLinkClick(item.href)}
      className={cn(
        "flex items-center gap-4 rounded-lg p-3 transition-colors duration-200",
        isActive
          ? "bg-primary/90 text-primary-foreground font-semibold shadow-lg dark:bg-primary"
          : "text-primary-foreground/80 hover:bg-primary/80 hover:text-primary-foreground dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
      )}
    >
      <item.icon className="h-5 w-5" />
      <span className="text-sm font-medium">{item.label}</span>
    </Link>
  );

  return isMobile ? <SheetClose asChild>{link}</SheetClose> : link;
};

const UserProfileCard = ({ user }: { user: UserProfile }) => (
    <div className="flex items-center gap-4 p-4 border-b border-primary-foreground/20 dark:border-gray-800">
        <Avatar className="h-12 w-12 border-2 border-primary-foreground/50">
            <AvatarImage src={user.avatarUrl} alt={user.name} />
            <AvatarFallback>{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
        </Avatar>
        <div>
            <p className="font-bold text-primary-foreground dark:text-white">{user.name || "User"}</p>
            <p className="text-xs text-primary-foreground/80 dark:text-gray-400">{user.email || "user@example.com"}</p>
        </div>
    </div>
);

export const NavContent = ({ user, isMobile = false, onLinkClick }: { user: UserProfile | null, isMobile?: boolean, onLinkClick: (href: string) => void }) => {
  const router = useRouter();
  
  const handleLogout = () => {
      signOut(auth).then(() => {
        onLinkClick('/landing');
        router.push('/landing');
      });
  }

  const logoutButton = (
    <button
        onClick={handleLogout}
        className="flex w-full items-center justify-center gap-4 rounded-lg px-4 py-3 text-base text-primary-foreground/80 bg-primary/80 hover:bg-primary hover:text-primary-foreground dark:text-gray-300 dark:bg-gray-800/50 dark:hover:bg-gray-800 dark:hover:text-white"
    >
        <LogOut className="h-5 w-5" />
        <span>Log Out</span>
    </button>
  );

  return (
    <div className="flex h-full flex-col bg-primary text-primary-foreground dark:bg-gray-900 dark:text-white">
        <header className="flex items-center justify-between p-4 border-b border-primary-foreground/20 dark:border-gray-800">
            <Logo className="text-primary-foreground dark:text-white" />
        </header>

        {user && <UserProfileCard user={user} />}
      
        <nav className="flex-grow space-y-2 p-4 overflow-y-auto">
          {navItems.map((item) => <NavLink key={item.href} item={item} isMobile={isMobile} onLinkClick={onLinkClick} />)}
        </nav>

        <div className="mt-auto p-4 border-t border-primary-foreground/20 dark:border-gray-800">
            {isMobile ? <SheetClose asChild>{logoutButton}</SheetClose> : logoutButton}
        </div>
    </div>
  )
};

export function Sidebar({ user, onLinkClick }: { user: UserProfile | null, onLinkClick: (href: string) => void }) {
  return (
    <div className="hidden md:block w-72 border-r bg-primary dark:bg-gray-900">
        <NavContent user={user} onLinkClick={onLinkClick} />
    </div>
  );
}
