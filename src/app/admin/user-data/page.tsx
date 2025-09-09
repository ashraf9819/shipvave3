
"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Eye, EyeOff, Users, ArrowRightLeft, Trash2, Search, Download } from "lucide-react";
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { db } from '@/lib/firebase';
import { onValue, ref, remove } from 'firebase/database';


interface User {
    uid: string;
    name: string;
    email: string;
    mobile: string;
    password?: string;
    investWallet?: string;
    monthlyIncome?: string;
    totalIncome?: string;
    subscription?: string;
    investWalletPremium?: string;
    oneYearIncome?: string;
    bonusSubscription?: string;
    referralId?: string;
    totalReferrals?: number;
    referredBy?: string; // ID of the user who referred this user
    containerWallet?: string;
    monthlyRent?: string;
    avatarUrl?: string;
}

interface Transfer {
    id: number;
    fromUserId: string;
    toUserId: string;
    amount: string;
    wallet: string;
    status: 'Completed' | 'Failed';
    requestDate: string;
    type: 'Regular' | 'Premium';
}

interface UserData extends User {
    transfersMade: Transfer[];
    referredUsers: User[];
}

export default function UserDataPage() {
    const [allUserData, setAllUserData] = useState<UserData[]>([]);
    const [filteredUserData, setFilteredUserData] = useState<UserData[]>([]);
    const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
    const [searchQuery, setSearchQuery] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        const usersRef = ref(db, 'users');
        onValue(usersRef, (snapshot) => {
            const usersData = snapshot.val();
            if (usersData) {
                const allUsers: User[] = Object.keys(usersData).map(key => ({
                    uid: key,
                    ...usersData[key]
                }));
                
                const usersWithDetails = allUsers.map(user => ({
                    ...user,
                    transfersMade: [], 
                    referredUsers: allUsers.filter(u => u.referredBy === user.referralId)
                }));
                
                setAllUserData(usersWithDetails);
                setFilteredUserData(usersWithDetails);
            }
        });
    }, []);
    
    useEffect(() => {
        const lowercasedQuery = searchQuery.toLowerCase();
        const filtered = allUserData.filter(user => 
            user.name.toLowerCase().includes(lowercasedQuery) ||
            user.email.toLowerCase().includes(lowercasedQuery)
        );
        setFilteredUserData(filtered);
    }, [searchQuery, allUserData]);

    const handleDeleteUser = (userId: string) => {
        const userRef = ref(db, `users/${userId}`);
        remove(userRef).then(() => {
            toast({
                variant: "destructive",
                title: "User Deleted",
                description: "The user has been permanently removed.",
            });
        }).catch(error => {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Failed to delete user.",
            });
        })
    };

    const togglePasswordVisibility = (userId: string) => {
        setVisiblePasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
    };

    const escapeCsvCell = (cell: any) => {
        if (cell === undefined || cell === null) {
            return '';
        }
        const cellStr = String(cell);
        if (cellStr.includes('"') || cellStr.includes(',') || cellStr.includes('\n')) {
            return `"${cellStr.replace(/"/g, '""')}"`;
        }
        return cellStr;
    };


    const handleExportCsv = () => {
        const headers = [
            "User UID", "Name", "Email", "Phone", "Password",
            "Invest Wallet", "Monthly Income", "Total Income", "Subscription",
            "Premium Wallet", "Yearly Income", "Bonus Subscription",
            "Container Wallet", "Monthly Rent", "Referral ID", "Referred By",
            "Total Referrals"
        ];

        const csvContent = [
            headers.join(','),
            ...allUserData.map(user => [
                escapeCsvCell(user.uid),
                escapeCsvCell(user.name),
                escapeCsvCell(user.email),
                escapeCsvCell(user.mobile),
                escapeCsvCell(user.password),
                escapeCsvCell(user.investWallet),
                escapeCsvCell(user.monthlyIncome),
                escapeCsvCell(user.totalIncome),
                escapeCsvCell(user.subscription),
                escapeCsvCell(user.investWalletPremium),
                escapeCsvCell(user.oneYearIncome),
                escapeCsvCell(user.bonusSubscription),
                escapeCsvCell(user.containerWallet),
                escapeCsvCell(user.monthlyRent),
                escapeCsvCell(user.referralId),
                escapeCsvCell(user.referredBy),
                escapeCsvCell(user.referredUsers.length),
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.href) {
            URL.revokeObjectURL(link.href);
        }
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.setAttribute('download', `shipvave_user_data_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast({
            title: "Export Successful",
            description: "User data has been downloaded as a CSV file.",
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold">User Data Overview</h1>
                <div className="flex w-full md:w-auto items-center gap-2">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input 
                            placeholder="Search by name, email..." 
                            className="h-12 rounded-full bg-background pl-10"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                     <Button onClick={handleExportCsv} className="h-12 rounded-full">
                        <Download className="mr-2 h-4 w-4" />
                        Export CSV
                    </Button>
                </div>
            </div>


            {filteredUserData.length === 0 ? (
                <Card>
                    <CardContent className="p-6 text-center text-muted-foreground">
                        {searchQuery ? `No users found for "${searchQuery}".` : "No user data found."}
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-6">
                    {filteredUserData.map((user) => (
                        <Card key={user.uid} className="shadow-md">
                            <CardHeader className="flex flex-row items-start justify-between">
                                <div className="flex items-center gap-4">
                                    <Avatar className="h-12 w-12">
                                        <AvatarImage src={user.avatarUrl} alt={user.name} />
                                        <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <CardTitle>{user.name}</CardTitle>
                                </div>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive" size="sm">
                                            <Trash2 className="mr-2 h-4 w-4" /> Delete User
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This action cannot be undone. This will permanently delete the user
                                                and remove their data from our servers.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteUser(user.uid)}>
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {/* Basic Info */}
                                <div className="space-y-2">
                                    <h3 className="font-semibold">Basic Information</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm p-4 border rounded-lg">
                                        <div><span className="font-medium text-muted-foreground">Email:</span> {user.email}</div>
                                        <div><span className="font-medium text-muted-foreground">Phone:</span> {user.mobile}</div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-muted-foreground">Password:</span>
                                            <span>{visiblePasswords[user.uid] ? user.password : '••••••••'}</span>
                                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => togglePasswordVisibility(user.uid)}>
                                                {visiblePasswords[user.uid] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                                
                                <Separator />

                                {/* Financial Info */}
                                <div className="space-y-4">
                                    <div>
                                        <h3 className="font-semibold">Expense This Month</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm p-4 border rounded-lg">
                                            <div><span className="font-medium text-muted-foreground">Invest Wallet:</span> {user.investWallet || '$0.00'}</div>
                                            <div><span className="font-medium text-muted-foreground">Monthly Income:</span> {user.monthlyIncome || '$0.00'}</div>
                                            <div><span className="font-medium text-muted-foreground">Total Income:</span> {user.totalIncome || '$0.00'}</div>
                                            <div><span className="font-medium text-muted-foreground">Subscription:</span> {user.subscription || '$0.00'}</div>
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold">Bonus Plan</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm p-4 border rounded-lg">
                                            <div><span className="font-medium text-muted-foreground">Premium Wallet:</span> {user.investWalletPremium || '$0.00'}</div>
                                            <div><span className="font-medium text-muted-foreground">Yearly Income:</span> {user.oneYearIncome || '$0.00'}</div>
                                            <div><span className="font-medium text-muted-foreground">Bonus Subscription:</span> {user.bonusSubscription || '$0.00'}</div>
                                        </div>
                                    </div>
                                     <div>
                                        <h3 className="font-semibold">Gift Crate</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm p-4 border rounded-lg">
                                            <div><span className="font-medium text-muted-foreground">Container Wallet:</span> {user.containerWallet || '0C'}</div>
                                            <div><span className="font-medium text-muted-foreground">Monthly Rent:</span> {user.monthlyRent || '$0.00'}</div>
                                        </div>
                                    </div>
                                </div>

                                <Separator />
                                
                                {/* Transfer Data */}
                                <div className="space-y-2">
                                    <h3 className="font-semibold flex items-center gap-2"><ArrowRightLeft className="h-4 w-4" /> Transfers Made</h3>
                                    {user.transfersMade.length > 0 ? (
                                        <div className="border rounded-lg overflow-hidden">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>To User ID</TableHead>
                                                        <TableHead>Amount</TableHead>
                                                        <TableHead>Wallet</TableHead>
                                                        <TableHead>Date</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {user.transfersMade.map(transfer => (
                                                        <TableRow key={transfer.id}>
                                                            <TableCell className="font-mono text-xs">{transfer.toUserId}</TableCell>
                                                            <TableCell>{transfer.amount}</TableCell>
                                                            <TableCell>{transfer.wallet}</TableCell>
                                                            <TableCell>{transfer.requestDate}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-muted-foreground p-4 border rounded-lg">This user has not made any transfers.</p>
                                    )}
                                </div>
                                
                                <Separator />
                                
                                {/* Referral Data */}
                                <div className="space-y-2">
                                    <h3 className="font-semibold flex items-center gap-2"><Users className="h-4 w-4" /> Referral Information</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm p-4 border rounded-lg">
                                        <div><span className="font-medium text-muted-foreground">Referral ID:</span> {user.referralId}</div>
                                        <div><span className="font-medium text-muted-foreground">Total Referrals:</span> {user.referredUsers.length}</div>
                                    </div>
                                    {user.referredUsers.length > 0 && (
                                        <div className="space-y-2">
                                            <h4 className="font-medium mt-2 mb-1">Referred Users:</h4>
                                            <div className="grid gap-2">
                                                {user.referredUsers.map(referredUser => (
                                                    <div key={referredUser.uid} className="text-xs text-muted-foreground p-3 border rounded-lg bg-muted/50">
                                                        <p className="font-semibold text-foreground">{referredUser.name}</p>
                                                        <div className="grid grid-cols-2 gap-x-4 mt-1">
                                                            <p>Invest Wallet: <span className="font-medium text-foreground">{referredUser.investWallet || '$0.00'}</span></p>
                                                            <p>Premium Wallet: <span className="font-medium text-foreground">{referredUser.investWalletPremium || '$0.00'}</span></p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}


    