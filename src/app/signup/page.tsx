
"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Logo } from "@/components/logo";
import { countries } from "@/lib/countries";
import React, { useState, useEffect, Suspense, useRef } from "react";
import { User, Mail, Lock, Phone, Globe, Gift, Eye, EyeOff, Info, KeyRound } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { auth, db } from "@/lib/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { ref, set, get, query, orderByChild, equalTo } from "firebase/database";
import { Captcha, CaptchaRef } from "@/components/captcha";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [contactNumber, setContactNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referralId, setReferralId] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState('');
  const [email, setEmail] = useState('');
  const captchaRef = useRef<CaptchaRef>(null);

  useEffect(() => {
    const refFromUrl = searchParams.get('ref');
    if (refFromUrl) {
      setReferralId(refFromUrl);
    }
  }, [searchParams]);

  const handleCountryChange = (countryValue: string) => {
    const selectedCountry = countries.find(c => c.value === countryValue);
    if (selectedCountry) {
        setContactNumber(selectedCountry.code + " ");
        setSelectedCountryCode(selectedCountry.code);
    }
  };

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const form = e.currentTarget;
    const formData = new FormData(form);
    const fullname = formData.get('fullname') as string;
    const countryValue = formData.get('country') as string;
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirm-password') as string;
    const captchaInput = formData.get('captcha') as string;

    const finalReferralId = searchParams.get('ref') || (formData.get('referral') as string);


    if (captchaRef.current && !captchaRef.current.validateCaptcha(captchaInput)) {
        toast({ variant: "destructive", title: "Invalid Captcha", description: "Please try the captcha again." });
        setIsSubmitting(false);
        captchaRef.current.generateCaptcha();
        return;
    }

    const phoneDigits = contactNumber.replace(selectedCountryCode, '').replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
         toast({ variant: "destructive", title: "Invalid Contact Number", description: "Please enter a valid contact number with 7 to 15 digits." });
        setIsSubmitting(false);
        return;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
        toast({ variant: "destructive", title: "Invalid Password", description: "Password must be at least 8 characters long and contain one uppercase, one lowercase, one number, and one special character." });
        setIsSubmitting(false);
        captchaRef.current?.generateCaptcha();
        return;
    }

    if (password !== confirmPassword) {
      toast({ variant: "destructive", title: "Signup Failed", description: "Passwords do not match." });
      setIsSubmitting(false);
      captchaRef.current?.generateCaptcha();
      return;
    }

    try {
        if (finalReferralId) {
            const usersRefQuery = query(ref(db, 'users'), orderByChild('referralId'), equalTo(finalReferralId));
            const snapshot = await get(usersRefQuery);
            if (!snapshot.exists()) {
                toast({ variant: "destructive", title: "Invalid Referral ID", description: "The provided referral ID does not exist." });
                setIsSubmitting(false);
                captchaRef.current?.generateCaptcha();
                return;
            }
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        const subscriptionEndDate = new Date();
        subscriptionEndDate.setDate(subscriptionEndDate.getDate() + 25);

        const newUserProfile = {
            id: `SIP${Math.floor(10000000 + Math.random() * 90000000)}`,
            name: fullname,
            email: email,
            mobile: contactNumber,
            password: password, // Storing password for admin view
            country: countries.find(c => c.value === countryValue)?.label || countryValue,
            investWallet: "$0.00",
            investWalletPremium: "$0.00",
            monthlyIncome: "$0.00",
            totalIncome: "$0.00",
            subscription: "$0.00",
            oneYearIncome: "$0.00",
            bonusSubscription: "$0.00",
            containerWallet: "0C",
            monthlyRent: "$0.00",
            referralId: `REF-${Math.random().toString(36).substring(2, 11).toUpperCase()}`,
            referralEarnings: "$0.00",
            referredBy: finalReferralId || null,
            createdAt: new Date().toISOString(),
            subscriptionEndDate: subscriptionEndDate.toISOString(),
            avatarUrl: '',
        };

        await set(ref(db, 'users/' + user.uid), newUserProfile);
        
        const welcomeMessageRef = ref(db, 'messages/' + Date.now());
        await set(welcomeMessageRef, {
            id: Date.now(),
            content: `${fullname} has just joined from ${newUserProfile.country}.`
        });

        toast({ title: "Registration Successful", description: "Your account has been created." });
        router.push('/login');

    } catch (error: any) {
        let errorMessage = "An unexpected error occurred.";
        if (error.code === 'auth/email-already-in-use') {
            errorMessage = "This email address is already in use.";
        } else {
          console.error("Signup Error:", error);
        }
        toast({ variant: "destructive", title: "Signup Failed", description: errorMessage });
        captchaRef.current?.generateCaptcha();
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-4">
      <div className="absolute inset-0 z-0 opacity-10">
        <Image
          src="https://placehold.co/1920x1080.png"
          alt="Shipping background"
          fill
          className="object-cover filter grayscale"
          data-ai-hint="shipping containers background"
        />
        <div className="absolute inset-0 bg-background/80"></div>
      </div>
      <div className="w-full max-w-md py-8 z-10">
        <div className="flex justify-center mb-8">
            <Logo />
        </div>
        <Card className="rounded-2xl shadow-2xl bg-card/80 backdrop-blur-sm border-border">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-headline text-foreground">Create Account</CardTitle>
            <CardDescription className="text-muted-foreground">Join ShipVave today!</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullname">Full Name</Label>
                <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input id="fullname" name="fullname" placeholder="John Doe" required disabled={isSubmitting} className="bg-background rounded-full h-12 pl-12 placeholder-muted-foreground" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                 <div className="relative">
                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground z-10" />
                    <Select name="country" required onValueChange={handleCountryChange} disabled={isSubmitting}>
                      <SelectTrigger id="country" className="bg-background rounded-full h-12 pl-12 placeholder-muted-foreground">
                        <SelectValue placeholder="Select your country" />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((country) => (
                          <SelectItem key={country.value} value={country.value}>
                            {country.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                 </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact">Contact Number</Label>
                 <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        id="contact" 
                        name="contact" 
                        type="tel" 
                        placeholder="Contact number" 
                        required 
                        disabled={isSubmitting}
                        className="bg-background rounded-full h-12 pl-12 placeholder-muted-foreground"
                        value={contactNumber}
                        onChange={(e) => setContactNumber(e.target.value)}
                     />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        id="email" 
                        name="email" 
                        type="email" 
                        placeholder="you@example.com" 
                        required 
                        disabled={isSubmitting}
                        className="bg-background rounded-full h-12 pl-12 placeholder-muted-foreground"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>
                <p className="text-xs text-muted-foreground/80 px-4">Please enter the correct email address. This cannot be changed later.</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                   <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-4 w-4 text-muted-foreground cursor-pointer" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <ul className="list-disc list-inside text-xs space-y-1">
                          <li>Minimum 8 characters</li>
                          <li>At least 1 uppercase letter (A-Z)</li>
                          <li>At least 1 lowercase letter (a-z)</li>
                          <li>At least 1 number (0-9)</li>
                          <li>At least 1 special character (@,$,!,%,*,?,&)</li>
                        </ul>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                 <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input id="password" name="password" type={showPassword ? "text" : "password"} required placeholder="Password" disabled={isSubmitting} className="bg-background rounded-full h-12 pl-12 pr-12 placeholder-muted-foreground" />
                    <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm Password</Label>
                 <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input id="confirm-password" name="confirm-password" type={showConfirmPassword ? "text" : "password"} placeholder="Confirm Password" required disabled={isSubmitting} className="bg-background rounded-full h-12 pl-12 pr-12 placeholder-muted-foreground" />
                    <Button type="button" variant="ghost" size="icon" className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                      {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </Button>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="referral">Referral ID (Optional)</Label>
                 <div className="relative">
                    <Gift className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                      id="referral" 
                      name="referral" 
                      placeholder="Enter referral ID" 
                      disabled={isSubmitting || !!searchParams.get('ref')}
                      value={referralId}
                      onChange={(e) => setReferralId(e.target.value)}
                      className="bg-background rounded-full h-12 pl-12 placeholder-muted-foreground" 
                    />
                </div>
              </div>
              
              <Captcha ref={captchaRef} />

              <div className="flex items-center space-x-2 px-2">
                <Checkbox id="terms" required disabled={isSubmitting} />
                <Label htmlFor="terms" className="text-sm font-normal text-muted-foreground">
                  I agree with the website\'s <Link href="#" className="font-semibold text-primary hover:underline">Terms and Conditions</Link>
                </Label>
              </div>

              <Button type="submit" disabled={isSubmitting} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-full h-12 text-lg transition-all duration-300 transform hover:scale-105">
                {isSubmitting ? "REGISTERING..." : "REGISTER NOW"}
              </Button>
            </form>
          </CardContent>
          <div className="p-6 pt-0 flex justify-center">
            <p className="text-sm text-muted-foreground">
              Already a member?{" "}
              <Link href="/login" className="font-semibold text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SignupForm />
    </Suspense>
  );
}
