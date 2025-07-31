import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  MessageCircle, 
  Send, 
  X, 
  Minimize2, 
  Maximize2,
  Phone,
  User,
  Clock,
  CheckCircle2
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderType: "customer" | "support" | "vendor";
  message: string;
  timestamp: Date;
  status: "sent" | "delivered" | "read";
}

interface LiveChatProps {
  recipientId?: string;
  recipientName?: string;
  recipientType?: "support" | "vendor";
}

export default function LiveChat({ recipientId, recipientName, recipientType = "support" }: LiveChatProps) {
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize WebSocket connection
  useEffect(() => {
    if (!user || !isAuthenticated || !isOpen) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        setIsConnected(true);
        // Join chat room
        wsRef.current?.send(JSON.stringify({
          type: "join",
          userId: user?.id,
          userName: user?.firstName || user?.email || "User",
          recipientId,
          recipientType
        }));
      };

      wsRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        switch (data.type) {
          case "message":
            const newMsg: Message = {
              id: data.id || Date.now().toString(),
              senderId: data.senderId,
              senderName: data.senderName,
              senderType: data.senderType,
              message: data.message,
              timestamp: new Date(data.timestamp),
              status: "delivered"
            };
            setMessages(prev => [...prev, newMsg]);
            
            // Update unread count if chat is minimized
            if (isMinimized && data.senderId !== user?.id) {
              setUnreadCount(prev => prev + 1);
            }
            break;
            
          case "typing":
            if (data.senderId !== user?.id) {
              setIsTyping(data.isTyping);
            }
            break;
            
          case "user_joined":
            toast({
              title: "Chat Connected",
              description: `Connected to ${data.recipientName || recipientType} chat`,
            });
            break;
            
          case "error":
            toast({
              title: "Chat Error",
              description: data.message,
              variant: "destructive",
            });
            break;
        }
      };

      wsRef.current.onclose = () => {
        setIsConnected(false);
      };

      wsRef.current.onerror = () => {
        setIsConnected(false);
        toast({
          title: "Connection Error",
          description: "Failed to connect to chat. Please try again.",
          variant: "destructive",
        });
      };

    } catch (error) {
      console.error("WebSocket connection failed:", error);
      setIsConnected(false);
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [user, isOpen, recipientId, recipientType, toast, isMinimized]);

  const sendMessage = () => {
    if (!newMessage.trim() || !wsRef.current || !user) return;

    const message = {
      type: "message",
      senderId: user?.id,
      senderName: user?.firstName || user?.email || "User",
      senderType: "customer",
      message: newMessage.trim(),
      timestamp: new Date().toISOString(),
      recipientId,
      recipientType
    };

    wsRef.current.send(JSON.stringify(message));
    setNewMessage("");
  };

  const handleTyping = () => {
    if (!wsRef.current || !user) return;

    // Send typing indicator
    wsRef.current.send(JSON.stringify({
      type: "typing",
      senderId: user?.id,
      isTyping: true,
      recipientId,
      recipientType
    }));

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing indicator after 2 seconds
    typingTimeoutRef.current = setTimeout(() => {
      wsRef.current?.send(JSON.stringify({
        type: "typing",
        senderId: user?.id,
        isTyping: false,
        recipientId,
        recipientType
      }));
    }, 2000);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    } else {
      handleTyping();
    }
  };

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
    if (isMinimized) {
      setUnreadCount(0);
    }
  };

  const closeChat = () => {
    setIsOpen(false);
    setIsMinimized(false);
    setUnreadCount(0);
    if (wsRef.current) {
      wsRef.current.close();
    }
  };

  // Chat toggle button
  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          onClick={() => setIsOpen(true)}
          className="bg-fresh-green hover:bg-deep-green text-white rounded-full w-14 h-14 shadow-lg"
          size="lg"
        >
          <MessageCircle className="h-6 w-6" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full min-w-5 h-5 text-xs">
              {unreadCount}
            </Badge>
          )}
        </Button>
      </div>
    );
  }

  // Chat window
  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Card className={`w-80 shadow-xl transition-all duration-200 ${isMinimized ? 'h-14' : 'h-96'}`}>
        {/* Header */}
        <CardHeader className="p-3 bg-fresh-green text-white rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-white text-fresh-green text-xs">
                  {recipientType === "support" ? "S" : "V"}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-sm">
                  {recipientName || (recipientType === "support" ? "Support Team" : "Vendor")}
                </CardTitle>
                <div className="flex items-center space-x-1 text-xs opacity-90">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
                  <span>{isConnected ? 'Online' : 'Connecting...'}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleMinimize}
                className="text-white hover:bg-white/20 p-1 h-6 w-6"
              >
                {isMinimized ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={closeChat}
                className="text-white hover:bg-white/20 p-1 h-6 w-6"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
          {unreadCount > 0 && isMinimized && (
            <Badge className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full min-w-5 h-5 text-xs">
              {unreadCount}
            </Badge>
          )}
        </CardHeader>

        {/* Chat content - only show when not minimized */}
        {!isMinimized && (
          <>
            {/* Messages */}
            <CardContent className="p-0 h-64">
              <ScrollArea className="h-full p-3">
                {messages.length === 0 ? (
                  <div className="text-center text-gray-500 mt-8">
                    <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Start a conversation</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.senderId === user?.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-xs rounded-lg p-2 ${
                          message.senderId === user?.id
                            ? 'bg-fresh-green text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}>
                          <p className="text-sm">{message.message}</p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs opacity-75">
                              {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {message.senderId === user?.id && (
                              <CheckCircle2 className="h-3 w-3 opacity-75" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {isTyping && (
                      <div className="flex justify-start">
                        <div className="bg-gray-100 rounded-lg p-2 max-w-xs">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </ScrollArea>
            </CardContent>

            {/* Input */}
            <div className="p-3 border-t">
              <div className="flex space-x-2">
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={!isConnected}
                  className="flex-1"
                />
                <Button
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || !isConnected}
                  className="bg-fresh-green hover:bg-deep-green"
                  size="sm"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}