
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, User, BarChart, X, Menu, Shield, Infinity as InfinityIcon, Landmark, QrCode, Database, Settings, Headset, Wallet as WalletIcon, Mail, UserCircle, Megaphone, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { ref, onValue, get } from 'firebase/database';

const navItems = [
  { href: "/admin/dashboard", icon: BarChart, label: "User Dashboard" },
  { href: "/admin/authentication", icon: Shield, label: "User Authentication" },
  { href: "/admin/deposit", icon: Landmark, label: "User Deposit" },
  { href: "/admin/withdrawal", icon: User, label: "User Withdrawal" },
  { href: "/admin/wallet-address", icon: WalletIcon, label: "User Wallet Address" },
  { href: "/admin/customer-report", icon: Headset, label: "Customer Report" },
  { href: "/admin/deposit-qr-code", icon: QrCode, label: "Deposit QR Code" },
  { href: "/admin/ads-banner", icon: Megaphone, label: "Ads Banner" },
  { href: "/admin/subscription-timer", icon: Timer, label: "Subscription Timer" },
  { href: "/admin/user-data", icon: Database, label: "User Data" },
  { href: "/admin/settings", icon: Settings, label: "Site Settings" },
  { href: "/admin/send-email", icon: Mail, label: "Send Email" },
  { href: "/admin/profile", icon: UserCircle, label: "Profile" },
];

function NavLink({ href, icon: Icon, label, pathname, onClick, isMobile }: { href: string; icon: React.ElementType; label: string; pathname: string; onClick?: () => void; isMobile?: boolean }) {
  const isActive = pathname.startsWith(href);
  const linkContent = (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-lg px-4 py-3 text-lg transition-all",
        isActive ? "bg-white/10 text-white" : "text-gray-300 hover:bg-white/5 hover:text-white"
      )}
    >
      <Icon className="h-6 w-6" />
      {label}
    </Link>
  );

  return isMobile ? <SheetClose asChild>{linkContent}</SheetClose> : linkContent;
}

function SidebarContent({ onLinkClick, isMobile = false }: { onLinkClick?: () => void, isMobile?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    if (onLinkClick) onLinkClick();
    signOut(auth).then(() => {
        router.push('/admin/login');
    });
  }
  
  const logoutButton = (
      <Button
        onClick={handleLogout}
        variant="ghost"
        className="flex w-full items-center justify-start gap-3 rounded-lg px-4 py-3 text-lg text-gray-300 hover:bg-white/5 hover:text-white"
      >
        <LogOut className="h-6 w-6" />
        Log Out
      </Button>
  );


  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-purple-400 to-purple-600 p-4 text-white">
      <div className="flex items-center justify-between p-4 mb-8">
        <InfinityIcon className="h-10 w-10 text-white" />
      </div>
      <nav className="flex flex-col gap-2">
        {navItems.map((item) => (
          <NavLink key={item.href} {...item} pathname={pathname} onClick={onLinkClick} isMobile={isMobile} />
        ))}
      </nav>
      <div className="mt-auto">
        {isMobile ? <SheetClose asChild>{logoutButton}</SheetClose> : logoutButton}
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Check for admin role in the database
        const roleRef = ref(db, `roles/${user.uid}`);
        const snapshot = await get(roleRef);
        if (snapshot.exists() && snapshot.val() === 'admin') {
            setIsAuthorized(true);
            const adminProfileRef = ref(db, `users/${user.uid}/avatarUrl`);
            onValue(adminProfileRef, (snapshot) => {
              setAvatarUrl(snapshot.val());
            });
        } else {
            setIsAuthorized(false);
            if (pathname !== '/admin/login') {
              router.replace('/admin/login');
            }
        }
      } else {
        setIsAuthorized(false);
        if (pathname !== '/admin/login') {
          router.replace('/admin/login');
        }
      }
    });

    return () => unsubscribe();
  }, [pathname, router]);

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (isAuthorized === null) {
      return <div className="flex h-screen w-full items-center justify-center">Loading...</div>; // Or a proper loading spinner
  }

  if (!isAuthorized) {
    // Silently fail or redirect. The useEffect already handles redirection.
    return null; 
  }

  const handleLogout = () => {
    signOut(auth).then(() => {
        router.push('/admin/login');
    });
  };

  return (
    <div className="flex min-h-screen bg-muted">
      <div className="hidden md:flex md:w-72">
        <SidebarContent onLinkClick={() => {}} />
      </div>
      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b bg-white px-4 md:justify-end">
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 border-none">
              <SidebarContent isMobile onLinkClick={() => setSheetOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-4">
              <Link href="/admin/profile">
                <Avatar className="h-9 w-9 cursor-pointer">
                    <AvatarImage src={avatarUrl || undefined} alt="Admin" />
                    <AvatarFallback>A</AvatarFallback>
                </Avatar>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                Logout
            </Button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
