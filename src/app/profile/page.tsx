"use client";

import { UserLayout } from "@/components/user-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut, Copy, Users, Eye, Upload, Moon, Sun } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "next-themes";
import { Switch } from "@/components/ui/switch";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { ref, onValue, update } from "firebase/database";

interface UserProfile {
    uid?: string;
    name?: string;
    email?: string;
    mobile?: string;
    country?: string;
    referralId?: string;
    totalReferrals?: number;
    referralEarnings?: string;
    avatarUrl?: string; 
}

export default function ProfilePage() {
    const router = useRouter();
    const { toast } = useToast();
    const [user, setUser] = useState<UserProfile>({});
    const [referredUsers, setReferredUsers] = useState([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { theme, setTheme } = useTheme();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                const userRef = ref(db, `users/${firebaseUser.uid}`);
                onValue(userRef, (snapshot) => {
                    if (snapshot.exists()) {
                        const userData = snapshot.val();
                        setUser({ uid: firebaseUser.uid, ...userData });
                        
                        // Fetch referred users
                        if (userData.referralId) {
                            const allUsersRef = ref(db, 'users');
                            onValue(allUsersRef, (allUsersSnapshot) => {
                                const allUsers = allUsersSnapshot.val();
                                const referred = [];
                                for(const key in allUsers) {
                                    if(allUsers[key].referredBy === userData.referralId) {
                                        referred.push(allUsers[key]);
                                    }
                                }
                                setReferredUsers(referred);
                            });
                        }
                    }
                });
            } else {
                router.replace('/login');
            }
        });

        return () => unsubscribe();
    }, [router]);

    const handleAvatarClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && user.uid) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const newAvatarUrl = reader.result as string;
                
                try {
                    const userRef = ref(db, `users/${user.uid}`);
                    update(userRef, { avatarUrl: newAvatarUrl })
                        .then(() => {
                             toast({
                                title: "Avatar Updated",
                                description: "Your profile picture has been changed.",
                            });
                        })
                        .catch((error) => {
                             toast({
                                variant: "destructive",
                                title: "Upload Failed",
                                description: "There was an error saving your new avatar.",
                            });
                        });
                } catch (error) {
                     if (error instanceof DOMException && error.name === 'QuotaExceededError') {
                        toast({
                            variant: "destructive",
                            title: "Upload Failed",
                            description: "The selected image is too large. Please choose a smaller file.",
                        });
                    } else {
                        toast({
                            variant: "destructive",
                            title: "Upload Failed",
                            description: "An unexpected error occurred while saving your avatar.",
                        });
                    }
                }
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleLogout = () => {
        signOut(auth).then(() => {
            router.push('/landing');
        }).catch((error) => {
            toast({ variant: "destructive", title: "Logout Failed", description: "An error occurred while logging out."})
        });
    };


    return (
        <UserLayout>
            <div className="max-w-4xl mx-auto space-y-8">
                <header>
                    <h1 className="text-3xl font-bold font-headline">My Profile</h1>
                    <p className="text-muted-foreground mt-1">Manage your account settings and password.</p>
                </header>

                <Card className="overflow-hidden">
                    <div className="bg-muted/50 p-6">
                        <div className="flex items-center gap-4">
                             <div className="relative group">
                                <div className="p-1 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-yellow-500 transition-transform duration-300 ease-in-out group-hover:scale-110">
                                    <Avatar className="h-20 w-20 border-4 border-background">
                                        <AvatarImage src={user.avatarUrl} alt={user.name} />
                                        <AvatarFallback>{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
                                    </Avatar>
                                </div>
                                <button
                                    onClick={handleAvatarClick}
                                    className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Upload className="h-6 w-6 text-white" />
                                </button>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold">{user.name || "User"}</h2>
                                <p className="text-sm text-muted-foreground">{user.email || "user@example.com"}</p>
                            </div>
                        </div>
                    </div>
                    <Separator />
                    <CardContent className="p-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="fullname">Full Name</Label>
                                <Input id="fullname" value={user.name || ''} disabled />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input id="email" type="email" value={user.email || ''} disabled />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="contact">Contact Number</Label>
                                <Input id="contact" type="tel" value={user.mobile || ''} disabled />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="country">Country</Label>
                                <Input id="country" value={user.country || ''} disabled />
                            </div>
                             <div className="space-y-2 md:col-span-2">
                                <Label htmlFor="userId">User ID</Label>
                                <div className="relative">
                                    <Input id="userId" value={user.uid || ""} readOnly className="pr-10 bg-muted/50 font-mono" />
                                    <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8" onClick={() => user.uid && navigator.clipboard.writeText(user.uid)}>
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Appearance</CardTitle>
                        <CardDescription>Customize the look and feel of the app.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between rounded-lg border p-4">
                            <div className="flex items-center gap-4">
                                <Sun className="h-6 w-6 transition-all scale-100 rotate-0 dark:scale-0 dark:-rotate-90" />
                                <Moon className="absolute h-6 w-6 transition-all scale-0 rotate-90 dark:scale-100 dark:rotate-0" />
                                <div>
                                    <p className="font-medium">Theme</p>
                                    <p className="text-sm text-muted-foreground">Select a light or dark theme.</p>
                                </div>
                            </div>
                            <Switch
                                checked={theme === 'dark'}
                                onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                                aria-label="Toggle theme"
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            <span>Referral</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="referralId">Your Referral ID</Label>
                            <div className="relative">
                                <Input id="referralId" value={user.referralId || ""} readOnly className="pr-10 bg-muted/50" />
                                <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8" onClick={() => user.referralId && navigator.clipboard.writeText(user.referralId)}>
                                    <Copy className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="rounded-lg bg-muted/50 p-4 text-center space-y-2">
                                <p className="text-2xl font-bold">{referredUsers.length || 0}</p>
                                <p className="text-sm text-muted-foreground">Total Referrals</p>
                                <Button asChild variant="link" size="sm">
                                    <Link href="/referrals">
                                        <Eye className="mr-2 h-4 w-4" /> View
                                    </Link>
                                </Button>
                            </div>
                            <div className="rounded-lg bg-muted/50 p-4 text-center">
                                <p className="text-2xl font-bold">{user.referralEarnings || "$0.00"}</p>
                                <p className="text-sm text-muted-foreground">Referral Earnings</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Log Out</CardTitle>
                        <CardDescription>End your current session.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button variant="destructive" className="w-full md:w-auto" onClick={handleLogout}>
                            <LogOut className="mr-2 h-4 w-4" /> Log Out
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </UserLayout>
    );
}
