import { Download } from "lucide-react";
import { Button } from "./ui/button";

interface ChatMessageProps {
  type: "user" | "ai";
  content: string;
  imageUrl?: string;
  onDownload?: () => void;
}

export const ChatMessage = ({ type, content, imageUrl, onDownload }: ChatMessageProps) => {
  return (
    <div className={`flex max-w-3xl mx-auto ${type === "user" ? "justify-end" : "justify-start"} mb-6`}>
      <div
        className={`p-4 rounded-xl shadow-xl max-w-[80%] ${
          type === "user"
            ? "bg-user-message text-primary-foreground rounded-br-none"
            : "bg-ai-message text-foreground rounded-tl-none border border-border"
        }`}
      >
        {type === "user" ? (
          <p className="whitespace-pre-wrap">{content}</p>
        ) : (
          <>
            {imageUrl && (
              <>
                <img
                  src={imageUrl}
                  alt="Generated"
                  className="rounded-lg mb-3 w-full h-auto max-h-96 object-contain"
                />
                <p className="text-sm text-muted-foreground italic mb-3 pt-2 border-t border-border">
                  Prompt: {content}
                </p>
                {onDownload && (
                  <Button
                    onClick={onDownload}
                    variant="ghost"
                    size="sm"
                    className="text-primary hover:text-primary/80 p-0 h-auto font-semibold"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download High-Res
                  </Button>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
