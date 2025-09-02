
"use client";

import { Sidebar, NavContent } from "./sidebar";
import { Button } from "@/components/ui/button";
import { LogOut, Menu } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Logo } from "./logo";
import { Card } from "./ui/card";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import Link from "next/link";
import Image from "next/image";

interface UserProfile {
    id?: string;
    name?: string;
    email?: string;
}

const getAvatarStorageKey = (userId: string) => `avatar-for-user-${userId}`;

export function UserLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [isLoading, setIsLoading] = useState(true);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [user, setUser] = useState<UserProfile>({});
    const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);


    useEffect(() => {
        const storedUser = localStorage.getItem('next-trade-logged-in-user');
        if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            if (parsedUser.id) {
                const storedAvatar = localStorage.getItem(getAvatarStorageKey(parsedUser.id));
                if (storedAvatar) {
                    setAvatarUrl(storedAvatar);
                }
            }
        } else {
            router.replace('/login');
            return;
        }
        
        const isMaintenanceMode = localStorage.getItem('next-trade-maintenance-mode') === 'true';
        if (isMaintenanceMode) {
            router.replace('/maintenance');
        } else {
            const timer = setTimeout(() => setIsLoading(false), 500);
            return () => clearTimeout(timer);
        }
    }, [pathname, router]);
    
    const handleLinkClick = () => {
        setIsMobileMenuOpen(false); // Close mobile menu on navigation
    };


    if (isLoading) {
      return (
        <div className="flex h-screen items-center justify-center bg-background">
          <Logo />
        </div>
      );
    }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar onLinkClick={handleLinkClick} />
        <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex h-16 items-center justify-between border-b bg-card px-4">
            <div className="w-10">
                <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <Menu className="h-6 w-6" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-3/4 max-w-xs p-0 border-none">
                        <NavContent isMobile={true} onLinkClick={handleLinkClick} />
                    </SheetContent>
                </Sheet>
            </div>
            
            <div className="flex-1 flex justify-center">
                <Logo className="text-foreground justify-center" />
            </div>

            <div className="w-10">
                <Link href="/profile">
                    <Avatar className="h-9 w-9 cursor-pointer">
                        <AvatarImage src={avatarUrl} alt={user.name} />
                        <AvatarFallback>{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                    </Avatar>
                </Link>
            </div>
        </header>
        <main className="flex-grow p-4 md:p-6 overflow-y-auto relative">
            <div className="absolute inset-0 -z-10 opacity-50">
                <Image
                src="https://placehold.co/1920x1080.png"
                alt="Shipping background"
                layout="fill"
                objectFit="cover"
                className="filter grayscale"
                data-ai-hint="shipping containers background"
            />
            <div className="absolute inset-0 bg-background/90"></div>
            </div>
            <Card className="p-4 md:p-6 bg-card/90 backdrop-blur-sm">
            {children}
            </Card>
        </main>
            <footer className="p-4">
            <Card className="bg-foreground text-background/80 p-4 rounded-lg text-xs text-center">
                <p>Copyright &copy; 2022- 2025 ShipVave Operating Company, LLC. All Rights Reserved. The ShipVave word trademark mark is a registered trademark of ShipVave Operating Company, LLC in the US and other countries. The ShipVave Company International Transport is a registered trademark of , LLC in the US.</p>
            </Card>
        </footer>
        </div>
    </div>
  );
}
