import { useState, useEffect } from "react";
import { DogeGuide } from "@/components/DogeGuide";
import { useLocation } from "wouter";

export default function AIChat() {
  const [, navigate] = useLocation();
  const [showGuide, setShowGuide] = useState(true);
  const [guideOpen, setGuideOpen] = useState(true);

  // Redirect back to home if the guide is closed
  useEffect(() => {
    if (!showGuide) {
      navigate('/');
    }
  }, [showGuide, navigate]);

  return (
    <div>
      <DogeGuide 
        open={guideOpen} 
        onOpenChange={setGuideOpen} 
        setShowGuide={setShowGuide} 
        initialGreeting="Much hello! I'm DogeSeekAI. How can I help with your Degentralized Wallet, Dunes, or DRC-20 tokens today? Wow!"
      />
    </div>
  );
}