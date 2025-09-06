
"use client";

import { useEffect, useState } from 'react';
import Image from "next/image";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Trash2, Eye, EyeOff, Search } from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { db } from '@/lib/firebase';
import { onValue, ref, update, remove } from 'firebase/database';

interface DepositRequest {
    id: string;
    userId: string;
    amount: string;
    usdtAmount?: string;
    wallet: string;
    address: string;
    status: 'Pending' | 'Completed' | 'Rejected';
    requestDate: string;
    type: 'Regular' | 'Premium';
    slip?: string;
}

interface User {
    uid: string;
    name: string;
    email: string;
    password?: string;
    country?: string;
    investWallet?: string;
    investWalletPremium?: string;
    containerWallet?: string;
    monthlyRent?: string;
}

interface UserDeposits {
    user: User;
    deposits: DepositRequest[];
}

export default function UserDepositPage() {
    const [allUserDeposits, setAllUserDeposits] = useState<UserDeposits[]>([]);
    const [filteredUserDeposits, setFilteredUserDeposits] = useState<UserDeposits[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
    const { toast } = useToast();

    useEffect(() => {
        const depositsRef = ref(db, 'deposits');
        const usersRef = ref(db, 'users');

        onValue(depositsRef, (depositsSnapshot) => {
            const depositsData = depositsSnapshot.val();
            if (!depositsData) {
                setAllUserDeposits([]);
                setFilteredUserDeposits([]);
                return;
            }

            const depositsList: DepositRequest[] = Object.keys(depositsData).map(key => ({
                id: key,
                ...depositsData[key]
            }));

            onValue(usersRef, (usersSnapshot) => {
                const usersData = usersSnapshot.val();
                if (!usersData) return;
                 const usersList: User[] = Object.keys(usersData).map(key => ({
                    uid: key,
                    ...usersData[key]
                }));
                
                const depositsByUser = depositsList.reduce((acc, deposit) => {
                    if (!acc[deposit.userId]) {
                        acc[deposit.userId] = [];
                    }
                    acc[deposit.userId].push(deposit);
                    return acc;
                }, {} as Record<string, DepositRequest[]>);

                const depositsWithUserDetails = Object.keys(depositsByUser).map(userId => {
                    const user = usersList.find(u => u.uid === userId);
                    return user ? { user, deposits: depositsByUser[userId] } : null;
                }).filter((d): d is UserDeposits => d !== null);

                setAllUserDeposits(depositsWithUserDetails);
                setFilteredUserDeposits(depositsWithUserDetails);
            });
        });
    }, []);


    useEffect(() => {
        const lowercasedQuery = searchQuery.toLowerCase();
        const filtered = allUserDeposits.filter(({ user }) => 
            user.name.toLowerCase().includes(lowercasedQuery) ||
            user.email.toLowerCase().includes(lowercasedQuery) ||
            user.uid.toLowerCase().includes(lowercasedQuery)
        );
        setFilteredUserDeposits(filtered);
    }, [searchQuery, allUserDeposits]);

    const handleStatusChange = (depositId: string, newStatus: 'Completed' | 'Rejected') => {
        const depositRef = ref(db, `deposits/${depositId}`);
        const depositToUpdate = allUserDeposits.flatMap(ud => ud.deposits).find(d => d.id === depositId);
        
        if (!depositToUpdate) return;
        
        update(depositRef, { status: newStatus }).then(() => {
            if (newStatus === 'Completed' && depositToUpdate && depositToUpdate.usdtAmount) {
                const userRef = ref(db, `users/${depositToUpdate.userId}`);
                const userDeposits = allUserDeposits.find(ud => ud.user.uid === depositToUpdate.userId);
                if (!userDeposits) return;

                const userToUpdate = userDeposits.user;
                const depositAmount = parseFloat(depositToUpdate.usdtAmount.replace('$', '').replace(/,/g, ''));
                
                if (!isNaN(depositAmount)) {
                    const updates: Partial<User> = {};
                    let newBalance = 0;
                    
                    if (depositToUpdate.type === 'Regular') {
                        const currentBalance = parseFloat(userToUpdate.investWallet?.replace('$', '').replace(/,/g, '') || '0');
                        newBalance = currentBalance + depositAmount;
                        updates.investWallet = `$${newBalance.toFixed(2)}`;

                        // Calculate and update container wallet and monthly rent
                        const containerValue = newBalance * 0.10;
                        const monthlyRentValue = containerValue * 0.06;
                        updates.containerWallet = `${containerValue.toFixed(2)}C`;
                        updates.monthlyRent = `$${monthlyRentValue.toFixed(2)}`;
                        
                    } else if (depositToUpdate.type === 'Premium') {
                        const currentBalance = parseFloat(userToUpdate.investWalletPremium?.replace('$', '').replace(/,/g, '') || '0');
                        newBalance = currentBalance + depositAmount;
                        updates.investWalletPremium = `$${newBalance.toFixed(2)}`;
                    }
                    
                    if (Object.keys(updates).length > 0) {
                        update(userRef, updates).then(() => {
                             toast({
                                title: "Deposit Approved",
                                description: `User ${userToUpdate.name}'s wallet has been updated.`,
                            });
                        });
                    }
                }
            } else if (newStatus === 'Rejected') {
                toast({
                    variant: 'destructive',
                    title: "Deposit Rejected",
                    description: "The deposit request has been marked as rejected.",
                });
            }
        });
    };

    const handleDeleteDeposit = (depositId: string) => {
        const depositRef = ref(db, `deposits/${depositId}`);
        remove(depositRef).then(() => {
            toast({
                variant: "destructive",
                title: "Deposit Deleted",
                description: "The deposit request has been removed.",
            });
        });
    };

    const togglePasswordVisibility = (userId: string) => {
        setVisiblePasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
    };

    const getStatusVariant = (status: DepositRequest['status']) => {
        switch (status) {
            case 'Completed': return 'default';
            case 'Pending': return 'secondary';
            case 'Rejected': return 'destructive';
            default: return 'outline';
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold">User Deposit</h1>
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
            
            {filteredUserDeposits.length === 0 ? (
                <Card>
                    <CardContent className="p-6 text-center text-muted-foreground">
                        {searchQuery ? `No deposit requests found for "${searchQuery}".` : "No deposit requests found."}
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-6">
                    {filteredUserDeposits.map(({ user, deposits }) => (
                        <Card key={user.uid} className="shadow-md overflow-hidden">
                            <CardHeader className="bg-muted/50 p-6">
                                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 text-sm">
                                    <div><span className="font-semibold text-muted-foreground">user : name:</span><br/> {user.name}</div>
                                    <div><span className="font-semibold text-muted-foreground">Email address:</span><br/> {user.email}</div>
                                    <div><span className="font-semibold text-muted-foreground">User ID:</span><br/> <span className="text-xs break-all">{user.uid}</span></div>
                                    <div className="flex items-center">
                                        <span className="font-semibold text-muted-foreground">password:&nbsp;</span>
                                        <span>{visiblePasswords[user.uid] ? (user.password || 'N/A') : '••••••••'}</span>
                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => togglePasswordVisibility(user.uid)}>
                                            {visiblePasswords[user.uid] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                    <div><span className="font-semibold text-muted-foreground">country:</span><br/> {user.country || 'N/A'}</div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                               {deposits.filter(d => d.type === 'Regular').length > 0 && deposits.filter(d => d.type === 'Regular').map((deposit, index, array) => (
                                    <div key={deposit.id}>
                                        <div className="p-6">
                                            {index === 0 && <h3 className="font-bold text-lg mb-4">Deposit</h3>}
                                            <div className="space-y-4">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 text-sm items-center">
                                                    <div><span className="text-muted-foreground">USDT Sent:</span><br/>{deposit.usdtAmount || 'N/A'}</div>
                                                    <div><span className="text-muted-foreground">Amount:</span><br/>{deposit.amount}</div>
                                                    <div><span className="text-muted-foreground">Wallet:</span><br/>{deposit.wallet}</div>
                                                    <div className="col-span-2 md:col-span-1"><span className="text-muted-foreground">Address:</span><br/><span className="font-mono break-all text-xs">{deposit.address}</span></div>
                                                    <div>
                                                        <span className="text-muted-foreground">Status:</span><br/>
                                                        <Badge variant={getStatusVariant(deposit.status)}>{deposit.status}</Badge>
                                                    </div>
                                                    <div><span className="text-muted-foreground">Request Date:</span><br/>{deposit.requestDate}</div>
                                                </div>
                                                 <div className="flex items-start gap-4 mt-4">
                                                    <p className="text-sm font-medium text-muted-foreground w-28 shrink-0">Browse Slip:</p>
                                                    <Dialog>
                                                        <DialogTrigger asChild>
                                                            <Image 
                                                                src={deposit.slip || "https://placehold.co/150x80.png"} 
                                                                alt="Deposit slip" 
                                                                width={150} 
                                                                height={80} 
                                                                className="rounded-lg border cursor-pointer hover:opacity-80 transition-opacity object-cover" 
                                                                data-ai-hint="receipt document"
                                                            />
                                                        </DialogTrigger>
                                                        <DialogContent className="max-w-3xl">
                                                            <DialogHeader>
                                                                <DialogTitle>Deposit Slip</DialogTitle>
                                                            </DialogHeader>
                                                            <Image 
                                                                src={deposit.slip || "https://placehold.co/600x400.png"}
                                                                alt="Deposit slip" 
                                                                width={800} 
                                                                height={600} 
                                                                className="rounded-lg object-contain w-full h-full" 
                                                            />
                                                        </DialogContent>
                                                    </Dialog>
                                                </div>
                                                <div className="flex justify-end items-center gap-2">
                                                    {deposit.status === 'Pending' && (
                                                        <>
                                                            <Button size="sm" variant="outline" onClick={() => handleStatusChange(deposit.id, 'Rejected')}>Reject</Button>
                                                            <Button size="sm" onClick={() => handleStatusChange(deposit.id, 'Completed')}>Approve</Button>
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
                                                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This action cannot be undone. This will permanently delete this deposit request.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteDeposit(deposit.id)}>Delete</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </div>
                                        </div>
                                        {index < array.length - 1 && <Separator />}
                                    </div>
                                ))}

                               {deposits.some(d => d.type === 'Premium') && (
                                    <>
                                    <Separator />
                                    {deposits.filter(d => d.type === 'Premium').map((deposit, index, array) => (
                                        <div key={deposit.id}>
                                            <div className="p-6">
                                                {index === 0 && <h3 className="font-bold text-lg mb-4">Premium Deposit</h3>}
                                                <div className="space-y-4">
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 text-sm items-center">
                                                        <div><span className="text-muted-foreground">USDT Sent:</span><br/>{deposit.usdtAmount || 'N/A'}</div>
                                                        <div><span className="text-muted-foreground">Amount:</span><br/>{deposit.amount}</div>
                                                        <div><span className="text-muted-foreground">Wallet:</span><br/>{deposit.wallet}</div>
                                                        <div className="col-span-2 md:col-span-1"><span className="text-muted-foreground">Address:</span><br/><span className="font-mono break-all text-xs">{deposit.address}</span></div>
                                                        <div>
                                                            <span className="text-muted-foreground">Status:</span><br/>
                                                            <Badge variant={getStatusVariant(deposit.status)}>{deposit.status}</Badge>
                                                        </div>
                                                        <div><span className="text-muted-foreground">Request Date:</span><br/>{deposit.requestDate}</div>
                                                    </div>
                                                    <div className="flex items-start gap-4 mt-4">
                                                        <p className="text-sm font-medium text-muted-foreground w-28 shrink-0">Browse Slip:</p>
                                                        <Dialog>
                                                            <DialogTrigger asChild>
                                                                <Image 
                                                                    src={deposit.slip || "https://placehold.co/150x80.png"} 
                                                                    alt="Deposit slip" 
                                                                    width={150} 
                                                                    height={80} 
                                                                    className="rounded-lg border cursor-pointer hover:opacity-80 transition-opacity object-cover" 
                                                                    data-ai-hint="receipt document"
                                                                />
                                                            </DialogTrigger>
                                                            <DialogContent className="max-w-3xl">
                                                                <DialogHeader>
                                                                    <DialogTitle>Premium Deposit Slip</DialogTitle>
                                                                </DialogHeader>
                                                                <Image 
                                                                    src={deposit.slip || "https://placehold.co/600x400.png"}
                                                                    alt="Deposit slip" 
                                                                    width={800} 
                                                                    height={600} 
                                                                    className="rounded-lg object-contain w-full h-full" 
                                                                />
                                                            </DialogContent>
                                                        </Dialog>
                                                    </div>
                                                    <div className="flex justify-end items-center gap-2">
                                                        {deposit.status === 'Pending' && (
                                                            <>
                                                                <Button size="sm" variant="outline" onClick={() => handleStatusChange(deposit.id, 'Rejected')}>Reject</Button>
                                                                <Button size="sm" onClick={() => handleStatusChange(deposit.id, 'Completed')}>Approve</Button>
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
                                                                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                                    <AlertDialogDescription>
                                                                        This action cannot be undone. This will permanently delete this deposit request.
                                                                    </AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDeleteDeposit(deposit.id)}>Delete</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </div>
                                                </div>
                                            </div>
                                            {index < array.length - 1 && <Separator />}
                                        </div>
                                    ))}
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
