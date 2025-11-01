import { Sparkles } from "lucide-react";

export const WelcomeMessage = () => {
  return (
    <div className="flex flex-col items-start max-w-3xl mx-auto mb-6">
      <div className="bg-ai-message p-4 rounded-lg rounded-tl-none shadow-xl border border-border">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Welcome to Garrison AI!</h2>
        </div>
        <p className="text-foreground mb-2">
          I can create new images or edit existing ones based on your text prompt.
        </p>
        <ul className="list-disc ml-5 text-sm text-muted-foreground space-y-1">
          <li>
            To <strong className="text-foreground">generate</strong>: Just type your
            detailed prompt (e.g., "A photo of a futuristic city in neon rain").
          </li>
          <li>
            To <strong className="text-foreground">edit</strong>: Click the paperclip icon,
            upload an image, and then provide instructions (e.g., "Change the car to red and
            add a dog on the roof").
          </li>
        </ul>
      </div>
    </div>
  );
};
