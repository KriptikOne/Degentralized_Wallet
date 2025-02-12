import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { SiDogecoin } from "react-icons/si";

export default function NavHeader() {
  return (
    <header className="border-b">
      <div className="container mx-auto px-4 py-4">
        <nav className="flex items-center justify-between">
          <Link href="/">
            <a className="flex items-center gap-2 text-xl font-bold text-primary">
              <SiDogecoin className="h-6 w-6" />
              <span>DogeWallet</span>
            </a>
          </Link>
          
          <div className="flex gap-4">
            <Link href="/create">
              <Button variant="outline">Create Wallet</Button>
            </Link>
            <Link href="/import">
              <Button variant="outline">Import Wallet</Button>
            </Link>
            <Link href="/inscriptions">
              <Button variant="outline">Inscriptions</Button>
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
