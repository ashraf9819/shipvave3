
"use client";

import { useState, useEffect } from 'react';
import { UserLayout } from "@/components/user-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { ArrowRightLeft, User, Wallet, DollarSign, Rocket, Mail, KeyRound, ClipboardPaste } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, onValue, get, update, push, query, orderByChild, equalTo } from 'firebase/database';

interface TransferRequest {
    id: string;
    fromUserId: string;
    toUserId: string;
    amount: string;
    wallet: string;
    status: 'Completed' | 'Failed';
    requestDate: string;
    type: 'Regular' | 'Premium';
}

interface UserData {
    uid: string;
    name?: string;
    mobile?: string;
    email?: string;
    monthlyIncome?: string;
    oneYearIncome?: string;
    investWallet?: string;
    investWalletPremium?: string;
    [key: string]: any; 
}

const TransferForm = ({ type, currentUser, onTransferSuccess }: { type: 'Regular' | 'Premium', currentUser: UserData | null, onTransferSuccess: (newRequest: Omit<TransferRequest, 'id'>) => void }) => {
    const { toast } = useToast();
    const [amount, setAmount] = useState("");
    const [wallet, setWallet] = useState("");
    const [recipientUid, setRecipientUid] = useState("");
    const [recipientName, setRecipientName] = useState("");
    const [otp, setOtp] = useState("");
    const [generatedOtp, setGeneratedOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [isOtpVerified, setIsOtpVerified] = useState(false);
    const [isSendingOtp, setIsSendingOtp] = useState(false);

    useEffect(() => {
        if (recipientUid && recipientUid.length > 5) { // Assuming UIDs are longer
            const usersRef = ref(db, `users/${recipientUid}`);
            get(usersRef).then((snapshot) => {
                if(snapshot.exists()) {
                    setRecipientName(snapshot.val().name || "Unknown User");
                } else {
                    setRecipientName("User not found");
                }
            });
        } else {
            setRecipientName("");
        }
    }, [recipientUid]);

    useEffect(() => {
        if(otp.length === 6 && otp === generatedOtp) {
            setIsOtpVerified(true);
            toast({
                title: "OTP Verified",
                description: "You can now submit your transfer request."
            })
        } else {
            setIsOtpVerified(false);
        }
    }, [otp, generatedOtp, toast]);
    
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setRecipientUid(text);
            toast({
                title: "Pasted!",
                description: "Recipient UID pasted from clipboard.",
            });
        } catch (err) {
            toast({
                variant: "destructive",
                title: "Failed to paste",
                description: "Could not read from clipboard. Please check your browser permissions.",
            });
        }
    };

    const handleSendOtp = async () => {
        if (!currentUser || !currentUser.email) {
            toast({ variant: 'destructive', title: 'Error', description: 'User email not found.' });
            return;
        }

        setIsSendingOtp(true);
        try {
            const response = await fetch('/api/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ to: currentUser.email, type: 'transfer' }),
            });

            if (response.ok) {
                const data = await response.json();
                setGeneratedOtp(data.otp);
                toast({
                    title: "OTP Sent",
                    description: `An OTP has been sent to your email.`,
                });
                setOtpSent(true);
            } else {
                const errorData = await response.json();
                toast({
                    variant: "destructive",
                    title: "Failed to Send OTP",
                    description: errorData.error || "An unknown error occurred.",
                });
            }
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Failed to Send OTP",
                description: "Could not connect to the email service.",
            });
        } finally {
            setIsSendingOtp(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!isOtpVerified) {
             toast({
                variant: "destructive",
                title: "Error",
                description: "Please verify the OTP before submitting.",
            });
            return;
        }

        if (!amount || !wallet || !recipientUid || !currentUser?.uid) {
            toast({
                variant: "destructive",
                title: "Incomplete Form",
                description: "Please fill out all fields.",
            });
            return;
        }

        if (recipientName === "User not found") {
             toast({
                variant: "destructive",
                title: "Invalid Recipient",
                description: "Please enter a valid User UID.",
            });
            return;
        }
        
        const newRequest: Omit<TransferRequest, 'id'> = {
            fromUserId: currentUser.uid,
            toUserId: recipientUid,
            amount: `$${amount}`,
            wallet: wallet,
            status: 'Completed',
            requestDate: new Date().toLocaleDateString('en-CA'),
            type: type
        };

        onTransferSuccess(newRequest);

        // Reset form
        setAmount("");
        setWallet("");
        setRecipientUid("");
        setRecipientName("");
        setOtp("");
        setGeneratedOtp("");
        setOtpSent(false);
        setIsOtpVerified(false);
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor={`wallet-${type}`} className="flex items-center gap-2"><Wallet size={16}/>Select Wallet</Label>
                    <Select onValueChange={setWallet} value={wallet} required>
                        <SelectTrigger id={`wallet-${type}`} className="h-12 rounded-lg">
                            <SelectValue placeholder="Select wallet to transfer from" />
                        </SelectTrigger>
                        <SelectContent>
                            {type === 'Regular' ? (
                                <>
                                    <SelectItem value="Monthly Income">Monthly Income ({currentUser?.monthlyIncome || '$0.00'})</SelectItem>
                                    <SelectItem value="Yearly Income">Yearly Income ({currentUser?.oneYearIncome || '$0.00'})</SelectItem>
                                </>
                            ) : (
                                <>
                                    <SelectItem value="Monthly Income">Monthly Income ({currentUser?.monthlyIncome || '$0.00'})</SelectItem>
                                    <SelectItem value="Invest Wallet">Invest Wallet ({currentUser?.investWallet || '$0.00'})</SelectItem>
                                </>
                            )}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`recipientId-${type}`} className="flex items-center gap-2"><User size={16}/>Recipient User UID</Label>
                    <div className="relative">
                        <Input
                            id={`recipientId-${type}`}
                            placeholder="Enter recipient's User UID"
                            className="h-12 rounded-lg pr-12"
                            value={recipientUid}
                            onChange={(e) => setRecipientUid(e.target.value)}
                            required
                        />
                        <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground" onClick={handlePaste}>
                            <ClipboardPaste className="h-5 w-5" />
                        </Button>
                    </div>
                    {recipientName && (
                        <p className={`text-sm mt-2 px-2 ${recipientName === 'User not found' ? 'text-destructive' : 'text-muted-foreground'}`}>
                            {recipientName}
                        </p>
                    )}
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor={`amount-${type}`} className="flex items-center gap-2"><DollarSign size={16}/>Amount to Transfer</Label>
                <Input
                    id={`amount-${type}`}
                    type="number"
                    placeholder="Enter amount"
                    className="h-12 rounded-lg"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    min="1"
                    required
                />
            </div>
             <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="flex gap-2">
                    <div className="relative flex-grow">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input id="email" value={currentUser?.email || ''} disabled className="h-12 rounded-lg pl-12" />
                    </div>
                    <Button type="button" onClick={handleSendOtp} disabled={otpSent || isSendingOtp} className="h-12 rounded-lg">
                        {isSendingOtp ? "Sending..." : otpSent ? "OTP Sent" : "Send OTP"}
                    </Button>
                </div>
            </div>

            {otpSent && (
            <div className="space-y-2">
                <Label htmlFor={`otp-${type}`}>Enter OTP</Label>
                <div className="relative">
                        <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <Input
                        id={`otp-${type}`}
                        type="text"
                        placeholder="Enter 6-digit OTP"
                        maxLength={6}
                        className="h-12 rounded-lg pl-12"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                    />
                </div>
            </div>
            )}
            <div className="flex justify-center">
                <Button type="submit" disabled={!isOtpVerified}>
                    Submit {type} Transfer
                </Button>
            </div>
        </form>
    )
}

const HistoryTable = ({ history }: { history: TransferRequest[] }) => (
    <div className="overflow-x-auto">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Amount</TableHead>
                    <TableHead>Recipient UID</TableHead>
                    <TableHead>From Wallet</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {history.length > 0 ? history.map((item) => (
                    <TableRow key={item.id}>
                        <TableCell>{item.amount}</TableCell>
                        <TableCell className="font-mono text-xs">{item.toUserId}</TableCell>
                        <TableCell>{item.wallet}</TableCell>
                        <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${item.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {item.status}
                            </span>
                        </TableCell>
                        <TableCell>{item.requestDate}</TableCell>
                    </TableRow>
                )) : (
                    <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">No transfer history found.</TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    </div>
);


export default function TransferPage() {
    const [currentUser, setCurrentUser] = useState<UserData | null>(null);
    const [regularHistory, setRegularHistory] = useState<TransferRequest[]>([]);
    const [premiumHistory, setPremiumHistory] = useState<TransferRequest[]>([]);
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                const userRef = ref(db, `users/${user.uid}`);
                onValue(userRef, (snapshot) => {
                    if(snapshot.exists()) {
                        setCurrentUser({ uid: user.uid, ...snapshot.val()});
                        
                        const transfersRef = ref(db, 'transfers');
                        const userTransfersQuery = query(transfersRef, orderByChild('fromUserId'), equalTo(user.uid));

                        onValue(userTransfersQuery, (transferSnapshot) => {
                            const transfersData = transferSnapshot.val();
                            if(transfersData) {
                                const allUserTransfers: TransferRequest[] = Object.keys(transfersData).map(key => ({id: key, ...transfersData[key]}));
                                setRegularHistory(allUserTransfers.filter(t => t.type === 'Regular').reverse());
                                setPremiumHistory(allUserTransfers.filter(t => t.type === 'Premium').reverse());
                            } else {
                                setRegularHistory([]);
                                setPremiumHistory([]);
                            }
                        });
                    }
                });
            }
        });
        return () => unsubscribe();
    }, []);
    
    const handleTransferSuccess = async (newRequest: Omit<TransferRequest, 'id'>) => {
        if (!currentUser) return;
        
        const senderRef = ref(db, `users/${newRequest.fromUserId}`);
        const recipientRef = ref(db, `users/${newRequest.toUserId}`);

        const transferAmount = parseFloat(newRequest.amount.replace('$', '').replace(/,/g, ''));
        
        try {
            const senderSnapshot = await get(senderRef);
            const recipientSnapshot = await get(recipientRef);

            if (!senderSnapshot.exists() || !recipientSnapshot.exists()) {
                toast({ variant: 'destructive', title: 'Error', description: 'Sender or recipient not found.' });
                return;
            }

            const senderData = senderSnapshot.val();
            const recipientData = recipientSnapshot.val();

            const walletKeyMap: { [key: string]: string } = {
                'Monthly Income': 'monthlyIncome',
                'Yearly Income': 'oneYearIncome',
                'Invest Wallet': 'investWallet',
            };
            const senderWalletKey = walletKeyMap[newRequest.wallet];
            const senderBalance = parseFloat((senderData[senderWalletKey] || '$0').replace('$', ''));

            if (senderBalance < transferAmount) {
                toast({ variant: 'destructive', title: 'Error', description: 'Insufficient funds.' });
                return;
            }

            const newSenderBalance = senderBalance - transferAmount;

            const recipientWalletKey = newRequest.type === 'Premium' ? 'investWalletPremium' : 'investWallet';
            const recipientBalance = parseFloat((recipientData[recipientWalletKey] || '$0').replace('$', ''));
            const newRecipientBalance = recipientBalance + transferAmount;

            const updates: { [key: string]: any } = {};
            updates[`/users/${newRequest.fromUserId}/${senderWalletKey}`] = `$${newSenderBalance.toFixed(2)}`;
            updates[`/users/${newRequest.toUserId}/${recipientWalletKey}`] = `$${newRecipientBalance.toFixed(2)}`;

            await push(ref(db, 'transfers'), newRequest);
            await update(ref(db), updates);

            toast({
                title: "Transfer Successful",
                description: `Successfully transferred $${transferAmount} to ${recipientData.name}.`,
            });

            // Add rotating message
             const messagesRef = ref(db, 'messages');
             const newMessage = {
                 content: `${senderData.name || 'A user'} just transferred $${transferAmount} to another user.`,
                 timestamp: Date.now(),
             };
             push(messagesRef, newMessage);

        } catch (error) {
            toast({ variant: 'destructive', title: 'Transfer Failed', description: 'An error occurred during the transfer.' });
        }
    }

    return (
        <UserLayout>
            <div className="max-w-4xl mx-auto space-y-8">
                <header>
                    <h1 className="text-3xl font-bold font-headline flex items-center gap-3">
                        <ArrowRightLeft className="text-primary" />
                        Fund Transfer
                    </h1>
                    <p className="text-muted-foreground mt-1">Transfer funds to another user's wallet.</p>
                </header>

                <Tabs defaultValue="regular" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="regular">
                            <ArrowRightLeft className="mr-2 h-4 w-4" /> Fund Transfer
                        </TabsTrigger>
                        <TabsTrigger value="premium">
                            <Rocket className="mr-2 h-4 w-4" /> Premium Transfer
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="regular">
                        <Card>
                            <CardHeader>
                                <CardTitle>Transfer Details</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <TransferForm type="Regular" currentUser={currentUser} onTransferSuccess={handleTransferSuccess} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="premium">
                        <Card>
                            <CardHeader>
                                <CardTitle>Transfer Fund to Premium Wallet</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <TransferForm type="Premium" currentUser={currentUser} onTransferSuccess={handleTransferSuccess} />
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>


                <Card>
                    <CardHeader>
                        <CardTitle>Transfer History</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="regular-history" className="w-full">
                             <TabsList className="grid w-full grid-cols-2 mb-4">
                                <TabsTrigger value="regular-history">Regular History</TabsTrigger>
                                <TabsTrigger value="premium-history">Premium History</TabsTrigger>
                            </TabsList>
                             <TabsContent value="regular-history">
                                <HistoryTable history={regularHistory} />
                            </TabsContent>
                            <TabsContent value="premium-history">
                                <HistoryTable history={premiumHistory} />
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </UserLayout>
    );
}
