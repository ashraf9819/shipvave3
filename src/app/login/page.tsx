
"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Captcha, CaptchaRef } from "@/components/captcha";
import { User, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState, useRef } from "react";
import { Logo } from "@/components/logo";
import { auth } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const captchaRef = useRef<CaptchaRef>(null);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    signInWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        toast({ title: "Login Successful", description: "Redirecting to dashboard..." });
        router.push('/dashboard');
      })
      .catch((error) => {
        toast({
            variant: "destructive",
            title: "Login Failed",
            description: "Invalid email or password.",
        });
        captchaRef.current?.generateCaptcha();
      });
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4">
      <div className="absolute inset-0 z-0 opacity-10">
        <Image
          src="https://placehold.co/1920x1080.png"
          alt="Shipping background"
          layout="fill"
          objectFit="cover"
          className="filter grayscale"
          data-ai-hint="shipping containers background"
        />
        <div className="absolute inset-0 bg-background/80"></div>
      </div>
      <div className="w-full max-w-sm z-10">
        <div className="flex justify-center mb-8">
            <Logo />
        </div>
        <Card className="rounded-2xl shadow-2xl bg-card/80 backdrop-blur-sm border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-headline text-foreground">Welcome Back!</CardTitle>
            <CardDescription className="text-muted-foreground">
              To keep connected with us please login with your personal information.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                 <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input id="email" name="email" type="email" placeholder="Enter your Email" required className="bg-background rounded-full h-12 pl-12 placeholder-muted-foreground"/>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                 <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input id="password" name="password" type="password" required className="bg-background rounded-full h-12 pl-12 placeholder-muted-foreground" placeholder="Password"/>
                </div>
              </div>
              <Captcha ref={captchaRef} />
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-full h-12 text-lg transition-all duration-300 transform hover:scale-105">
                LOGIN
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex-col gap-4">
             <div className="text-center text-sm">
                <Link href="#" className="text-muted-foreground hover:text-primary hover:underline">
                    Forgot password?
                </Link>
            </div>
            <p className="text-sm text-muted-foreground">
              Don't have an account?{" "}
              <Link href="/signup" className="font-semibold text-primary hover:underline">
                Sign up
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
