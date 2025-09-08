
"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Eye, EyeOff, Trash2, Search } from "lucide-react";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';

interface User {
    uid: string;
    name: string;
    email: string;
    password?: string;
}

interface SupportTicket {
    id: number;
    user: User | null;
    subject: string;
    message: string;
    createdAt: string;
    screenshot?: string;
}

const SUPPORT_TICKETS_KEY = 'next-trade-support-tickets';
const USERS_KEY = 'next-trade-users';

export default function CustomerReportPage() {
    const [allTickets, setAllTickets] = useState<SupportTicket[]>([]);
    const [filteredTickets, setFilteredTickets] = useState<SupportTicket[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
    const { toast } = useToast();

    useEffect(() => {
        const storedTickets: SupportTicket[] = JSON.parse(localStorage.getItem(SUPPORT_TICKETS_KEY) || '[]');
        const allUsers: User[] = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
        
        // Enrich ticket user data with password from the main user list
        const ticketsWithFullUserData = storedTickets.map(ticket => {
            if (ticket.user) {
                const fullUser = allUsers.find(u => u.uid === ticket.user?.uid);
                return { ...ticket, user: fullUser || ticket.user };
            }
            return ticket;
        });

        setAllTickets(ticketsWithFullUserData);
        setFilteredTickets(ticketsWithFullUserData);
    }, []);

    useEffect(() => {
        const lowercasedQuery = searchQuery.toLowerCase();
        const filtered = allTickets.filter(ticket =>
            ticket.subject.toLowerCase().includes(lowercasedQuery) ||
            ticket.message.toLowerCase().includes(lowercasedQuery) ||
            ticket.user?.name.toLowerCase().includes(lowercasedQuery) ||
            ticket.user?.email.toLowerCase().includes(lowercasedQuery) ||
            ticket.user?.uid.toLowerCase().includes(lowercasedQuery)
        );
        setFilteredTickets(filtered);
    }, [searchQuery, allTickets]);
    
    const handleDeleteTicket = (ticketId: number) => {
        const updatedTickets = allTickets.filter(ticket => ticket.id !== ticketId);
        setAllTickets(updatedTickets);
        localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(updatedTickets));
        toast({
            variant: "destructive",
            title: "Ticket Deleted",
            description: "The support ticket has been permanently removed.",
        });
    };

    const togglePasswordVisibility = (userId: string) => {
        setVisiblePasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold">Customer Reports</h1>
                 <div className="relative w-full max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search reports..." 
                        className="h-12 rounded-full bg-background pl-10"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>
             {filteredTickets.length > 0 ? (
                <div className="space-y-4">
                    {filteredTickets.map((ticket) => (
                        <Card key={ticket.id}>
                            <CardHeader className="flex flex-row items-start justify-between">
                                <div>
                                    <CardTitle>{ticket.subject}</CardTitle>
                                    <CardDescription>
                                        Received on {new Date(ticket.createdAt).toLocaleString()}
                                    </CardDescription>
                                </div>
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
                                                This action cannot be undone. This will permanently delete this support ticket.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleDeleteTicket(ticket.id)}>
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {ticket.user && (
                                     <>
                                        <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
                                             <h4 className="font-semibold text-sm">Submitted by:</h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2 text-xs">
                                                <p><span className="font-medium text-muted-foreground">Name:</span> {ticket.user.name}</p>
                                                <p><span className="font-medium text-muted-foreground">Email:</span> {ticket.user.email}</p>
                                                <p><span className="font-medium text-muted-foreground">User UID:</span> {ticket.user.uid}</p>
                                                <div className="flex items-center gap-1">
                                                    <span className="font-medium text-muted-foreground">Password:</span>
                                                    <span className="min-w-[70px]">
                                                        {visiblePasswords[ticket.user.uid] ? (ticket.user.password || 'N/A') : '••••••••'}
                                                    </span>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => togglePasswordVisibility(ticket.user.uid!)}>
                                                        {visiblePasswords[ticket.user.uid] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                     </>
                                )}
                                <Separator />
                                <div className="space-y-2">
                                     <h4 className="font-semibold text-sm">Message:</h4>
                                     <p className="text-sm text-muted-foreground whitespace-pre-wrap p-4 bg-muted/30 rounded-lg">{ticket.message}</p>
                                </div>
                                {ticket.screenshot && (
                                    <>
                                        <Separator />
                                        <div className="space-y-2">
                                            <h4 className="font-semibold text-sm">Attached Screenshot:</h4>
                                            <Dialog>
                                                <DialogTrigger asChild>
                                                    <Image 
                                                        src={ticket.screenshot} 
                                                        alt="User uploaded screenshot" 
                                                        width={200} 
                                                        height={120} 
                                                        className="rounded-lg border cursor-pointer hover:opacity-80 transition-opacity object-cover" 
                                                        data-ai-hint="receipt document"
                                                    />
                                                </DialogTrigger>
                                                <DialogContent className="max-w-3xl">
                                                    <DialogHeader>
                                                        <DialogTitle>Screenshot</DialogTitle>
                                                    </DialogHeader>
                                                    <Image 
                                                        src={ticket.screenshot}
                                                        alt="User uploaded screenshot" 
                                                        width={800} 
                                                        height={600} 
                                                        className="rounded-lg object-contain w-full h-full" 
                                                    />
                                                </DialogContent>
                                            </Dialog>
                                        </div>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card>
                    <CardContent className="p-6 text-center text-muted-foreground">
                        {searchQuery ? `No reports found for "${searchQuery}".` : "No support tickets have been submitted yet."}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
