
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, onValue, push, remove, query, orderByChild, equalTo } from 'firebase/database';

import { UserLayout } from '@/components/user-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Copy, Wallet2, PlusCircle } from 'lucide-react';

import { auth, db } from '@/lib/firebase';

interface WalletAddress {
    id: string;
    userId: string;
    walletType: string;
    address: string;
    createdAt: string;
}

interface User {
    uid: string;
}

export default function WalletPage() {
    const { toast } = useToast();
    const router = useRouter();

    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [savedAddresses, setSavedAddresses] = useState<WalletAddress[]>([]);

    const [walletType, setWalletType] = useState('');
    const [address, setAddress] = useState('');

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            if (user) {
                setCurrentUser({ uid: user.uid });
                const addressesRef = query(ref(db, 'walletAddresses'), orderByChild('userId'), equalTo(user.uid));
                onValue(addressesRef, (snapshot) => {
                    const data = snapshot.val();
                    const addressesList: WalletAddress[] = data ? Object.keys(data).map(key => ({ id: key, ...data[key] })) : [];
                    setSavedAddresses(addressesList.reverse());
                });
            } else {
                router.push('/login');
            }
        });
        return () => unsubscribeAuth();
    }, [router]);

    const handleCopy = (addr: string) => {
        navigator.clipboard.writeText(addr);
        toast({
            title: "Copied!",
            description: "The wallet address has been copied to your clipboard.",
        });
    };

    const handleAddAddress = () => {
        if (!walletType || !address) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Please select a wallet type and enter an address.',
            });
            return;
        }

        if (!currentUser) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'You must be logged in to add an address.',
            });
            return;
        }

        const newAddressData = {
            userId: currentUser.uid,
            walletType,
            address,
            createdAt: new Date().toISOString().split('T')[0],
        };

        const addressesRef = ref(db, 'walletAddresses');
        const newAddressRef = push(addressesRef, newAddressData);
        
        newAddressRef.then((newRef) => {
            const newAddressWithId: WalletAddress = { ...newAddressData, id: newRef.key! };
            setSavedAddresses(prevAddresses => [newAddressWithId, ...prevAddresses]);
            toast({
                title: 'Address Added',
                description: 'Your new wallet address has been saved.',
            });
            setWalletType('');
            setAddress('');
        }).catch(() => {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to save address.',
            });
        });
    };

    const handleDeleteAddress = (addressId: string) => {
        const addressRef = ref(db, `walletAddresses/${addressId}`);
        remove(addressRef).then(() => {
            toast({
                title: 'Address Removed',
                description: 'The wallet address has been deleted.',
            });
        }).catch(() => {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to delete address.',
            });
        });
    };

    return (
        <UserLayout>
            <div className="space-y-8">
                <header>
                    <h1 className="text-3xl font-bold font-headline flex items-center gap-3">
                        <Wallet2 className="text-primary" />
                        My Wallets
                    </h1>
                    <p className="text-muted-foreground mt-1">Manage your saved wallet addresses for withdrawals.</p>
                </header>

                <Card>
                    <CardHeader>
                        <CardTitle>Add New Wallet Address</CardTitle>
                        <CardDescription>Save a new address to use for future withdrawals.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="wallet-type">Wallet Type</Label>
                                <Select value={walletType} onValueChange={setWalletType}>
                                    <SelectTrigger id="wallet-type">
                                        <SelectValue placeholder="Select a type (e.g., USDT-BEP20)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="USDT-BEP20">USDT-BEP20</SelectItem>
                                        <SelectItem value="BTC">BTC</SelectItem>
                                        <SelectItem value="ETH">ETH</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="address">Wallet Address</Label>
                                <Input
                                    id="address"
                                    placeholder="Enter your wallet address"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button onClick={handleAddAddress}>
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Add Address
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Wallet History</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Wallet Type</TableHead>
                                    <TableHead>Address</TableHead>
                                    <TableHead>Added On</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {savedAddresses.length > 0 ? (
                                    savedAddresses.map((addr) => (
                                        <TableRow key={addr.id}>
                                            <TableCell className="font-medium">{addr.walletType}</TableCell>
                                            <TableCell className="font-mono text-xs">{addr.address}</TableCell>
                                            <TableCell>{addr.createdAt}</TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end items-center gap-2">
                                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleCopy(addr.address)}>
                                                        <Copy className="h-4 w-4" />
                                                    </Button>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This will permanently delete this wallet address. This action cannot be undone.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteAddress(addr.id)}>Delete</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                                            You haven't saved any wallet addresses yet.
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
