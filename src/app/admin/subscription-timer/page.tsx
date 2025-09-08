
"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import { Search, Timer, Calendar as CalendarIcon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { db } from '@/lib/firebase';
import { ref, onValue, update } from 'firebase/database';

interface User {
    uid: string;
    name: string;
    email: string;
    createdAt?: string; 
    subscriptionEndDate?: string;
}

export default function SubscriptionTimerPage() {
    const [allUsers, setAllUsers] = useState<User[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [newEndDate, setNewEndDate] = useState<Date | undefined>(undefined);
    const [searchQuery, setSearchQuery] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        const usersRef = ref(db, 'users');
        onValue(usersRef, (snapshot) => {
            const usersData = snapshot.val();
            if (usersData) {
                const usersList = Object.keys(usersData).map(key => ({
                    uid: key,
                    ...usersData[key]
                }));
                setAllUsers(usersList);
            }
        });
    }, []);

    useEffect(() => {
        const lowercasedQuery = searchQuery.toLowerCase();
        const filtered = allUsers.filter(user =>
            user.name.toLowerCase().includes(lowercasedQuery) ||
            user.uid.toLowerCase().includes(lowercasedQuery)
        );
        setFilteredUsers(filtered);
    }, [searchQuery, allUsers]);

    const handleUserSelect = (user: User) => {
        setSelectedUser(user);
        setNewEndDate(user.subscriptionEndDate ? new Date(user.subscriptionEndDate) : undefined);
    };

    const handleSaveSubscription = () => {
        if (!selectedUser || !newEndDate) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Please select a user and a new subscription end date.',
            });
            return;
        }

        const userRef = ref(db, `users/${selectedUser.uid}`);
        update(userRef, { subscriptionEndDate: newEndDate.toISOString() })
            .then(() => {
                toast({
                    title: 'Subscription Updated',
                    description: `Subscription for ${selectedUser.name} has been updated to ${format(newEndDate, 'PPP')}.`,
                });

                // Update selected user's data in the view
                const updatedSelectedUser = { ...selectedUser, subscriptionEndDate: newEndDate.toISOString() };
                setSelectedUser(updatedSelectedUser);
            })
            .catch(() => {
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: 'Failed to update subscription.',
                });
            });
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-semibold flex items-center gap-2">
                <Timer /> User Subscription Management
            </h1>

            <div className="grid md:grid-cols-2 gap-6 items-start">
                <Card>
                    <CardHeader>
                        <CardTitle>Select a User</CardTitle>
                        <CardDescription>Search for a user to view or edit their subscription.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="relative mb-4">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                            <Input
                                placeholder="Search by name or user UID..."
                                className="h-12 pl-10"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2 max-h-96 overflow-y-auto">
                           {filteredUsers.length > 0 ? filteredUsers.map(user => (
                               <div key={user.uid} onClick={() => handleUserSelect(user)} className={cn("p-3 rounded-lg cursor-pointer transition-colors", selectedUser?.uid === user.uid ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                                   <p className="font-semibold">{user.name}</p>
                                   <p className="text-xs">{user.email} ({user.uid})</p>
                                    <p className="text-xs text-muted-foreground">{user.subscriptionEndDate ? `Ends: ${format(new Date(user.subscriptionEndDate), 'PPP')}`: 'No end date'}</p>
                               </div>
                           )) : (
                               <p className="text-muted-foreground text-center p-4">No users found.</p>
                           )}
                        </div>
                    </CardContent>
                </Card>

                {selectedUser && (
                     <Card>
                        <CardHeader>
                            <CardTitle>Edit Subscription for {selectedUser.name}</CardTitle>
                            <CardDescription>
                                Current end date: {selectedUser.subscriptionEndDate ? format(new Date(selectedUser.subscriptionEndDate), 'PPP') : 'Not set'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <Label htmlFor="subscription-date" className="flex items-center gap-2 mb-2"><CalendarIcon className="h-4 w-4" /> New Subscription End Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            className={cn(
                                                "w-full justify-start text-left font-normal h-12",
                                                !newEndDate && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {newEndDate ? format(newEndDate, "PPP") : <span>Pick a date</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                        <Calendar
                                            mode="single"
                                            selected={newEndDate}
                                            onSelect={setNewEndDate}
                                            initialFocus
                                        />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <Button onClick={handleSaveSubscription} className="w-full">
                                Save New Subscription Date
                            </Button>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
