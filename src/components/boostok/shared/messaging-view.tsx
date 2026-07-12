'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { getInitials, formatDate } from '@/lib/format';
import { useAuthStore } from '@/lib/store';
import type { Message, User as UserType } from '@/lib/types';
import { Send, Loader2 } from 'lucide-react';

interface Conversation {
  otherUser: UserType;
  lastMessage?: Message;
  unreadCount: number;
}

export default function MessagingView() {
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserType | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchConversations = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/messages/conversations?userId=${user.id}`);
      if (res.ok) setConversations(await res.json());
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchConversations(); }, [fetchConversations]);

  useEffect(() => {
    if (!selectedUser || !user) return;
    fetch(`/api/messages?userId=${user.id}&otherUserId=${selectedUser.id}`)
      .then((r) => r.json())
      .then((data) => { setMessages(Array.isArray(data) ? data : []); })
      .catch(() => {});
  }, [selectedUser, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!user || !selectedUser || !newMessage.trim()) return;
    setSending(true);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: user.id,
          receiverId: selectedUser.id,
          content: newMessage,
        }),
      });
      if (res.ok) {
        const msg = await res.json();
        setMessages((prev) => [...prev, msg]);
        setNewMessage('');
        fetchConversations();
      }
    } catch { /* silent */ }
    finally { setSending(false); }
  };

  return (
    <div className="flex gap-4 h-[calc(100vh-10rem)] min-h-[400px]">
      {/* Conversation list */}
      <Card className="w-80 shrink-0 hidden sm:flex flex-col">
        <CardContent className="p-0 flex flex-col h-full">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-sm">Conversations</h2>
          </div>
          <ScrollArea className="flex-1">
            {loading ? (
              <div className="p-3 space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground text-sm">Aucune conversation</div>
            ) : (
              <div className="divide-y">
                {conversations.map((conv, idx) => (
                  <button
                    key={conv.otherUser.id}
                    onClick={() => setSelectedUser(conv.otherUser)}
                    className={`w-full text-left p-3 hover:bg-muted/50 transition-colors cursor-pointer flex items-center gap-3 ${
                      selectedUser?.id === conv.otherUser.id ? 'bg-primary/5' : ''
                    }`}
                  >
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarFallback className="text-xs">{getInitials(conv.otherUser.name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium truncate">{conv.otherUser.name}</span>
                        {conv.lastMessage && (
                          <span className="text-[10px] text-muted-foreground">{formatDate(conv.lastMessage.createdAt)}</span>
                        )}
                      </div>
                      {conv.lastMessage && (
                        <p className="text-xs text-muted-foreground truncate">{conv.lastMessage.content}</p>
                      )}
                    </div>
                    {conv.unreadCount > 0 && (
                      <Badge className="h-5 w-5 p-0 flex items-center justify-center text-[10px]">
                        {conv.unreadCount}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Mobile conversation selector */}
      <div className="sm:hidden w-full">
        {!selectedUser ? (
          <Card>
            <CardContent className="p-0">
              <div className="p-4 border-b"><h2 className="font-semibold text-sm">Conversations</h2></div>
              <ScrollArea className="max-h-96">
                {conversations.length === 0 ? (
                  <div className="p-6 text-center text-muted-foreground text-sm">Aucune conversation</div>
                ) : (
                  conversations.map((conv) => (
                    <button
                      key={conv.otherUser.id}
                      onClick={() => setSelectedUser(conv.otherUser)}
                      className="w-full text-left p-3 hover:bg-muted/50 transition-colors cursor-pointer flex items-center gap-3 border-b"
                    >
                      <Avatar className="h-9 w-9"><AvatarFallback className="text-xs">{getInitials(conv.otherUser.name)}</AvatarFallback></Avatar>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium">{conv.otherUser.name}</span>
                        {conv.lastMessage && <p className="text-xs text-muted-foreground truncate">{conv.lastMessage.content}</p>}
                      </div>
                      {conv.unreadCount > 0 && <Badge className="h-5 w-5 p-0 flex items-center justify-center text-[10px]">{conv.unreadCount}</Badge>}
                    </button>
                  ))
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {/* Chat area */}
      {selectedUser && (
        <Card className="flex-1 flex flex-col min-w-0">
          {/* Chat header */}
          <div className="p-4 border-b flex items-center gap-3">
            <Button variant="ghost" size="icon" className="h-8 w-8 sm:hidden" onClick={() => setSelectedUser(null)}>
              ←
            </Button>
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">{getInitials(selectedUser.name)}</AvatarFallback>
            </Avatar>
            <span className="font-semibold text-sm">{selectedUser.name}</span>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                Aucun message. Commencez la conversation.
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((msg) => {
                  const isMine = msg.senderId === user?.id;
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                        isMine ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-muted rounded-bl-md'
                      }`}>
                        <p className="text-sm">{msg.content}</p>
                        <p className={`text-[10px] mt-1 ${isMine ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                          {formatDate(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </ScrollArea>

          {/* Input */}
          <div className="p-4 border-t">
            <form
              className="flex gap-2"
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
            >
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Écrire un message..."
                className="flex-1"
                disabled={sending}
              />
              <Button type="submit" size="icon" disabled={!newMessage.trim() || sending}>
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </form>
          </div>
        </Card>
      )}

      {/* No conversation selected (desktop) */}
      {!selectedUser && (
        <Card className="hidden sm:flex flex-1 items-center justify-center">
          <CardContent className="p-8 text-center text-muted-foreground">
            <p className="text-sm">Sélectionnez une conversation pour commencer</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}