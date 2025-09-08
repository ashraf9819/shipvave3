
"use client";

import { UserLayout } from "@/components/user-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LifeBuoy, Mail, Send, Upload, Paperclip } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import Image from "next/image";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";

const SUPPORT_TICKETS_KEY = 'next-trade-support-tickets';

interface User {
    uid: string;
    name: string;
    email: string;
}

interface SupportTicket {
    id: number;
    user: User | null;
    subject: string;
    message: string;
    createdAt: string;
    screenshot?: string;
}

export default function SupportPage() {
    const { toast } = useToast();
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [fileName, setFileName] = useState("No file chosen");
    const [fileDataUrl, setFileDataUrl] = useState<string | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                const userRef = ref(db, `users/${user.uid}`);
                onValue(userRef, (snapshot) => {
                    if (snapshot.exists()) {
                        setCurrentUser({ uid: user.uid, ...snapshot.val() });
                    }
                });
            }
        });
        return () => unsubscribe();
    }, []);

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
        const formData = new FormData(e.currentTarget);
        const subject = formData.get('subject') as string;
        const message = formData.get('message') as string;

        if (!subject || !message) {
            toast({
                variant: "destructive",
                title: "Incomplete Form",
                description: "Please fill out all fields.",
            });
            return;
        }

        const supportTickets: SupportTicket[] = JSON.parse(localStorage.getItem(SUPPORT_TICKETS_KEY) || '[]');
        const newTicket: SupportTicket = {
            id: supportTickets.length > 0 ? Math.max(...supportTickets.map(t => t.id)) + 1 : 1,
            user: currentUser,
            subject,
            message,
            createdAt: new Date().toISOString(),
            screenshot: fileDataUrl || undefined,
        };

        supportTickets.push(newTicket);
        localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(supportTickets));

        toast({
            title: "Message Sent",
            description: "Your support request has been submitted.",
        });

        e.currentTarget.reset();
        setFileName("No file chosen");
        setFileDataUrl(null);
    };

    return (
        <UserLayout>
            <div className="max-w-4xl mx-auto space-y-8">
                <header>
                    <h1 className="text-3xl font-bold font-headline flex items-center gap-3">
                        <LifeBuoy className="text-primary" />
                        Support Center
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Have questions or need help? Reach out to us.
                    </p>
                </header>

                <Card>
                    <CardHeader>
                        <CardTitle>Contact Us</CardTitle>
                        <CardDescription>
                            Fill out the form below and our support team will get back to you as soon as possible.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Full Name</Label>
                                    <Input id="name" placeholder="Enter your full name" value={currentUser?.name || ''} disabled />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">Email Address</Label>
                                    <Input id="email" type="email" placeholder="Enter your email" value={currentUser?.email || ''} disabled />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="subject">Subject</Label>
                                <Input id="subject" name="subject" placeholder="What is your question about?" required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="message">Message</Label>
                                <Textarea id="message" name="message" placeholder="Please describe your issue in detail..." rows={6} required />
                            </div>

                             <div className="space-y-2">
                                <Label htmlFor="slip-file-input" className="flex items-center gap-2 text-muted-foreground">
                                    <Paperclip size={16} /> Upload Screenshot (Optional)
                                </Label>
                                 <div className="relative flex items-center h-12 w-full rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                                    <Button type="button" variant="ghost" className="h-full rounded-l-md rounded-r-none border-r" onClick={() => document.getElementById('slip-file')?.click()}>
                                        <Upload size={16} className="mr-2" />
                                        Choose file
                                    </Button>
                                    <span className="px-3 text-sm text-muted-foreground flex-1">{fileName}</span>
                                    <input type="file" id="slip-file" className="hidden" onChange={handleFileChange} accept="image/*" />
                                </div>
                                {fileDataUrl && (
                                    <div className="mt-4">
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Image src={fileDataUrl} alt="Screenshot preview" width={150} height={80} className="rounded-lg border object-cover cursor-pointer" />
                                            </DialogTrigger>
                                            <DialogContent>
                                                <DialogHeader>
                                                    <DialogTitle>Screenshot Preview</DialogTitle>
                                                </DialogHeader>
                                                 <Image src={fileDataUrl} alt="Screenshot preview" width={600} height={400} className="w-full h-auto rounded-lg" />
                                            </DialogContent>
                                        </Dialog>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end">
                                <Button type="submit">
                                    <Send className="mr-2 h-4 w-4" />
                                    Send Message
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
                
                <Card>
                    <CardHeader>
                        <CardTitle>Our Contact Information</CardTitle>
                    </CardHeader>
                    <CardContent className="flex items-center gap-4 text-muted-foreground">
                        <Mail className="h-5 w-5" />
                        <span>support@shipvave.com</span>
                    </CardContent>
                </Card>
            </div>
        </UserLayout>
    );
}
