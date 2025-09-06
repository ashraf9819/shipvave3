
"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Trash2, Search, Copy } from "lucide-react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { db } from '@/lib/firebase';
import { onValue, ref, remove, update } from 'firebase/database';

interface WithdrawalRequest {
    id: string;
    userId: string;
    amount: string;
    amountReceived?: string;
    wallet: string;
    address: string;
    status: 'Pending' | 'Completed' | 'Rejected';
    requestDate: string;
}

interface User {
    uid: string;
    name: string;
    email: string;
    password?: string;
    country?: string;
}

interface WithdrawalDetails extends WithdrawalRequest {
    user: User | null;
}

export default function UserWithdrawalPage() {
    const [allWithdrawals, setAllWithdrawals] = useState<WithdrawalDetails[]>([]);
    const [filteredWithdrawals, setFilteredWithdrawals] = useState<WithdrawalDetails[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
    const { toast } = useToast();


    useEffect(() => {
        const withdrawalsRef = ref(db, 'withdrawals');
        const usersRef = ref(db, 'users');

        onValue(withdrawalsRef, (withdrawalsSnapshot) => {
            const withdrawalsData = withdrawalsSnapshot.val();
            if (!withdrawalsData) {
                setAllWithdrawals([]);
                setFilteredWithdrawals([]);
                return;
            }

            const withdrawalsList: WithdrawalRequest[] = Object.keys(withdrawalsData).map(key => ({
                id: key,
                ...withdrawalsData[key]
            }));

            onValue(usersRef, (usersSnapshot) => {
                const usersData = usersSnapshot.val();
                if (!usersData) return;

                const usersList: User[] = Object.keys(usersData).map(key => ({
                    uid: key,
                    ...usersData[key]
                }));

                const withdrawalsWithUserDetails = withdrawalsList.map(withdrawal => ({
                    ...withdrawal,
                    user: usersList.find(u => u.uid === withdrawal.userId) || null
                }));

                setAllWithdrawals(withdrawalsWithUserDetails);
                setFilteredWithdrawals(withdrawalsWithUserDetails);
            });
        });
    }, []);

     useEffect(() => {
        const lowercasedQuery = searchQuery.toLowerCase();
        const filtered = allWithdrawals.filter(w => 
            w.user && (
                w.user.name.toLowerCase().includes(lowercasedQuery) ||
                w.user.email.toLowerCase().includes(lowercasedQuery) ||
                w.user.uid.toLowerCase().includes(lowercasedQuery)
            )
        );
        setFilteredWithdrawals(filtered);
    }, [searchQuery, allWithdrawals]);

    const handleStatusChange = (id: string, newStatus: 'Completed' | 'Rejected') => {
        const withdrawalRef = ref(db, `withdrawals/${id}`);
        update(withdrawalRef, { status: newStatus }).then(() => {
             toast({
                title: `Request ${newStatus}`,
                description: "The withdrawal request status has been updated.",
            });
        });
    };

    const handleDeleteWithdrawal = (id: string) => {
        const withdrawalRef = ref(db, `withdrawals/${id}`);
        remove(withdrawalRef).then(() => {
            toast({
                variant: "destructive",
                title: "Withdrawal Deleted",
                description: "The withdrawal request has been removed.",
            });
        });
    };

    const togglePasswordVisibility = (id: string) => {
        setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({
            title: "Copied!",
            description: "The address has been copied to your clipboard.",
        });
    };


    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold">User Withdrawal</h1>
                <div className="relative w-full max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search by name, email, or ID..." 
                        className="h-12 rounded-full bg-background pl-10"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>
            
            {filteredWithdrawals.length === 0 ? (
                <Card>
                    <CardContent className="p-6 text-center text-muted-foreground">
                        {searchQuery ? `No withdrawal requests found for "${searchQuery}".` : "No withdrawal requests found."}
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {filteredWithdrawals.map((withdrawal) => (
                        <Card key={withdrawal.id} className="shadow-sm">
                            <CardContent className="p-6">
                                {withdrawal.user ? (
                                    <>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm mb-4 items-center">
                                            <div><span className="font-semibold">user : name:</span> {withdrawal.user.name}</div>
                                            <div className="break-all"><span className="font-semibold">Email address:</span> {withdrawal.user.email}</div>
                                            <div className="break-all"><span className="font-semibold">User ID:</span> {withdrawal.user.uid}</div>
                                            <div className="flex items-center">
                                                <span className="font-semibold mr-2">password:</span>
                                                <span>
                                                    {visiblePasswords[withdrawal.id] ? withdrawal.user.password || 'N/A' : '••••••••'}
                                                </span>
                                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => togglePasswordVisibility(withdrawal.id)}>
                                                    {visiblePasswords[withdrawal.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </Button>
                                            </div>
                                            <div><span className="font-semibold">country:</span> {withdrawal.user.country || 'N/A'}</div>
                                        </div>
                                        <hr className="my-4" />
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 text-sm items-center">
                                           <div><span className="text-muted-foreground">Amount:</span><br/>{withdrawal.amount}</div>
                                           <div><span className="text-muted-foreground">Amount Received:</span><br/>{withdrawal.amountReceived || 'N/A'}</div>
                                           <div><span className="text-muted-foreground">Wallet:</span><br/>{withdrawal.wallet}</div>
                                           <div className="col-span-2 md:col-span-1">
                                               <span className="text-muted-foreground">Address:</span><br/>
                                               <div className="flex items-center gap-1">
                                                   <span className="font-mono text-xs break-all">{withdrawal.address}</span>
                                                   <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => handleCopy(withdrawal.address)}>
                                                       <Copy className="h-3 w-3" />
                                                   </Button>
                                               </div>
                                           </div>
                                           <div>
                                                <span className="text-muted-foreground">Status:</span><br/>
                                                <Badge variant={withdrawal.status === 'Completed' ? 'default' : withdrawal.status === 'Pending' ? 'secondary' : 'destructive'}>
                                                    {withdrawal.status}
                                                </Badge>
                                           </div>
                                           <div><span className="text-muted-foreground">Request Date:</span><br/>{withdrawal.requestDate}</div>
                                        </div>
                                         <div className="flex justify-end gap-2 mt-4">
                                             {withdrawal.status === 'Pending' && (
                                                <>
                                                    <Button size="sm" variant="outline" onClick={() => handleStatusChange(withdrawal.id, 'Rejected')}>Reject</Button>
                                                    <Button size="sm" onClick={() => handleStatusChange(withdrawal.id, 'Completed')}>Approve</Button>
                                                </>
                                            )}
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently delete this withdrawal request. This action cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteWithdrawal(withdrawal.id)}>
                                                            Delete
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </>
                                ) : (
                                    <p className="text-muted-foreground">User data not found for this withdrawal.</p>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
