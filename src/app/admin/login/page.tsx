
"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import React, { useState } from "react";
import Link from "next/link";
import { Mail, Lock } from "lucide-react";
import { Logo } from "@/components/logo";
import { auth, db } from "@/lib/firebase";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { ref, get } from "firebase/database";

export default function AdminLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Check if the user has an admin role
      const roleRef = ref(db, `roles/${user.uid}`);
      const snapshot = await get(roleRef);

      if (snapshot.exists() && snapshot.val() === 'admin') {
        toast({ title: "Login Successful", description: "Redirecting to dashboard..." });
        router.push('/admin/dashboard');
      } else {
        // Not an admin, show error and sign out
        await signOut(auth);
        toast({
          variant: "destructive",
          title: "Access Denied",
          description: "You do not have permission to access the admin panel.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: "Invalid credentials. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      <div className="w-full max-w-sm">
        <Card className="rounded-2xl shadow-2xl bg-gray-800/60 backdrop-blur-sm border-gray-700">
          <CardContent className="p-8 text-white">
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="text-center mb-8">
                  <Logo className="justify-center mb-2 text-white" />
                  <p className="text-gray-400 mt-2">Admin Portal</p>
              </div>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input id="email" name="email" type="email" required className="bg-gray-700 border-gray-600 rounded-full h-12 pl-12 text-white placeholder-gray-400" placeholder="Username" disabled={isLoading} />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input id="password" name="password" type="password" required className="bg-gray-700 border-gray-600 rounded-full h-12 pl-12 text-white placeholder-gray-400" placeholder="Password" disabled={isLoading} />
              </div>
              <Button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold rounded-full h-12 text-lg transition-all duration-300 transform hover:scale-105" disabled={isLoading}>
                {isLoading ? "LOGGING IN..." : "LOGIN"}
              </Button>
            </form>
            <div className="text-center mt-6 text-sm">
                <Link href="#" className="text-gray-400 hover:text-white hover:underline">
                    Forgot password?
                </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
