import { useState, useRef, useEffect } from "react";
import { Music, Paperclip } from "lucide-react";
import { ChatMessage } from "@/components/ChatMessage";
import { WelcomeMessage } from "@/components/WelcomeMessage";
import { ImagePreview } from "@/components/ImagePreview";
import { GenerateButton } from "@/components/GenerateButton";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

interface Message {
  type: "user" | "ai";
  content: string;
  imageUrl?: string;
  imageData?: string;
}

const Index = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachedImage, setAttachedImage] = useState<{ url: string; data: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatHistoryRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please upload a valid image file (PNG, JPG, or WEBP).",
        variant: "destructive",
      });
      return;
    }

    const MAX_SIZE_MB = 5;
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast({
        title: "File too large",
        description: `The image file must be smaller than ${MAX_SIZE_MB}MB.`,
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setAttachedImage({
        url: result,
        data: result.split(",")[1],
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    setAttachedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Empty prompt",
        description: "Please enter a text prompt.",
        variant: "destructive",
      });
      return;
    }

    const userMessage: Message = { type: "user", content: prompt };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          prompt,
          imageData: attachedImage?.data,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate image");
      }

      const data = await response.json();

      if (data.imageData) {
        const aiMessage: Message = {
          type: "ai",
          content: prompt,
          imageUrl: `data:image/png;base64,${data.imageData}`,
          imageData: data.imageData,
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        throw new Error("No image data received");
      }
    } catch (error) {
      console.error("Generation error:", error);
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setPrompt("");
      handleRemoveAttachment();
    }
  };

  const handleDownload = (imageData: string) => {
    const link = document.createElement("a");
    link.href = `data:image/png;base64,${imageData}`;
    link.download = `garrison-ai-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <header className="p-4 bg-card border-b border-border shadow-lg sticky top-0 z-10">
        <div className="flex justify-between items-center max-w-6xl mx-auto">
          <div className="flex items-center space-x-3">
            <Music className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold text-foreground">
              Garrison AI Image Generator and Editor
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Powered by{" "}
            <span className="font-semibold text-primary">Gemini-2.5-Flash-Image</span>
          </p>
        </div>
      </header>

      {/* Chat History */}
      <main
        ref={chatHistoryRef}
        className="flex-grow overflow-y-auto p-4 md:p-8 space-y-8"
      >
        <WelcomeMessage />
        {messages.map((message, index) => (
          <ChatMessage
            key={index}
            type={message.type}
            content={message.content}
            imageUrl={message.imageUrl}
            onDownload={
              message.imageData ? () => handleDownload(message.imageData!) : undefined
            }
          />
        ))}
      </main>

      {/* Input Area */}
      <div className="p-4 bg-card border-t border-border sticky bottom-0">
        <div className="max-w-4xl mx-auto flex items-end space-x-3">
          {/* Attachment Button */}
          <label
            htmlFor="image-upload"
            className="relative cursor-pointer p-3 rounded-full hover:bg-accent transition-colors duration-150"
          >
            <Paperclip className="w-6 h-6 text-muted-foreground" />
            <input
              ref={fileInputRef}
              type="file"
              id="image-upload"
              className="hidden"
              accept="image/png, image/jpeg, image/webp"
              onChange={handleFileChange}
            />
            {attachedImage && (
              <ImagePreview imageUrl={attachedImage.url} onRemove={handleRemoveAttachment} />
            )}
          </label>

          {/* Prompt Input */}
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type your prompt here..."
            className="flex-grow resize-none bg-muted border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring min-h-[3rem] max-h-32"
            rows={1}
          />

          {/* Generate Button */}
          <GenerateButton
            isLoading={isLoading}
            hasAttachment={!!attachedImage}
            disabled={!prompt.trim() || isLoading}
            onClick={handleGenerate}
          />
        </div>
      </div>
    </div>
  );
};

export default Index;
