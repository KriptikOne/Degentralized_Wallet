import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AlertTriangle } from "lucide-react";

interface SeedPhraseWarningProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function SeedPhraseWarning({ isOpen, onConfirm, onCancel }: SeedPhraseWarningProps) {
  return (
    <AlertDialog open={isOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            Important Security Warning
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <p className="font-semibold text-destructive">
              ALWAYS BACK UP YOUR SEED PHRASE AND NEVER SHARE IT WITH ANYONE!
            </p>
            <p>
              Your seed phrase is the only way to recover your wallet if you lose access.
              Keep it in a safe place and never share it with anyone, not even the Degentralized Wallet team.
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>Write it down on paper or store it securely offline</li>
              <li>Never share it with anyone or enter it on any website</li>
              <li>Anyone with your seed phrase can access your funds</li>
              <li>Degentralized Wallet never stores your seed phrase on any server</li>
            </ul>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            I Understand, Continue
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
