import { MessageCircle, ThumbsUp, ThumbsDown, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";

interface CommunityNote {
  id: string;
  author: string;
  content: string;
  source?: string;
  helpful: number;
  notHelpful: number;
  timestamp: string;
}

interface CommunityNotesProps {
  notes: CommunityNote[];
  onAddNote?: (content: string, source?: string) => void;
}

export const CommunityNotes = ({ notes, onAddNote }: CommunityNotesProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [newSource, setNewSource] = useState("");

  const handleSubmit = () => {
    if (newNote.trim() && onAddNote) {
      onAddNote(newNote.trim(), newSource.trim() || undefined);
      setNewNote("");
      setNewSource("");
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Community Notes</h3>
          <Badge variant="secondary">{notes.length}</Badge>
        </div>
        <Button 
          size="sm" 
          onClick={() => setIsAdding(!isAdding)}
          className="brand-gradient text-white"
        >
          <Plus className="w-4 h-4 mr-1" />
          Add Note
        </Button>
      </div>

      {/* Add Note Form */}
      {isAdding && (
        <Card className="p-4 glass-card animate-fade-in">
          <div className="space-y-3">
            <Textarea
              placeholder="Add context or clarification... (keep it concise!)"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="min-h-[80px] resize-none"
            />
            <input
              type="url"
              placeholder="Source URL (optional)"
              value={newSource}
              onChange={(e) => setNewSource(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSubmit} disabled={!newNote.trim()}>
                Submit Note
              </Button>
              <Button size="sm" variant="outline" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Notes List */}
      <div className="space-y-3">
        {notes.length === 0 ? (
          <Card className="p-6 text-center glass-card">
            <MessageCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">No community notes yet.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Be the first to add context! 🚀
            </p>
          </Card>
        ) : (
          notes.map((note) => (
            <Card key={note.id} className="p-4 glass-card animate-slide-in">
              <div className="space-y-3">
                {/* Note Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-primary">
                        {note.author.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <span className="text-sm font-medium">{note.author}</span>
                    <span className="text-xs text-muted-foreground">
                      {note.timestamp}
                    </span>
                  </div>
                </div>

                {/* Note Content */}
                <p className="text-sm leading-relaxed">{note.content}</p>

                {/* Source Link */}
                {note.source && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Source:</span>
                    <a 
                      href={note.source} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline truncate max-w-xs"
                    >
                      {note.source}
                    </a>
                  </div>
                )}

                {/* Vote Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-border/30">
                  <div className="flex items-center gap-4">
                    <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-credible transition-colors">
                      <ThumbsUp className="w-3 h-3" />
                      <span>{note.helpful}</span>
                    </button>
                    <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-false transition-colors">
                      <ThumbsDown className="w-3 h-3" />
                      <span>{note.notHelpful}</span>
                    </button>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {note.helpful > note.notHelpful ? "Helpful" : "Neutral"}
                  </Badge>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};