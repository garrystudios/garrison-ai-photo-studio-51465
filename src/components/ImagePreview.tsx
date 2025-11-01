import { X } from "lucide-react";

interface ImagePreviewProps {
  imageUrl: string;
  onRemove: () => void;
}

export const ImagePreview = ({ imageUrl, onRemove }: ImagePreviewProps) => {
  return (
    <div className="absolute bottom-full left-0 mb-2 w-20 h-20 bg-muted rounded-lg shadow-2xl p-1">
      <img
        src={imageUrl}
        alt="Attached"
        className="w-full h-full object-cover rounded-md"
      />
      <button
        onClick={onRemove}
        className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5 w-5 h-5 flex items-center justify-center font-bold hover:bg-destructive/90 transition-colors"
        title="Remove image"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
};
