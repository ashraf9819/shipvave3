"use client"

import { useState, useMemo, useEffect } from 'react';
import Image from "next/image";
import { UserLayout } from "@/components/user-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar as CalendarIcon, Trash2, Upload, Link as LinkIcon, DollarSign, File, Paperclip, Copy, ClipboardPaste } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { auth, db } from '@/lib/firebase';
import { onValue, ref, push, query, orderByChild, equalTo } from 'firebase/database';


const DEPOSIT_SETTINGS_KEY = 'next-trade-deposit-settings';

interface DepositSettings {
    qrCodeUrl: string;
    bep20Address: string;
}

const DepositInfo = ({ network, address, qrCodeUrl }: { network: string; address: string; qrCodeUrl: string; }) => {
    const { toast } = useToast();

    const handleCopy = () => {
        navigator.clipboard.writeText(address);
        toast({
            title: "Copied!",
            description: "The wallet address has been copied to your clipboard.",
        });
    };
    
    return (
        <Card className="w-full bg-card/80 backdrop-blur-sm shadow-xl rounded-3xl border-border">
            <CardContent className="pt-6 flex flex-col items-center gap-4 text-center">
                <h2 className="font-semibold text-lg flex items-center gap-2 text-foreground">
                     <div className="w-2 h-4 bg-green-500 rounded-sm" />
                    Scan QR Code({network})
                </h2>
                <Image src={qrCodeUrl} alt={`${network} QR Code`} width={256} height={256} className="rounded-2xl border-2 border-muted" data-ai-hint="qr code" />
                <div className="w-full max-w-sm p-3 rounded-lg bg-muted/50 flex items-center gap-2">
                    <p className="font-mono text-sm break-all text-muted-foreground text-left flex-grow">{address}</p>
                    <Button variant="ghost" size="icon" onClick={handleCopy} className="shrink-0">
                        <Copy className="h-4 w-4" />
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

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
    name?: string;
}

export default function DepositPage() {
    const { toast } = useToast();
    const [fileName, setFileName] = useState("No file chosen");
    const [fileDataUrl, setFileDataUrl] = useState<string | null>(null);
    const [usdtAmount, setUsdtAmount] = useState('');
    const [txHash, setTxHash] = useState('');
    const [paymentDate, setPaymentDate] = useState('');
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [history, setHistory] = useState<DepositRequest[]>([]);
    const [depositSettings, setDepositSettings] = useState<DepositSettings>({
        qrCodeUrl: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/scanner.png',
        bep20Address: '0x342983ca91ab06a31847282e1a477d4416d0cedb',
    });

    useEffect(() => {
        const storedSettings = localStorage.getItem(DEPOSIT_SETTINGS_KEY);
        if (storedSettings) {
            setDepositSettings(JSON.parse(storedSettings));
        }

        const unsubscribeAuth = auth.onAuthStateChanged(user => {
            if (user) {
                const userRef = ref(db, `users/${user.uid}`);
                onValue(userRef, (snapshot) => {
                    if (snapshot.exists()) {
                        setCurrentUser({ uid: user.uid, ...snapshot.val() });
                    }
                });

                const depositsRef = ref(db, 'deposits');
                const userDepositsQuery = query(depositsRef, orderByChild('userId'), equalTo(user.uid));
                onValue(userDepositsQuery, (snapshot) => {
                    const allDepositsData = snapshot.val();
                    if (allDepositsData) {
                        const allDeposits: DepositRequest[] = Object.keys(allDepositsData).map(key => ({
                            id: key,
                            ...allDepositsData[key]
                        }));
                        const userDeposits = allDeposits.filter(d => d.type === 'Regular');
                        setHistory(userDeposits.reverse());
                    }
                });

            } else {
                setCurrentUser(null);
            }
        });
        
        return () => unsubscribeAuth();
    }, []);

    const calculatedAmount = useMemo(() => {
        const amount = parseFloat(usdtAmount);
        if (isNaN(amount) || amount < 1) {
            return '';
        }
        return (amount * 1.15).toFixed(2);
    }, [usdtAmount]);
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
          const file = e.target.files[0];
          setFileName(file.name);
          const reader = new FileReader();
          reader.onload = (loadEvent) => {
              setFileDataUrl(loadEvent.target?.result as string);
          };
          reader.readAsDataURL(file);
        } else {
          setFileName("No file chosen");
          setFileDataUrl(null);
        }
    };
    
    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        if (!usdtAmount || !txHash || !paymentDate || !calculatedAmount || !fileDataUrl) {
            toast({
                variant: "destructive",
                title: "Incomplete Form",
                description: "Please fill out all required fields, including the slip upload.",
            });
            return;
        }

        if (!currentUser) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "You must be logged in to make a deposit.",
            });
            return;
        }

        const newRequest: Omit<DepositRequest, 'id'> = {
            userId: currentUser.uid,
            usdtAmount: `$${usdtAmount}`,
            amount: `$${calculatedAmount}`,
            wallet: 'Invest Wallet',
            address: txHash,
            status: 'Pending',
            requestDate: paymentDate,
            type: 'Regular',
            slip: fileDataUrl
        };
        
        const depositsRef = ref(db, 'deposits');
        push(depositsRef, newRequest)
            .then(() => {
                toast({
                    title: "Request Submitted",
                    description: "Your deposit request has been successfully submitted.",
                });

                const messagesRef = ref(db, 'messages');
                const newMessage = {
                    content: `${currentUser.name || 'A user'} just deposited $${usdtAmount} into their Invest Wallet.`,
                    timestamp: Date.now(),
                };
                push(messagesRef, newMessage);

                // Reset form
                setUsdtAmount('');
                setTxHash('');
                setPaymentDate('');
                setFileName("No file chosen");
                setFileDataUrl(null);
                const fileInput = document.getElementById('slip-file') as HTMLInputElement;
                if (fileInput) fileInput.value = '';
            })
            .catch((error) => {
                 toast({
                    variant: "destructive",
                    title: "Submission Failed",
                    description: "There was an error submitting your request. Please try again.",
                });
            });
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setTxHash(text);
            toast({
                title: "Pasted!",
                description: "Transaction hash pasted from clipboard.",
            });
        } catch (err) {
            toast({
                variant: "destructive",
                title: "Failed to paste",
                description: "Could not read from clipboard. Please check your browser permissions.",
            });
        }
    };

  return (
    <UserLayout>
        <div className="max-w-6xl mx-auto space-y-8">
            <header className="bg-card/80 backdrop-blur-sm shadow-lg rounded-xl p-4">
                 <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2 text-foreground">
                    <div className="w-2 h-4 bg-green-500 rounded-sm" />
                    <span>Deposit / Add Fund into Invest Wallet</span>
                </h1>
            </header>

            <div className="grid md:grid-cols-2 gap-8 items-start">
                <div>
                    <DepositInfo 
                        network="USDT-BEP20" 
                        address={depositSettings.bep20Address}
                        qrCodeUrl={depositSettings.qrCodeUrl} 
                    />
                </div>
                
                <Card className="w-full bg-card/80 backdrop-blur-sm shadow-xl rounded-3xl border-border">
                    <CardContent className="pt-6">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="usdt-sent" className="flex items-center gap-2 text-muted-foreground"><DollarSign size={16} /> USDT to be Send</Label>
                                <Input 
                                    id="usdt-sent" 
                                    placeholder="Enter amount between 1 and 1,000,000" 
                                    className="h-12 rounded-xl"
                                    type="number"
                                    min="1"
                                    max="1000000"
                                    value={usdtAmount}
                                    onChange={(e) => setUsdtAmount(e.target.value)}
                                    required
                                />
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="amount-usd" className="flex items-center gap-2 text-muted-foreground"><DollarSign size={16} /> Amount($)</Label>
                                <Input 
                                    id="amount-usd" 
                                    type="text" 
                                    placeholder="Calculated amount" 
                                    className="h-12 rounded-xl" 
                                    value={calculatedAmount}
                                    readOnly 
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="tx-hash" className="flex items-center gap-2 text-muted-foreground"><LinkIcon size={16} /> Transaction Hash</Label>
                                <div className="relative">
                                    <Input 
                                        id="tx-hash" 
                                        placeholder="Enter transaction hash" 
                                        className="font-code h-12 rounded-xl pr-12" 
                                        value={txHash}
                                        onChange={(e) => setTxHash(e.target.value)}
                                        required
                                    />
                                    <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground" onClick={handlePaste}>
                                        <ClipboardPaste className="h-5 w-5" />
                                    </Button>
                                </div>
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="payment-date" className="flex items-center gap-2 text-muted-foreground"><CalendarIcon size={16} /> Payment Deposit Date</Label>
                                <div className="relative">
                                    <Input 
                                        id="payment-date" 
                                        type="date" 
                                        placeholder="dd/mm/yyyy" 
                                        className="h-12 rounded-xl pr-10" 
                                        value={paymentDate}
                                        onChange={(e) => setPaymentDate(e.target.value)}
                                        required
                                    />
                                    <CalendarIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
                                </div>
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="slip-file-input" className="flex items-center gap-2 text-muted-foreground"><Paperclip size={16} /> Browse Slip</Label>
                                 <div className="relative flex items-center h-12 w-full rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                                    <Button type="button" variant="ghost" className="h-full rounded-l-xl rounded-r-none border-r" onClick={() => document.getElementById('slip-file')?.click()}>
                                        <Upload size={16} className="mr-2" />
                                        Choose file
                                    </Button>
                                    <span className="px-3 text-sm text-muted-foreground flex-1">{fileName}</span>
                                    <input type="file" id="slip-file" className="hidden" onChange={handleFileChange} accept="image/*" />
                                </div>
                                {fileDataUrl && (
                                    <div className="mt-4">
                                        <Image src={fileDataUrl} alt="Slip preview" width={150} height={80} className="rounded-lg border" />
                                    </div>
                                )}
                            </div>
                            
                            <div className="p-4 rounded-lg bg-yellow-100/50 text-xs text-yellow-900 border border-yellow-200/60">
                                <p className="font-bold mb-1">Payment Confirmation Notice:</p>
                                <p>Screenshots from BscScan.com and TronScan.org will not be accepted as proof of payment. Kindly upload a screenshot directly from your wallet or exchange showing the transaction details.</p>
                            </div>

                            <Button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-yellow-500 hover:from-blue-600 hover:to-yellow-600 text-white font-bold text-lg py-6 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300">
                                Submit Deposit Request
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
             <Card className="bg-card/80 backdrop-blur-sm">
                <CardHeader>
                    <CardTitle>Deposit history</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>USDT Sent</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Wallet</TableHead>
                                <TableHead>Address</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Request Date</TableHead>
                                <TableHead>Slip</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {history.length > 0 ? history.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell>{item.usdtAmount}</TableCell>
                                    <TableCell>{item.amount}</TableCell>
                                    <TableCell>{item.wallet}</TableCell>
                                    <TableCell className="font-mono">{item.address}</TableCell>
                                    <TableCell>
                                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${item.status === 'Completed' ? 'bg-green-100 text-green-800' : item.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                                            {item.status}
                                        </span>
                                    </TableCell>
                                    <TableCell>{item.requestDate}</TableCell>
                                    <TableCell>
                                        {item.slip && (
                                            <Dialog>
                                                <DialogTrigger asChild>
                                                    <Image src={item.slip} alt="Deposit slip" width={100} height={50} className="rounded-md border cursor-pointer" />
                                                </DialogTrigger>
                                                <DialogContent>
                                                    <DialogHeader>
                                                        <DialogTitle>Deposit Slip</DialogTitle>
                                                    </DialogHeader>
                                                    <Image src={item.slip} alt="Deposit slip" width={600} height={800} className="w-full h-auto" />
                                                </DialogContent>
                                            </Dialog>
                                        )}
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center text-muted-foreground">No deposit history found.</TableCell>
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
