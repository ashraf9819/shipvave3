
"use client";

import { useEffect, useState } from "react";
import { UserLayout } from "@/components/user-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { ref, onValue, query, orderByChild, equalTo } from "firebase/database";

interface User {
    uid: string;
    name: string;
    email: string;
    mobile?: string;
    referralId?: string;
    referredBy?: string;
}

interface ReferredUser {
    uid: string;
    name: string;
    email: string;
}

export default function ReferralsPage() {
    const [referredUsers, setReferredUsers] = useState<ReferredUser[]>([]);
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                const userRef = ref(db, `users/${firebaseUser.uid}`);
                onValue(userRef, (snapshot) => {
                    if (snapshot.exists()) {
                        const userData = snapshot.val();
                        const userWithUid = { uid: firebaseUser.uid, ...userData };
                        setCurrentUser(userWithUid);

                        if (userData.referralId) {
                            const allUsersRef = ref(db, 'users');
                            const referredUsersQuery = query(allUsersRef, orderByChild('referredBy'), equalTo(userData.referralId));
                            
                            onValue(referredUsersQuery, (referredSnapshot) => {
                                const referredData = referredSnapshot.val();
                                if (referredData) {
                                    const foundReferrals: ReferredUser[] = Object.keys(referredData).map(key => ({
                                        uid: key,
                                        ...referredData[key]
                                    }));
                                    setReferredUsers(foundReferrals);
                                } else {
                                    setReferredUsers([]);
                                }
                            });
                        }
                    }
                });
            } else {
                setCurrentUser(null);
                setReferredUsers([]);
            }
        });

        return () => unsubscribe();
    }, []);

    const copyReferralLink = () => {
        if (currentUser?.referralId) {
            const link = `${window.location.origin}/signup?ref=${currentUser.referralId}`;
            navigator.clipboard.writeText(link);
            toast({
                title: "Link Copied!",
                description: "Your referral link has been copied to your clipboard.",
            });
        }
    };
    
    return (
        <UserLayout>
            <div className="max-w-4xl mx-auto space-y-8">
                <header>
                    <h1 className="text-3xl font-bold font-headline flex items-center gap-3">
                        <Users className="text-primary" />
                        My Referrals
                    </h1>
                    <p className="text-muted-foreground mt-1">Track the users who have joined using your referral code.</p>
                </header>

                <Card>
                    <CardHeader>
                        <CardTitle>Your Referral Link</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm font-mono bg-background p-3 rounded-md flex-grow break-all">
                            {currentUser?.referralId ? `${window.location.origin}/signup?ref=${currentUser.referralId}` : "Loading your referral ID..."}
                        </p>
                        <Button onClick={copyReferralLink} disabled={!currentUser?.referralId}>
                            <Copy className="mr-2 h-4 w-4" />
                            Copy Link
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Referred Users ({referredUsers.length})</CardTitle>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>#</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Email</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {referredUsers.length > 0 ? (
                                    referredUsers.map((user, index) => (
                                        <TableRow key={user.uid}>
                                            <TableCell>{index + 1}</TableCell>
                                            <TableCell className="font-medium">{user.name}</TableCell>
                                            <TableCell>{user.email}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-center text-muted-foreground py-6">
                                            You haven't referred any users yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </UserLayout>
    );
}
