import { useState, useRef, useEffect } from "react";
import { Download, Paperclip, User, LogOut, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { GenerateButton } from "@/components/GenerateButton";
import { ImagePreview } from "@/components/ImagePreview";
import { ChatMessage } from "@/components/ChatMessage";
import { WelcomeMessage } from "@/components/WelcomeMessage";
import { useNavigate } from "react-router-dom";
import { User as SupabaseUser } from "@supabase/supabase-js";
import logo from "@/assets/logo.png";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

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
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatHistoryRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        setUser(session.user);
        loadSubscription(session.user.id);
        
        // Send notification email on first login
        const hasNotified = localStorage.getItem(`notified_${session.user.id}`);
        if (!hasNotified) {
          sendNotificationEmail(session.user);
          localStorage.setItem(`notified_${session.user.id}`, "true");
        }
      }
    });

    const {
      data: { subscription: authSubscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        navigate("/auth");
      } else if (session) {
        setUser(session.user);
        loadSubscription(session.user.id);
      }
    });

    return () => authSubscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [messages]);

  const loadSubscription = async (userId: string) => {
    const { data, error } = await supabase
      .from("user_subscriptions")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("Error loading subscription:", error);
      return;
    }

    setSubscription(data);
  };

  const sendNotificationEmail = async (user: SupabaseUser) => {
    try {
      await supabase.functions.invoke("send-notification-email", {
        body: {
          userEmail: user.email,
          userName: user.user_metadata?.full_name || user.email,
          signupDate: new Date().toLocaleString(),
        },
      });
    } catch (error) {
      console.error("Error sending notification email:", error);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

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

    if (!subscription) {
      toast({
        title: "Error",
        description: "Subscription data not loaded",
        variant: "destructive",
      });
      return;
    }

    // Check quota before generating
    const isEdit = !!attachedImage;
    const usedCount = isEdit ? subscription.edits_used : subscription.generations_used;
    const limit = isEdit ? subscription.edits_limit : subscription.generations_limit;

    if (usedCount >= limit) {
      setShowUpgradeDialog(true);
      toast({
        title: "Quota exceeded",
        description: `You've used all your ${isEdit ? 'edits' : 'generations'}. Please upgrade your plan.`,
        variant: "destructive",
      });
      return;
    }

    const userMessage: Message = { type: "user", content: prompt };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Not authenticated");
      }

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          prompt,
          imageData: attachedImage?.data,
          isEdit,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.quotaExceeded) {
          setShowUpgradeDialog(true);
        }
        throw new Error(errorData.error || "Failed to generate image");
      }

      const data = await response.json();

      if (data.imageData) {
        let imageUrl = `data:image/png;base64,${data.imageData}`;
        
        const aiMessage: Message = {
          type: "ai",
          content: prompt,
          imageUrl,
          imageData: data.imageData,
        };
        setMessages((prev) => [...prev, aiMessage]);

        // Update local subscription state
        if (isEdit) {
          setSubscription({
            ...subscription,
            edits_used: subscription.edits_used + 1,
          });
        } else {
          setSubscription({
            ...subscription,
            generations_used: subscription.generations_used + 1,
          });
        }

        // Show remaining quota
        const remaining = isEdit
          ? subscription.edits_limit - subscription.edits_used - 1
          : subscription.generations_limit - subscription.generations_used - 1;

        toast({
          title: "Success!",
          description: `Remaining ${isEdit ? 'edits' : 'generations'}: ${remaining}`,
        });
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
      <header className="p-4 bg-card border-b border-border shadow-lg flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center space-x-3">
          <img src={logo} alt="Garrison AI Photo Studio" className="h-8 w-auto" />
          <h1 className="text-xl font-bold text-foreground">Garrison AI Photo Studio</h1>
        </div>
        <div className="flex items-center gap-4">
          {subscription && (
            <div className="hidden md:flex items-center gap-4 text-sm">
              <span className="text-muted-foreground">
                Generations: <span className="text-foreground font-semibold">{subscription.generations_used}/{subscription.generations_limit}</span>
              </span>
              <span className="text-muted-foreground">
                Edits: <span className="text-foreground font-semibold">{subscription.edits_used}/{subscription.edits_limit}</span>
              </span>
              <Button variant="outline" size="sm" onClick={() => navigate("/pricing")}>
                <DollarSign className="w-4 h-4 mr-1" />
                Upgrade
              </Button>
            </div>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <User className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate("/pricing")}>
                <DollarSign className="w-4 h-4 mr-2" />
                View Plans
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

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
        {subscription?.plan === 'free_trial' && messages.some(m => m.type === 'ai') && (
          <div className="text-center text-sm text-muted-foreground italic">
            <p className="relative">
              <span className="bg-background px-2 py-1 border border-border rounded">
                Watermark: Garrison AI Photo Studio
              </span>
            </p>
            <p className="mt-2">Upgrade to remove watermark</p>
          </div>
        )}
      </main>

      <div className="p-4 bg-card border-t border-border sticky bottom-0">
        <div className="max-w-4xl mx-auto flex items-end space-x-3">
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

          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type your prompt here..."
            className="flex-grow resize-none bg-muted border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-ring min-h-[3rem] max-h-32"
            rows={1}
          />

          <GenerateButton
            isLoading={isLoading}
            hasAttachment={!!attachedImage}
            disabled={!prompt.trim() || isLoading}
            onClick={handleGenerate}
          />
        </div>
      </div>

      <footer className="p-4 bg-card border-t border-border text-center text-sm text-muted-foreground">
        <div className="flex flex-col md:flex-row items-center justify-center gap-4">
          <p>© 2025 Garrison AI Photo Studio</p>
          <span className="hidden md:inline">•</span>
          <a href="https://wa.me/256756530349" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            📞 WhatsApp: +256756530349
          </a>
          <span className="hidden md:inline">•</span>
          <a href="mailto:studiosgarrison672@gmail.com" className="text-primary hover:underline">
            ✉️ studiosgarrison672@gmail.com
          </a>
        </div>
      </footer>

      <AlertDialog open={showUpgradeDialog} onOpenChange={setShowUpgradeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Upgrade Your Plan</AlertDialogTitle>
            <AlertDialogDescription>
              You've used all your {subscription?.plan === 'free_trial' ? 'free trial' : 'current plan'} quota. 
              Upgrade to continue creating amazing images!
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => navigate("/pricing")}>
              View Plans
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Index;
