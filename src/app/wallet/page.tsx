
"use client";

import { useState, useEffect } from 'react';
import { UserLayout } from "@/components/user-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { auth, db } from '@/lib/firebase';
import { onValue, ref, push, remove, query, orderByChild, equalTo, Unsubscribe } from 'firebase/database';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';


interface User {
    uid: string;
}

interface WalletAddress {
    id: string;
    userId: string;
    walletType: string;
    address: string;
    createdAt: string;
}

export default function WalletPage() {
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<WalletAddress[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [newAddress, setNewAddress] = useState('');
  const [newWalletType, setNewWalletType] = useState('');

  useEffect(() => {
    let unsubscribeDB: Unsubscribe | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user: FirebaseUser | null) => {
      // Clean up previous DB listener if user changes
      if (unsubscribeDB) {
        unsubscribeDB();
      }

      if (user) {
        setCurrentUser({ uid: user.uid });
        const addressesRef = ref(db, 'walletAddresses');
        const userAddressesQuery = query(addressesRef, orderByChild('userId'), equalTo(user.uid));
        
        unsubscribeDB = onValue(userAddressesQuery, (snapshot) => {
            const addressesData = snapshot.val();
            if (addressesData) {
                const addressesList: WalletAddress[] = Object.keys(addressesData).map(key => ({
                    id: key,
                    ...addressesData[key]
                }));
                setAddresses(addressesList);
            } else {
                setAddresses([]);
            }
        });
      } else {
        setCurrentUser(null);
        setAddresses([]);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDB) {
        unsubscribeDB();
      }
    };
  }, []);
  
  const handleAddAddress = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!currentUser) {
        toast({ title: "Error", description: "You must be logged in to add an address.", variant: "destructive" });
        return;
    }
    
    if (!newWalletType || !newAddress) {
        toast({ title: "Error", description: "Please fill all fields.", variant: "destructive" });
        return;
    }

    const addressesRef = ref(db, 'walletAddresses');

    const newAddressData = {
      userId: currentUser.uid,
      walletType: newWalletType,
      address: newAddress,
      createdAt: new Date().toLocaleString(),
    };
    
    push(addressesRef, newAddressData).then(() => {
        toast({ title: "Success", description: "New wallet address added." });
        setNewAddress('');
        setNewWalletType('');
    }).catch(() => {
         toast({ title: "Error", description: "Failed to add address.", variant: "destructive" });
    });
  };

  const handleDeleteAddress = (id: string) => {
    const addressRef = ref(db, `walletAddresses/${id}`);
    remove(addressRef).then(() => {
        toast({ title: "Success", description: "Wallet address removed.", variant: "destructive" });
    }).catch(() => {
        toast({ title: "Error", description: "Failed to remove address.", variant: "destructive" });
    })
  }

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast({title: "Copied!", description: "Address copied to clipboard."});
  };

  return (
    <UserLayout>
        <div className="max-w-4xl mx-auto space-y-8">
            <h1 className="text-3xl font-bold font-headline">Wallet Address</h1>

            <Card>
                <CardHeader>
                    <CardTitle>Add New USDT.BEP20 Address to Receive Profits</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleAddAddress} className="flex flex-col md:flex-row items-end gap-4">
                        <div className="space-y-2 w-full md:w-auto md:flex-1">
                            <Label htmlFor="walletType">Select Wallet</Label>
                            <Select name="walletType" required value={newWalletType} onValueChange={setNewWalletType}>
                                <SelectTrigger id="walletType">
                                    <SelectValue placeholder="Select a wallet" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="USDT-BEP20">USDT-BEP20</SelectItem>
                                    <SelectItem value="USDT-TRC20">USDT-TRC20</SelectItem>
                                    <SelectItem value="USDT-ERC20">USDT-ERC20</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 flex-1 w-full">
                            <Label htmlFor="address">Address</Label>
                            <Input 
                                id="address" 
                                name="address" 
                                placeholder="Enter Wallet Address" 
                                required 
                                className="font-code" 
                                value={newAddress}
                                onChange={(e) => setNewAddress(e.target.value)}
                            />
                        </div>
                        <Button type="submit" className="w-full md:w-auto">Add</Button>
                    </form>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Saved Addresses</CardTitle>
                    <CardDescription>
                        These are the addresses you have saved for withdrawals.
                    </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Wallet</TableHead>
                                <TableHead>Address</TableHead>
                                <TableHead>Created At</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {addresses.length > 0 ? (
                                addresses.map((addr) => (
                                    <TableRow key={addr.id}>
                                        <TableCell>{addr.walletType}</TableCell>
                                        <TableCell className="font-mono text-xs break-all">{addr.address}</TableCell>
                                        <TableCell>{addr.createdAt}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={() => handleCopyAddress(addr.address)}>
                                                <Copy className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDeleteAddress(addr.id)} className="text-destructive hover:text-destructive">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                                        No addresses saved yet.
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
