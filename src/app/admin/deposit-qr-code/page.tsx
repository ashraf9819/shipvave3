
"use client";

import { useState, useEffect } from 'react';
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import { Upload, Ship } from 'lucide-react';

const DEPOSIT_SETTINGS_KEY = 'next-trade-deposit-settings';
const CONTAINER_IMAGE_KEY = 'next-trade-container-image';

interface DepositSettings {
    qrCodeUrl: string;
    bep20Address: string;
}

export default function DepositQrCodePage() {
    const { toast } = useToast();
    
    // State for deposit settings
    const [settings, setSettings] = useState<DepositSettings>({
        qrCodeUrl: 'https://storage.googleapis.com/studioprompt-hosting-apps-pub/qr-code-new.png',
        bep20Address: '0x342983ca91ab06a31847282e1a477d4416d0cedb',
    });
    const [newQrCodeFile, setNewQrCodeFile] = useState<File | null>(null);
    const [qrPreview, setQrPreview] = useState<string>(settings.qrCodeUrl);

    // State for container image
    const [containerImageUrl, setContainerImageUrl] = useState<string>('https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/adc63ce6-9909-4134-bb11-ff4565ac6353.jpg');
    const [newContainerImageFile, setNewContainerImageFile] = useState<File | null>(null);
    const [containerImagePreview, setContainerImagePreview] = useState<string>(containerImageUrl);


    useEffect(() => {
        // Load deposit settings
        const storedSettings = localStorage.getItem(DEPOSIT_SETTINGS_KEY);
        if (storedSettings) {
            const parsedSettings = JSON.parse(storedSettings);
            setSettings(parsedSettings);
            setQrPreview(parsedSettings.qrCodeUrl);
        } else {
             localStorage.setItem(DEPOSIT_SETTINGS_KEY, JSON.stringify(settings));
        }
        
        // Load container image
        const storedContainerImage = localStorage.getItem(CONTAINER_IMAGE_KEY);
        if (storedContainerImage) {
            setContainerImageUrl(storedContainerImage);
            setContainerImagePreview(storedContainerImage);
        } else {
            localStorage.setItem(CONTAINER_IMAGE_KEY, containerImageUrl);
        }

    }, []);

    const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setSettings(prev => ({ ...prev, [name]: value }));
    };

    const handleQrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setNewQrCodeFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setQrPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleContainerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setNewContainerImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setContainerImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveDepositChanges = () => {
        let updatedSettings = { ...settings };

        if (newQrCodeFile) {
            updatedSettings.qrCodeUrl = qrPreview;
        }

        localStorage.setItem(DEPOSIT_SETTINGS_KEY, JSON.stringify(updatedSettings));
        setSettings(updatedSettings);

        toast({
            title: 'Settings Saved',
            description: 'The deposit QR code and addresses have been updated.',
        });
    };
    
    const handleSaveContainerImage = () => {
        let updatedImageUrl = containerImageUrl;
        if (newContainerImageFile) {
            updatedImageUrl = containerImagePreview;
        }

        localStorage.setItem(CONTAINER_IMAGE_KEY, updatedImageUrl);
        setContainerImageUrl(updatedImageUrl);

        toast({
            title: 'Image Saved',
            description: 'The container image has been updated.',
        });
    };


    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-semibold">Deposit & Site Image Management</h1>
            <div className="grid md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Manage Deposit Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex flex-col items-center gap-4">
                             <Image
                                src={qrPreview}
                                alt="USDT-BEP20 QR Code"
                                width={150}
                                height={150}
                                className="rounded-lg border-2 border-muted"
                                data-ai-hint="qr code"
                            />
                            <Button asChild variant="outline">
                                <label className="cursor-pointer">
                                    <Upload className="mr-2 h-4 w-4" />
                                    Change QR Code
                                    <input type="file" className="hidden" accept="image/*" onChange={handleQrFileChange} />
                                </label>
                            </Button>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="bep20Address">USDT-BEP20 Address</Label>
                            <Input
                                id="bep20Address"
                                name="bep20Address"
                                value={settings.bep20Address}
                                onChange={handleAddressChange}
                                className="font-mono"
                            />
                        </div>
                        <div className="flex justify-end pt-4">
                            <Button onClick={handleSaveDepositChanges}>Save Changes</Button>
                        </div>
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <CardTitle>Manage Container Image</CardTitle>
                        <CardDescription>This image appears on the user's "Gift Crate" page.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex flex-col items-center gap-4">
                            <Image
                                src={containerImagePreview}
                                alt="Container Image"
                                width={200}
                                height={200}
                                className="rounded-lg border-2 border-muted object-contain"
                                data-ai-hint="container ship"
                            />
                            <Button asChild variant="outline">
                                <label className="cursor-pointer">
                                    <Upload className="mr-2 h-4 w-4" />
                                    Change Image
                                    <input type="file" className="hidden" accept="image/*" onChange={handleContainerFileChange} />
                                </label>
                            </Button>
                        </div>
                        <div className="flex justify-end pt-4">
                            <Button onClick={handleSaveContainerImage}>Save Changes</Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

    
