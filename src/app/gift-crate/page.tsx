
"use client";

import { UserLayout } from "@/components/user-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Gift, CalendarDays, Wallet, Box } from "lucide-react";
import { useEffect, useState } from "react";
import Image from 'next/image';
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { onValue, ref } from "firebase/database";

const CONTAINER_IMAGE_KEY = 'next-trade-container-image';
const DEFAULT_CONTAINER_IMAGE = 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/adc63ce6-9909-4134-bb11-ff4565ac6353.jpg';

interface UserData {
    uid?: string;
    monthlyRent?: string;
    containerWallet?: string;
}

const StatCard = ({ title, value, icon: Icon, description }: { title: string; value: string; icon: React.ElementType; description?: string }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </CardContent>
    </Card>
);

export default function GiftCratePage() {
    const [userData, setUserData] = useState<UserData>({});
    const [containerImageUrl, setContainerImageUrl] = useState(DEFAULT_CONTAINER_IMAGE);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                const userRef = ref(db, `users/${currentUser.uid}`);
                onValue(userRef, (snapshot) => {
                    const latestUserData: UserData = snapshot.val();
                    if (latestUserData) {
                        setUserData({ uid: currentUser.uid, ...latestUserData });
                    }
                });
            }
        });
        
        const storedContainerImage = localStorage.getItem(CONTAINER_IMAGE_KEY);
        setContainerImageUrl(storedContainerImage || DEFAULT_CONTAINER_IMAGE);

        const handleStorageChange = (event: StorageEvent) => {
            if (event.key === CONTAINER_IMAGE_KEY && event.newValue) {
                setContainerImageUrl(event.newValue);
            }
        };

        window.addEventListener('storage', handleStorageChange);

        return () => {
            unsubscribe();
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    const containerValue = parseFloat(userData.containerWallet?.replace('C', '') || '0').toFixed(2);


    return (
        <UserLayout>
            <div className="max-w-4xl mx-auto space-y-8">
                <header>
                    <h1 className="text-3xl font-bold font-headline flex items-center gap-3">
                        <Gift className="text-primary animate-bounce" />
                        Gift Crate
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Check here for special gifts and rewards.
                    </p>
                </header>

                <div className="grid gap-4 md:grid-cols-3">
                    <StatCard title="Monthly Rent" value={userData.monthlyRent || "$0.00"} icon={CalendarDays} />
                    <StatCard title="Container Wallet" value={userData.containerWallet || "0C"} icon={Wallet} />
                    <StatCard title="Container Value" value={`$${containerValue}`} icon={Box} description="($1 = 1C)" />
                </div>

                <Card>
                    <CardHeader className="text-center">
                        <CardTitle className="animate-pulse">Container</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <div className="relative w-full h-64 md:h-96 bg-muted/50 rounded-lg overflow-hidden border-2 border-dashed border-muted-foreground/20">
                            <Image
                                src={containerImageUrl}
                                alt="Container Image"
                                layout="fill"
                                className="object-cover"
                                data-ai-hint="container ship"
                                priority
                            />
                             <div className="absolute bottom-0 left-0 right-0 p-4 bg-black/50 backdrop-blur-sm animate-glow">
                                <p className="text-white text-sm md:text-base text-center leading-relaxed">
                                    The container earns a monthly rent of 6% based on its value. The rent is automatically credited to the Container Wallet each month, providing a steady passive income. For example, if the container value is $100, the 6% monthly rent would be $6, credited every month.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </UserLayout>
    );
}
