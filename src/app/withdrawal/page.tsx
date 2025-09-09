
"use client";

import { UserLayout } from "@/components/user-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { AlertTriangle, Wallet, Landmark, Calendar, Banknote, Mail, KeyRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { auth, db } from '@/lib/firebase';
import { onValue, ref, push, query, orderByChild, equalTo, update } from 'firebase/database';
import { onAuthStateChanged } from 'firebase/auth';

interface WalletAddress {
    id: string;
    userId: string;
    walletType: string;
    address: string;
    createdAt: string;
}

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

interface UserData {
    uid: string;
    name?: string;
    email?: string;
    monthlyIncome?: string;
    oneYearIncome?: string;
    monthlyRent?: string;
    investWallet?: string;
    [key: string]: any;
}

const WalletCard = ({ title, value, icon: Icon, className }: { title: string; value: string; icon: React.ElementType, className?: string }) => (
    <Card className={cn("relative overflow-hidden text-white shadow-lg transition-transform duration-300 hover:scale-105 hover:shadow-2xl bg-gradient-to-br from-purple-600 to-indigo-700", className)}>
        <div className="absolute inset-0 bg-primary/80 opacity-90"></div>
        <CardHeader className="relative z-10 flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-5 w-5 text-white/80" />
        </CardHeader>
        <CardContent className="relative z-10">
            <div className="text-4xl font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent animate-gradient-shine bg-[length:200%_auto]">
                {value || '$0.00'}
            </div>
        </CardContent>
    </Card>
);


export default function WithdrawalPage() {
    const { toast } = useToast();
    const [amount, setAmount] = useState("");
    const [wallet, setWallet] = useState("");
    const [walletAddress, setWalletAddress] = useState("");
    const [userData, setUserData] = useState<UserData | null>(null);
    const [withdrawalHistory, setWithdrawalHistory] = useState<WithdrawalRequest[]>([]);
    const [savedAddresses, setSavedAddresses] = useState<WalletAddress[]>([]);
    const [otp, setOtp] = useState("");
    const [generatedOtp, setGeneratedOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [isOtpVerified, setIsOtpVerified] = useState(false);
    const [isSendingOtp, setIsSendingOtp] = useState(false);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
            if (user) {
                // Fetch user data
                const userRef = ref(db, `users/${user.uid}`);
                onValue(userRef, (snapshot) => {
                    if (snapshot.exists()) {
                        setUserData({ uid: user.uid, ...snapshot.val() });
                    }
                });

                // Fetch user's withdrawal history
                const withdrawalsQuery = query(ref(db, 'withdrawals'), orderByChild('userId'), equalTo(user.uid));
                onValue(withdrawalsQuery, (snapshot) => {
                    const withdrawalsData = snapshot.val();
                    if (withdrawalsData) {
                         const historyList: WithdrawalRequest[] = Object.keys(withdrawalsData).map(key => ({
                            id: key,
                            ...withdrawalsData[key]
                        }));
                        setWithdrawalHistory(historyList.reverse()); // Show most recent first
                    } else {
                        setWithdrawalHistory([]);
                    }
                });
                
                // Fetch user's saved wallet addresses
                const addressesRef = query(ref(db, 'walletAddresses'), orderByChild('userId'), equalTo(user.uid));
                onValue(addressesRef, (snapshot) => {
                    const addressesData = snapshot.val();
                    if (addressesData) {
                        const addressesList: WalletAddress[] = Object.keys(addressesData).map(key => ({
                            id: key,
                            ...addressesData[key]
                        }));
                        setSavedAddresses(addressesList);
                    } else {
                        setSavedAddresses([]);
                    }
                });


            } else {
                setUserData(null);
                setWithdrawalHistory([]);
                setSavedAddresses([]);
            }
        });
        return () => unsubscribeAuth();
    }, []);
    
    useEffect(() => {
        if(otp.length === 6 && otp === generatedOtp) {
            setIsOtpVerified(true);
            toast({
                title: "OTP Verified",
                description: "You can now submit your withdrawal request."
            })
        } else {
            setIsOtpVerified(false);
        }
    }, [otp, generatedOtp, toast]);


    const receivedAmount = (parseFloat(amount) * 0.98 || 0).toFixed(2); // Assuming 2% fee

    const handleSendOtp = async () => {
        if (!userData || !userData.email) {
            toast({ variant: 'destructive', title: 'Error', description: 'User email not found.' });
            return;
        }

        setIsSendingOtp(true);
        try {
            const response = await fetch('/api/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ to: userData.email, type: 'withdrawal' }),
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!isOtpVerified) {
             toast({
                variant: "destructive",
                title: "Error",
                description: "Please verify the OTP before submitting.",
            });
            return;
        }

        if (!amount || !walletAddress || !wallet || !userData?.uid) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Please fill in all fields and ensure you are logged in.",
            });
            return;
        }

        const walletKeyMap: { [key: string]: string } = {
            'Monthly Income': 'monthlyIncome',
            'Yearly Income': 'oneYearIncome',
            'Monthly Rent': 'monthlyRent',
            'Invest Wallet': 'investWallet',
        };
        const walletKey = walletKeyMap[wallet];
        const currentBalanceStr = (userData[walletKey] as string | undefined)?.replace('$', '').replace(/,/g, '') || '0';
        const currentBalance = parseFloat(currentBalanceStr);
        const withdrawalAmount = parseFloat(amount);

        if (isNaN(withdrawalAmount) || withdrawalAmount <= 0) {
            toast({ variant: "destructive", title: "Invalid Amount", description: "Please enter a valid withdrawal amount." });
            return;
        }

        if (currentBalance < withdrawalAmount) {
            toast({ variant: "destructive", title: "Insufficient Funds", description: "The selected wallet does not have enough funds for this withdrawal." });
            return;
        }
        
        const newRequest: Omit<WithdrawalRequest, 'id'> = {
            userId: userData.uid,
            amount: `$${amount}`,
            amountReceived: `$${receivedAmount}`,
            wallet: wallet,
            address: walletAddress,
            status: 'Pending',
            requestDate: new Date().toLocaleDateString('en-CA'),
        };

        const newBalance = currentBalance - withdrawalAmount;
        const userRef = ref(db, `users/${userData.uid}`);
        
        try {
            await push(ref(db, 'withdrawals'), newRequest);
            await update(userRef, { [walletKey]: `$${newBalance.toFixed(2)}`});
            
            toast({
                title: "Withdrawal Request Submitted",
                description: `Successfully requested withdrawal of $${amount}. Your balance has been updated.`,
            });
            
            const newMessage = {
                content: `${userData.name || 'A user'} just requested a withdrawal of $${amount}.`,
                timestamp: Date.now(),
            };
            await push(ref(db, 'messages'), newMessage);

            // Reset form fields
            setAmount("");
            setWalletAddress("");
            setWallet("");
            setOtp("");
            setGeneratedOtp("");
            setOtpSent(false);
            setIsOtpVerified(false);

        } catch (error) {
             toast({
                variant: "destructive",
                title: "Request Failed",
                description: "There was an error submitting your request. Please try again.",
            });
        }
    };

    return (
        <UserLayout>
            <div className="space-y-8">
                <header>
                    <h1 className="text-xl font-semibold text-muted-foreground">Withdrawal Fund (Crypto)</h1>
                    <p className="text-2xl md:text-3xl font-bold font-headline">Withdrawal / <span className="text-muted-foreground">Fund</span></p>
                </header>

                <div className="grid lg:grid-cols-3 gap-8 items-start">
                    <div className="lg:col-span-1 space-y-8">
                        <WalletCard title="Invest Wallet" value={userData?.investWallet || '$0.00'} icon={Wallet} />
                        <WalletCard title="Monthly Income Wallet" value={userData?.monthlyIncome || '$0.00'} icon={Banknote} />
                        <WalletCard title="Yearly Income Wallet" value={userData?.oneYearIncome || '$0.00'} icon={Calendar} />
                        <WalletCard title="Monthly Rent Wallet" value={userData?.monthlyRent || '$0.00'} icon={Landmark} />
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Withdrawal Calculator</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-muted-foreground">Amount to be withdrawal:</span>
                                    <span className="font-semibold">{parseFloat(amount || "0").toFixed(2)} USD</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-muted-foreground">Amount to be received:</span>
                                    <span className="font-semibold">{receivedAmount} USD</span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle>Withdrawal Fund in USDT</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="wallet">Select Wallet</Label>
                                        <Select onValueChange={setWallet} value={wallet} required>
                                            <SelectTrigger id="wallet" className="h-12 rounded-full">
                                                <SelectValue placeholder="Select a wallet to withdraw from" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Invest Wallet">Invest Wallet ({userData?.investWallet || '$0.00'})</SelectItem>
                                                <SelectItem value="Monthly Income">Monthly Income Wallet ({userData?.monthlyIncome || '$0.00'})</SelectItem>
                                                <SelectItem value="Yearly Income">Yearly Income Wallet ({userData?.oneYearIncome || '$0.00'})</SelectItem>
                                                <SelectItem value="Monthly Rent">Monthly Rent Wallet ({userData?.monthlyRent || '$0.00'})</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="wallet-address">Select Wallet Address</Label>
                                        <Select onValueChange={setWalletAddress} value={walletAddress} required>
                                            <SelectTrigger id="wallet-address" className="h-12 rounded-full">
                                                <SelectValue placeholder="Select a saved wallet address" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {savedAddresses.length > 0 ? (
                                                    savedAddresses.map(addr => (
                                                        <SelectItem key={addr.id} value={addr.address}>
                                                            <span className="font-semibold">{addr.walletType}:</span>
                                                            <span className="font-mono text-xs ml-2">{addr.address}</span>
                                                        </SelectItem>
                                                    ))
                                                ) : (
                                                    <SelectItem value="none" disabled>No saved addresses found.</SelectItem>
                                                )}
                                            </SelectContent>
                                        </Select>
                                         <p className="text-xs text-muted-foreground px-2">
                                            You can add or manage addresses on the {' '}
                                            <a href="/wallet" className="text-primary underline">Wallet</a> page.
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="amount">Amount to be Withdraw</Label>
                                        <Input
                                            id="amount"
                                            type="number"
                                            placeholder="Enter amount"
                                            className="h-12 rounded-full"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            min="0"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="email">Email Address</Label>
                                        <div className="flex gap-2">
                                            <div className="relative flex-grow">
                                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                                                <Input id="email" value={userData?.email || ''} disabled className="h-12 rounded-full pl-12" />
                                            </div>
                                            <Button type="button" onClick={handleSendOtp} disabled={otpSent || isSendingOtp} className="h-12 rounded-full">
                                                {isSendingOtp ? "Sending..." : otpSent ? "OTP Sent" : "Send OTP"}
                                            </Button>
                                        </div>
                                    </div>

                                    {otpSent && (
                                    <div className="space-y-2">
                                        <Label htmlFor="otp">Enter OTP</Label>
                                        <div className="relative">
                                             <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                                             <Input
                                                id="otp"
                                                type="text"
                                                placeholder="Enter 6-digit OTP"
                                                maxLength={6}
                                                className="h-12 rounded-full pl-12"
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                    )}


                                    <div className="text-sm space-y-2">
                                        <p className="font-semibold flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-yellow-500" /> Withdrawal Notice:</p>
                                        <ul className="list-disc list-inside space-y-1 text-xs pl-4 text-muted-foreground">
                                            <li>Withdrawals are processed within 24-48 hours during business days</li>
                                            <li>Please ensure your wallet address is correct as transactions cannot be reversed</li>
                                            <li>A small processing fee may be deducted from your withdrawal amount</li>
                                        </ul>
                                    </div>
                                    
                                    <div className="flex justify-center">
                                        <Button type="submit" size="lg" className="bg-gradient-to-r from-primary to-accent text-primary-foreground" disabled={!isOtpVerified}>
                                            Submit Withdrawal Request
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Withdrawal History</CardTitle>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Amount Received</TableHead>
                                    <TableHead>Wallet</TableHead>
                                    <TableHead>Address</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Request Date</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {withdrawalHistory.length > 0 ? withdrawalHistory.map((item) => (
                                    <TableRow key={item.id}>
                                        <TableCell>{item.amount}</TableCell>
                                        <TableCell>{item.amountReceived || 'N/A'}</TableCell>
                                        <TableCell>{item.wallet}</TableCell>
                                        <TableCell className="font-mono text-xs break-all">{item.address}</TableCell>
                                        <TableCell>
                                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${item.status === 'Completed' ? 'bg-green-100 text-green-800' : item.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                                {item.status}
                                            </span>
                                        </TableCell>
                                        <TableCell>{item.requestDate}</TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center text-muted-foreground">No withdrawal history found.</TableCell>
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
