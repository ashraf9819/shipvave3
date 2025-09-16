import { cn } from '@/lib/utils';
import Image from 'next/image';

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Image 
        src="https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/Logo_for_Shipvave.png"
        alt="ShipVave Logo"
        width={40}
        height={40}
        className="rounded-lg"
      />
      <h1 className={cn("text-xl font-bold text-foreground whitespace-nowrap", className)}>
        ShipVave
      </h1>
    </div>
  );
}
