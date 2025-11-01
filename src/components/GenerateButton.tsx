import { Loader2 } from "lucide-react";
import { Button } from "./ui/button";

interface GenerateButtonProps {
  isLoading: boolean;
  hasAttachment: boolean;
  disabled: boolean;
  onClick: () => void;
}

export const GenerateButton = ({
  isLoading,
  hasAttachment,
  disabled,
  onClick,
}: GenerateButtonProps) => {
  return (
    <Button
      onClick={onClick}
      disabled={disabled || isLoading}
      className="h-12 px-6 font-semibold shadow-lg"
    >
      {isLoading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
      {isLoading
        ? hasAttachment
          ? "Editing..."
          : "Generating..."
        : hasAttachment
        ? "Edit Image"
        : "Generate Image"}
    </Button>
  );
};
