import { useState } from 'react';
import { Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { speakText, stopSpeaking } from '@/lib/helpers';

interface VoiceButtonProps {
  text: string;
}

export function VoiceButton({ text }: VoiceButtonProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handleSpeak = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      speakText(text, () => setIsSpeaking(false));
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleSpeak}
      className="h-7 px-2 text-muted-foreground hover:text-primary"
    >
      {isSpeaking ? (
        <>
          <VolumeX className="h-3.5 w-3.5 mr-1" />
          <span className="text-xs">Stop</span>
        </>
      ) : (
        <>
          <Volume2 className="h-3.5 w-3.5 mr-1" />
          <span className="text-xs">Listen</span>
        </>
      )}
    </Button>
  );
}
