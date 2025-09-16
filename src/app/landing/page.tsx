
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetClose, SheetTrigger } from "@/components/ui/sheet";
import { Ship, Globe, Anchor, Mail, Phone, Menu, LifeBuoy, TrendingUp, ShieldCheck, Star, Zap, Cog, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { useState } from "react";
import { LogoCarousel } from "@/components/logo-carousel";

const NavLink = ({ href, children, isMobile = false }: { href: string; children: React.ReactNode, isMobile?: boolean }) => {
  const link = (
    <a href={href} className="text-gray-300 hover:text-white transition-colors text-lg md:text-base">
      {children}
    </a>
  );

  return isMobile ? <SheetClose asChild>{link}</SheetClose> : link;
};

const testimonials = [
  {
    quote: "Shipvave has revolutionized our supply chain. Their real-time tracking and dedicated support are second to none. We've seen a 30% increase in efficiency since partnering with them.",
    name: "John Doe",
    title: "CEO, Global Imports",
    avatar: "https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/only%20one%20man%20smling%20and%20bussines%20man.jpg",
  },
  {
    quote: "As a small business, international shipping was always a challenge. Shipvave made it simple and affordable. Their team is always ready to help. Highly recommended!",
    name: "Jane Smith",
    title: "Founder, Artisan Crafts",
    avatar: "https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/only%20one%20man%20smling%20and%20bussines%20man%20(1).jpg",
  },
   {
    quote: "The reliability and professionalism of Shipvave are unmatched. We trust them with our most critical shipments, and they have never let us down. A truly world-class logistics partner.",
    name: "Samuel Lee",
    title: "Operations Director, TechCorp",
    avatar: "https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/only%20one%20man%20smling%20and%20bussines%20man%20(2).jpg",
  },
];

export default function LandingPage() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  return (
    <div className="bg-gray-900 text-white font-body">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-gray-900/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between">
            <Link href="/">
              <Logo className="text-white" />
            </Link>
            <nav className="hidden md:flex items-center gap-8">
              <NavLink href="#about">About Us</NavLink>
              <NavLink href="#services">Services</NavLink>
              <NavLink href="#contact">Contact Us</NavLink>
            </nav>
            <div className="hidden md:block">
              <Button asChild variant="outline" className="border-blue-400 text-blue-400 hover:bg-blue-400 hover:text-white transition-all">
                <Link href="/login">Login</Link>
              </Button>
            </div>
            {/* Mobile Menu */}
            <div className="md:hidden">
                <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <Menu className="h-6 w-6" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-3/4 max-w-sm bg-gray-900 border-gray-800 text-white p-0">
                         <div className="flex h-full flex-col">
                            <div className="p-4 border-b border-gray-800">
                                <Link href="/" onClick={() => setIsMobileMenuOpen(false)}>
                                    <Logo className="text-white" />
                                </Link>
                            </div>
                            <nav className="flex flex-col gap-6 p-6">
                                <NavLink href="#about" isMobile>About Us</NavLink>
                                <NavLink href="#services" isMobile>Services</NavLink>
                                <NavLink href="#contact" isMobile>Contact Us</NavLink>
                            </nav>
                            <div className="mt-auto p-6">
                                <SheetClose asChild>
                                    <Button asChild variant="outline" className="w-full border-blue-400 text-blue-400 hover:bg-blue-400 hover:text-white transition-all">
                                        <Link href="/login">Login</Link>
                                    </Button>
                                </SheetClose>
                            </div>
                         </div>
                    </SheetContent>
                </Sheet>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-20">
        {/* Hero Section */}
        <section className="relative py-25 md:py-40 text-center bg-cover bg-center" style={{backgroundImage: "linear-gradient(rgba(17, 24, 39, 0.8), rgba(17, 24, 39, 0.8)), url('https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/shp1%20(1).jpg')"}} data-ai-hint="shipping container terminal">
           <div className="container mx-auto px-4 sm:px-6 lg:px-8">
              <h2 className="text-4xl md:text-6xl font-extrabold font-headline leading-tight tracking-tight text-white drop-shadow-lg">
                Global Logistics, Simplified.
              </h2>
              <p className="mt-6 max-w-3xl mx-auto text-lg md:text-xl text-gray-300 drop-shadow-md">
                Shipvave is your trusted partner in navigating the complexities of international shipping. We deliver efficiency, reliability, and peace of mind.
              </p>
              <div className="mt-10">
                <Button asChild size="lg" className="bg-blue-500 hover:bg-blue-600 text-white font-bold text-lg px-10 py-6 rounded-lg shadow-lg transform hover:scale-105 transition-transform">
                  <Link href="/login">Get Started</Link>
                </Button>
              </div>
            </div>
        </section>

        {/* Trusted By Section */}
        <section className="py-16 bg-gray-800/50">
          <div className="container mx-auto px-5 sm:px-6 lg:px-8 text-center">
            <h3 className="text-xl font-bold font-headline text-blue-400 mb-8">
                Trusted by the world's leading companies
            </h3>
            <LogoCarousel />
          </div>
        </section>

        {/* About Us Section */}
        <section id="about" className="py-20 bg-gray-900">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h3 className="text-3xl font-bold font-headline text-blue-400">About Shipvave</h3>
                <p className="mt-4 text-gray-300">
                  Founded on the principle of seamless logistics, Shipvave has grown into a global leader in container shipping and supply chain management. Our mission is to connect the world through innovative and sustainable shipping solutions, ensuring your cargo reaches its destination safely and on time.
                </p>
                <p className="mt-4 text-gray-300">
                  We leverage cutting-edge technology and a worldwide network of experts to provide unparalleled service and transparency. Trust us to be the anchor of your supply chain.
                </p>
              </div>
              <div className="relative h-[32rem] w-full rounded-lg overflow-hidden shadow-2xl">
                 <Image src="https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/Shipvave%20(1).png" alt="Shipvave Team" fill className="object-cover" data-ai-hint="logistics team meeting" />
              </div>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section id="services" className="py-20 bg-gray-800 relative bg-cover bg-center" style={{backgroundImage: "linear-gradient(rgba(31, 41, 55, 0.9), rgba(31, 41, 55, 0.9)), url('https://raw.githubusercontent.com/ashraf9819/shipvave-assets/main/cont-bg.jpg')"}} data-ai-hint="shipping containers background">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h3 className="text-3xl font-bold font-headline text-blue-400">Our Core Services</h3>
            <p className="mt-4 max-w-2xl mx-auto text-gray-300">
              A comprehensive suite of services designed for modern logistics.
            </p>
            <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className="bg-gray-900/50 border-gray-700 text-center hover:border-blue-400 transition-all transform hover:-translate-y-2 backdrop-blur-sm">
                <CardContent className="p-8">
                  <div className="p-4 bg-gray-800/50 rounded-full inline-block">
                    <Globe className="h-10 w-10 text-blue-400" />
                  </div>
                  <h4 className="mt-4 text-xl font-semibold text-white">Global Shipping</h4>
                  <p className="mt-2 text-gray-400">
                    FCL and LCL options to any port worldwide with transparent tracking.
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-gray-900/50 border-gray-700 text-center hover:border-blue-400 transition-all transform hover:-translate-y-2 backdrop-blur-sm">
                <CardContent className="p-8">
                  <div className="p-4 bg-gray-800/50 rounded-full inline-block">
                    <Anchor className="h-10 w-10 text-blue-400" />
                  </div>
                   <h4 className="mt-4 text-xl font-semibold text-white">Supply Chain</h4>
                  <p className="mt-2 text-gray-400">
                    End-to-end solutions, from warehousing and distribution to last-mile delivery.
                  </p>
                </CardContent>
              </Card>
               <Card className="bg-gray-900/50 border-gray-700 text-center hover:border-blue-400 transition-all transform hover:-translate-y-2 backdrop-blur-sm">
                <CardContent className="p-8">
                   <div className="p-4 bg-gray-800/50 rounded-full inline-block">
                    <Ship className="h-10 w-10 text-blue-400" />
                  </div>
                   <h4 className="mt-4 text-xl font-semibold text-white">Customs Brokerage</h4>
                  <p className="mt-2 text-gray-400">
                    Hassle-free customs clearance with our expert brokerage services.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Why Choose Us Section */}
        <section id="why-choose-us" className="py-20 bg-gray-900">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h3 className="text-3xl font-bold font-headline text-blue-400">Why Choose Shipvave?</h3>
            <p className="mt-4 max-w-2xl mx-auto text-gray-300">
              Experience the Shipvave difference. We are committed to providing you with the best service possible through innovation, reliability, and a customer-centric approach.
            </p>
            <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
                <Card className="bg-gray-800/50 border-gray-700 hover:border-blue-400/50 transition-colors">
                    <CardHeader className="flex flex-row items-center gap-4">
                        <Globe className="h-8 w-8 text-blue-400" />
                        <CardTitle className="text-lg text-white">Global Reach</CardTitle>
                    </CardHeader>
                    <CardContent className="text-gray-400 text-left">
                        Our extensive network spans across 150+ countries, ensuring your cargo can reach any destination.
                    </CardContent>
                </Card>
                 <Card className="bg-gray-800/50 border-gray-700 hover:border-blue-400/50 transition-colors">
                    <CardHeader className="flex flex-row items-center gap-4">
                        <Cog className="h-8 w-8 text-blue-400" />
                        <CardTitle className="text-lg text-white">Advanced Technology</CardTitle>
                    </CardHeader>
                    <CardContent className="text-gray-400 text-left">
                        Leverage our state-of-the-art platform for real-time tracking, analytics, and streamlined management.
                    </CardContent>
                </Card>
                 <Card className="bg-gray-800/50 border-gray-700 hover:border-blue-400/50 transition-colors">
                    <CardHeader className="flex flex-row items-center gap-4">
                        <ShieldCheck className="h-8 w-8 text-blue-400" />
                        <CardTitle className="text-lg text-white">Secure Shipments</CardTitle>
                    </CardHeader>
                    <CardContent className="text-gray-400 text-left">
                        We prioritize the safety of your cargo with robust security protocols and comprehensive insurance options.
                    </CardContent>
                </Card>
                 <Card className="bg-gray-800/50 border-gray-700 hover:border-blue-400/50 transition-colors">
                    <CardHeader className="flex flex-row items-center gap-4">
                        <Users className="h-8 w-8 text-blue-400" />
                        <CardTitle className="text-lg text-white">Customer Focus</CardTitle>
                    </CardHeader>
                    <CardContent className="text-gray-400 text-left">
                        Our dedicated support team is available 24/7 to provide expert assistance and personalized solutions.
                    </CardContent>
                </Card>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section id="stats" className="py-20 bg-gray-800 relative bg-cover bg-center" style={{backgroundImage: "linear-gradient(rgba(31, 41, 55, 0.9), rgba(31, 41, 55, 0.9)), url('https://raw.githubusercontent.com/ashraf9819/shipvave-assets/main/map.jpg')"}}>
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div>
                <h4 className="text-4xl font-bold text-blue-400">150+</h4>
                <p className="mt-2 text-gray-400">Countries Served</p>
              </div>
              <div>
                <h4 className="text-4xl font-bold text-blue-400">50M+</h4>
                <p className="mt-2 text-gray-400">Packages Delivered</p>
              </div>
              <div>
                <h4 className="text-4xl font-bold text-blue-400">99.9%</h4>
                <p className="mt-2 text-gray-400">Customer Satisfaction</p>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section id="testimonials" className="py-20 bg-gray-900">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12">
                    <h3 className="text-3xl font-bold font-headline text-blue-400">What Our Clients Say</h3>
                    <p className="mt-4 max-w-2xl mx-auto text-gray-300">
                        We pride ourselves on providing top-notch service. Here's what our customers have to say.
                    </p>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {testimonials.map((testimonial, index) => (
                        <Card key={index} className="bg-gray-800/50 border-gray-700 text-left flex flex-col">
                            <CardContent className="pt-6 flex-grow">
                                <p className="text-gray-300 italic">"{testimonial.quote}"</p>
                            </CardContent>
                            <CardHeader className="flex-row gap-4 items-center pt-4">
                                <Image src={testimonial.avatar} alt={testimonial.name} width={50} height={50} className="rounded-full" data-ai-hint="person portrait"/>
                                <div>
                                    <CardTitle className="text-base text-white">{testimonial.name}</CardTitle>
                                    <p className="text-sm text-gray-400">{testimonial.title}</p>
                                    <div className="flex text-yellow-400 mt-1">
                                        <Star className="h-4 w-4 fill-current" /><Star className="h-4 w-4 fill-current" /><Star className="h-4 w-4 fill-current" /><Star className="h-4 w-4 fill-current" /><Star className="h-4 w-4 fill-current" />
                                    </div>
                                </div>
                            </CardHeader>
                        </Card>
                    ))}
                </div>
            </div>
        </section>
        
        {/* Contact Us Section */}
        <section id="contact" className="py-20 bg-gray-800">
           <div className="container mx-auto px-4 sm:px-6 lg:px-8">
             <div className="max-w-3xl mx-auto text-center">
                <h3 className="text-3xl font-bold font-headline text-blue-400">Get in Touch</h3>
                <p className="mt-4 text-gray-300">
                    Have a question or need a quote? Our team is ready to help you with all your shipping needs.
                </p>
            </div>
             <div className="mt-12 grid md:grid-cols-2 gap-12 items-start">
                <div className="space-y-8">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-gray-900/50 rounded-full">
                            <Mail className="h-6 w-6 text-blue-400"/>
                        </div>
                        <div>
                            <h4 className="text-lg font-semibold text-white">Email Us</h4>
                            <p className="text-gray-400">Send us an email and we'll get back to you shortly.</p>
                            <a href="mailto:contact@shipvave.com" className="text-blue-400 hover:underline">contact@shipvave.com</a>
                        </div>
                    </div>
                     <div className="flex items-start gap-4">
                        <div className="p-3 bg-gray-900/50 rounded-full">
                            <Phone className="h-6 w-6 text-blue-400"/>
                        </div>
                        <div>
                            <h4 className="text-lg font-semibold text-white">Call Us</h4>
                            <p className="text-gray-400">Speak with one of our logistics experts directly.</p>
                            <a href="tel:+1234567890" className="text-blue-400 hover:underline">+1 (202) 959-2320</a>
                        </div>
                    </div>
                </div>
                <Card className="bg-gray-900/50 border-gray-700">
                    <CardContent className="p-6">
                        <form className="space-y-4">
                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name" className="text-gray-400">Name</Label>
                                    <Input id="name" placeholder="Your Name" className="bg-gray-800 border-gray-600 h-12 rounded-lg text-white" />
                                </div>
                                 <div className="space-y-2">
                                    <Label htmlFor="email" className="text-gray-400">Email</Label>
                                    <Input id="email" type="email" placeholder="your.email@example.com" className="bg-gray-800 border-gray-600 h-12 rounded-lg text-white" />
                                </div>
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="message" className="text-gray-400">Message</Label>
                                <Textarea id="message" placeholder="How can we help you?" className="bg-gray-800 border-gray-600 rounded-lg text-white" rows={5} />
                            </div>
                            <Button type="submit" className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold h-12 rounded-lg">
                                Send Message
                            </Button>
                        </form>
                    </CardContent>
                </Card>
             </div>
           </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-8 bg-gray-900 border-t border-gray-800">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-400">
          <p>&copy; {new Date().getFullYear()} Shipvave. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  );
}
