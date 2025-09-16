
"use client";

import React from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import Image from 'next/image';

const logos = [
  { name: 'Novan', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/Untitled_design__2_-removebg-preview.png' },
  { name: 'Figma', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/figma.png' },
  { name: 'Riot Games', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/riotgame.png' },
  { name: 'Google', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/contenful.png'},
  { name: 'Amazon', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/amazon.png' },
  { name: 'Microsoft', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/microsoft.png' },
  { name: 'Apple', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/apple.png' },
  { name: 'Samsung', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/samsung.png' },
  { name: 'Intel', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/shipvave.png' },
  { name: 'Stack Overflow', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/stackoverflow.png' },
  { name: 'Kubernetes', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/kuberne.png' },
  { name: 'Unilever', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/spacex.png' },
  { name: 'Nike', src: 'https://raw.githubusercontent.com/ashraf9819/shipvave-assets/refs/heads/main/nike.png' },
];


export function LogoCarousel() {
  return (
    <div className="relative overflow-hidden w-full max-w-6xl mx-auto">
      <div
        className="absolute inset-0 z-10"
        style={{
          background:
            'linear-gradient(to right,rgb(17, 24, 39) 0%, rgba(31, 41, 55, 0) 10%, rgba(31, 41, 55, 0) 90%,rgb(17, 24, 39) 100%)',
        }}
      />
      <div className="flex animate-scroll hover:pause">
        {[...logos, ...logos].map((logo, index) => (
          <div key={index} className="flex-shrink-0 mx-8 flex items-center justify-center" style={{ width: '150px' }}>
            <Image
              src={logo.src}
              alt={logo.name}
              width={150}
              height={60}
              className="object-contain filter grayscale brightness-0 invert"
            />
          </div>
        ))}
      </div>
      <style jsx>{`
        @keyframes scroll {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-100%);
          }
        }
        .animate-scroll {
          display: flex;
          width: calc(150px * ${logos.length * 2} + 2rem * ${logos.length * 2});
          animation: scroll 80s linear infinite;
        }
        .hover\\:pause:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}

    